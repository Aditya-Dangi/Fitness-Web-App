import { Figure, Gear, Joints, REGIONS, STRIDE, solvePose } from './figure';
import { Framing, LYING, STANDING, framingFor } from './framing';
import { Load, MOVES, MoveId, Pose, blendPose, loopPhase, poseAt } from './moves';

/**
 * Draws the figure with WebGL: a shaded solid, then one contour line per ring
 * on top. Also owns the camera, the animation clock and muscle picking.
 */
type RGB = [number, number, number];

export interface FigureColors {
  body: RGB;
  shade: RGB;
  line: RGB;
  gear: RGB;
  muscle: RGB;
  muscleLine: RGB;
}

const VERTEX = `
attribute vec3 position;
attribute vec3 normal;
attribute vec2 level;
uniform mat4 camera;
uniform vec2 turn;
varying vec3 vNormal;
varying vec2 vLevel;
varying float vHeight;
void main() {
  vNormal = vec3(normal.x * turn.x + normal.z * turn.y, normal.y, normal.z * turn.x - normal.x * turn.y);
  vLevel = level;
  vHeight = position.y;
  gl_Position = camera * vec4(position, 1.0);
}`;

const FRAGMENT = `
precision mediump float;
uniform vec3 body;
uniform vec3 shade;
uniform vec3 line;
uniform vec3 gear;
uniform vec3 muscle;
uniform vec3 muscleLine;
uniform float lines;
uniform float reveal;
varying vec3 vNormal;
varying vec2 vLevel;
varying float vHeight;
void main() {
  if (vHeight > reveal) discard;
  float edge = smoothstep(0.05, 0.0, reveal - vHeight) * step(reveal, 2.3);
  vec3 n = normalize(vNormal);
  float working = smoothstep(0.35, 0.65, vLevel.x);
  float helping = smoothstep(0.35, 0.65, vLevel.y) * (1.0 - working) * 0.42;
  float heat = max(max(working, helping), edge);
  // Equipment is marked with a negative level.
  float isGear = step(vLevel.x, -0.5);
  if (lines > 0.5) {
    float facing = smoothstep(0.0, 0.3, n.z);
    float alpha = facing * mix(0.6, 0.75, heat);
    gl_FragColor = vec4(mix(line, muscleLine, heat) * alpha, alpha);
  } else {
    float light = clamp(dot(n, vec3(0.38, 0.55, 0.74)), 0.0, 1.0);
    vec3 cool = mix(mix(shade, body, light), gear * mix(0.55, 1.3, light), isGear);
    vec3 warm = muscle * mix(0.62, 1.08, light);
    gl_FragColor = vec4(mix(cool, warm, heat), 1.0);
  }
}`;

const SHADOW_VERTEX = `
attribute vec2 corner;
uniform mat4 camera;
uniform vec2 centre;
uniform vec2 size;
varying vec2 vCorner;
void main() {
  vCorner = corner;
  gl_Position = camera * vec4(corner.x * size.x + centre.x, 0.0, corner.y * size.y + centre.y, 1.0);
}`;

const SHADOW_FRAGMENT = `
precision mediump float;
uniform float strength;
varying vec2 vCorner;
void main() {
  float d = 1.0 - clamp(length(vCorner), 0.0, 1.0);
  float a = d * d * strength;
  gl_FragColor = vec4(vec3(0.03, 0.05, 0.06) * a, a);
}`;

const FIELD_OF_VIEW = Math.tan((14 * Math.PI) / 180);

const NO_GEAR: Gear = { barbell: 0, dumbbell: 0, kettlebell: 0, ball: 0, plate: 0, cable: 0, props: 0 };

function gearFor(load: Load, held: number, props: number): Gear {
  return {
    barbell: load === 'barbell' ? held : 0,
    dumbbell: load === 'dumbbell' ? held : 0,
    kettlebell: load === 'kettlebell' ? held : 0,
    ball: load === 'ball' ? held : 0,
    plate: load === 'plate' ? held : 0,
    cable: load === 'cable' || load === 'band' ? held : 0,
    props,
  };
}

/** One still picture of an exercise. */
export interface Shot {
  move: MoveId;
  load: Load;
  phase: number;
  primary: string[];
  secondary: string[];
}

export class BodyRenderer {
  private readonly gl: WebGLRenderingContext;
  private readonly figure = new Figure();
  private readonly program: WebGLProgram;
  private readonly shadow: WebGLProgram;
  private readonly vertexBuffer: WebGLBuffer | null;
  private readonly triangleBuffer: WebGLBuffer | null;
  private readonly lineBuffer: WebGLBuffer | null;
  private readonly shadowBuffer: WebGLBuffer | null;
  private readonly uniforms = new Map<string, WebGLUniformLocation | null>();

  private readonly primary = new Float32Array(REGIONS.length);
  private readonly secondary = new Float32Array(REGIONS.length);
  private primaryGoal = new Set<string>();
  private secondaryGoal = new Set<string>();
  private hovered: string | null = null;

  private move: MoveId = 'idle';
  private load: Load = 'none';
  /** Equipment on screen; it changes only once the old pieces are gone. */
  private shownMove: MoveId = 'idle';
  private shownLoad: Load = 'none';
  private held = 1;
  private props = 1;
  private view: Framing = STANDING;
  /** A body tracked by the camera, which replaces the movement. */
  private tracked: Joints | null = null;
  private joints: Joints = solvePose(poseAt('idle', 0));
  private clock = 0;
  private scrub: number | null = null;
  private phase = 0;
  private pose: Pose = poseAt('idle', 0);
  private poseFrom: Pose = this.pose;
  private blend = 1;

  private yaw = -0.5;
  private yawGoal = 0.4;
  private spin = 0;
  private lean = 0;
  private leanGoal = 0;
  private reveal = 0;

  private width = 1;
  private height = 1;
  private matrix = new Float32Array(16);
  private colors: FigureColors | null = null;

  constructor(canvas: HTMLCanvasElement, private readonly still: boolean) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) throw new Error('WebGL is not available');
    this.gl = gl;
    this.program = this.link(VERTEX, FRAGMENT);
    this.shadow = this.link(SHADOW_VERTEX, SHADOW_FRAGMENT);
    this.vertexBuffer = gl.createBuffer();
    this.triangleBuffer = this.indexBuffer(this.figure.triangles);
    this.lineBuffer = this.indexBuffer(this.figure.lines);
    this.shadowBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (still) this.reveal = 3;
  }

  setColors(colors: FigureColors): void {
    this.colors = colors;
  }

  setMuscles(primary: string[], secondary: string[]): void {
    this.primaryGoal = new Set(primary);
    this.secondaryGoal = new Set(secondary);
  }

  setHover(region: string | null): void {
    this.hovered = region;
  }

  setMove(move: MoveId, load: Load = 'none'): void {
    this.load = load;
    if (move === this.move) return;
    this.move = move;
    this.clock = 0;
    this.poseFrom = this.pose;
    this.blend = 0;
  }

  /** Copies a tracked body instead of performing a movement; null stops copying. */
  setJoints(joints: Joints | null): void {
    if (!joints && this.tracked) {
      this.blend = 1;
      this.clock = 0;
    }
    this.tracked = joints;
  }

  /** Drives the rep from outside (for example by scrolling); null hands it back to the clock. */
  setPhase(phase: number | null): void {
    this.scrub = phase;
  }

  /** Turns to an angle by the shortest way round. */
  setYaw(yaw: number): void {
    const turn = Math.PI * 2;
    this.yawGoal = yaw + Math.round((this.yaw - yaw) / turn) * turn;
    this.spin = 0;
  }

  drag(pixels: number): void {
    const amount = pixels * 0.009;
    this.yaw += amount;
    this.yawGoal = this.yaw;
    this.spin = amount;
  }

  /** Lets a released drag coast to a stop. */
  release(): void {
    this.yawGoal = this.yaw + (this.still ? 0 : this.spin * 9);
    this.spin = 0;
  }

  /** Small camera shift that follows the pointer, -1 to 1. */
  setLean(amount: number): void {
    this.leanGoal = this.still ? 0 : amount * 0.16;
  }

  resize(width: number, height: number, ratio: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    const canvas = this.gl.canvas;
    canvas.width = Math.round(this.width * ratio);
    canvas.height = Math.round(this.height * ratio);
  }

  frame(seconds: number): void {
    const dt = Math.min(seconds, 0.05);
    const ease = (speed: number): number => (this.still ? 1 : 1 - Math.exp(-speed * dt));

    REGIONS.forEach((region, i) => {
      if (!region) return;
      const on = this.primaryGoal.has(region) || this.hovered === region;
      this.primary[i] += (Number(on) - this.primary[i]) * ease(9);
      this.secondary[i] += (Number(this.secondaryGoal.has(region)) - this.secondary[i]) * ease(9);
    });

    if (!this.still) this.clock += dt;
    const looping = this.still ? (this.move === 'idle' ? 0 : 0.55) : loopPhase(this.move, this.clock);
    this.phase = this.scrub === null ? looping : this.phase + (this.scrub - this.phase) * ease(16);
    this.blend = this.still ? 1 : Math.min(1, this.blend + dt / 0.55);
    const settle = this.blend * this.blend * (3 - 2 * this.blend);
    this.pose = blendPose(this.poseFrom, poseAt(this.move, this.phase), settle);

    this.yaw += (this.yawGoal - this.yaw) * ease(4.5);
    this.lean += (this.leanGoal - this.lean) * ease(4);
    // Uses real time, so a slow display never leaves the body half drawn.
    if (this.reveal < 3) this.reveal += Math.min(1, seconds) * 1.7;

    this.changeEquipment(ease(13));
    const goal = this.tracked ? (this.tracked.chest.u[1] < 0.5 ? LYING : STANDING) : framingFor(this.move, this.load);
    const follow = this.still ? 1 : ease(5);
    const toward = (from: number, to: number): number => from + (to - from) * follow;
    this.view = {
      y: toward(this.view.y, goal.y),
      z: toward(this.view.z, goal.z),
      halfHeight: toward(this.view.halfHeight, goal.halfHeight),
      halfWidth: toward(this.view.halfWidth, goal.halfWidth),
      tilt: toward(this.view.tilt, goal.tilt),
    };

    this.joints = this.tracked ?? solvePose(this.pose);
    const gear = this.tracked ? NO_GEAR : gearFor(this.shownLoad, this.held, this.props);
    this.figure.update(this.joints, MOVES[this.shownMove], gear, this.primary, this.secondary);
    this.draw();
  }

  /** Draws one exercise at once, without the clock or any easing. */
  snapshot({ move, load, phase, primary, secondary }: Shot): void {
    REGIONS.forEach((region, i) => {
      this.primary[i] = Number(primary.includes(region));
      this.secondary[i] = Number(secondary.includes(region));
    });
    this.reveal = 3;
    this.view = framingFor(move, load);
    this.yaw = MOVES[move].yaw ?? 0.4;
    this.joints = solvePose(poseAt(move, phase));
    this.figure.update(this.joints, MOVES[move], gearFor(load, 1, 1), this.primary, this.secondary);
    this.draw();
  }

  /** Shrinks equipment away before different equipment grows in. */
  private changeEquipment(ease: number): void {
    const now = MOVES[this.shownMove];
    const next = MOVES[this.move];
    const sameLoad =
      this.load === this.shownLoad &&
      now.hold === next.hold &&
      now.anchor === next.anchor &&
      now.tether === next.tether &&
      now.pivot === next.pivot;
    const sameProps = now.props === next.props;
    this.held += (Number(sameLoad) - this.held) * ease;
    this.props += (Number(sameProps) - this.props) * ease;
    if ((sameLoad || this.held < 0.04) && (sameProps || this.props < 0.04)) {
      this.shownMove = this.move;
      this.shownLoad = this.load;
    }
  }

  /** The muscle under a point in CSS pixels, or null. */
  pick(x: number, y: number): string | null {
    const m = this.matrix;
    const v = this.figure.vertices;
    const angle = this.yaw + this.lean;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let best = -1;
    let bestScore = Infinity;
    for (let i = 0; i < this.figure.region.length; i++) {
      const o = i * STRIDE;
      if (v[o + 5] * cos - v[o + 3] * sin < 0.1) continue;
      const px = v[o];
      const py = v[o + 1];
      const pz = v[o + 2];
      const w = m[3] * px + m[7] * py + m[11] * pz + m[15];
      const sx = (((m[0] * px + m[4] * py + m[8] * pz + m[12]) / w) * 0.5 + 0.5) * this.width;
      const sy = (0.5 - ((m[1] * px + m[5] * py + m[9] * pz + m[13]) / w) * 0.5) * this.height;
      const distance = Math.hypot(sx - x, sy - y);
      if (distance > 16) continue;
      // Prefer the closest surface; w grows with distance from the camera.
      const score = distance + w * 130;
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    }
    return best < 0 ? null : REGIONS[this.figure.region[best]] || null;
  }

  destroy(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private draw(): void {
    const { gl, colors, figure } = this;
    if (!colors) return;
    this.updateCamera();

    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Contact shadow
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.shadow);
    gl.uniformMatrix4fv(this.uniform(this.shadow, 'camera'), false, this.matrix);
    const shade = this.contact();
    gl.uniform2f(this.uniform(this.shadow, 'centre'), shade.x, shade.z);
    gl.uniform2f(this.uniform(this.shadow, 'size'), shade.width, shade.depth);
    gl.uniform1f(this.uniform(this.shadow, 'strength'), shade.strength * Math.min(1, this.reveal));
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuffer);
    this.attribute(this.shadow, 'corner', 2, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Figure
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.uniform(this.program, 'camera'), false, this.matrix);
    const angle = this.yaw + this.lean;
    gl.uniform2f(this.uniform(this.program, 'turn'), Math.cos(angle), Math.sin(angle));
    gl.uniform3fv(this.uniform(this.program, 'body'), colors.body);
    gl.uniform3fv(this.uniform(this.program, 'shade'), colors.shade);
    gl.uniform3fv(this.uniform(this.program, 'line'), colors.line);
    gl.uniform3fv(this.uniform(this.program, 'gear'), colors.gear);
    gl.uniform3fv(this.uniform(this.program, 'muscle'), colors.muscle);
    gl.uniform3fv(this.uniform(this.program, 'muscleLine'), colors.muscleLine);
    gl.uniform1f(this.uniform(this.program, 'reveal'), this.reveal);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, figure.vertices, gl.DYNAMIC_DRAW);
    this.attribute(this.program, 'position', 3, STRIDE * 4, 0);
    this.attribute(this.program, 'normal', 3, STRIDE * 4, 12);
    this.attribute(this.program, 'level', 2, STRIDE * 4, 24);

    gl.uniform1f(this.uniform(this.program, 'lines'), 0);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.triangleBuffer);
    gl.drawElements(gl.TRIANGLES, figure.triangles.length, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.uniform1f(this.uniform(this.program, 'lines'), 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.lineBuffer);
    gl.drawElements(gl.LINES, figure.lines.length, gl.UNSIGNED_SHORT, 0);
  }

  /** Where the body shades the floor: under its feet, hips and shoulders. */
  private contact(): { x: number; z: number; width: number; depth: number; strength: number } {
    const { pelvis, legs, arms } = this.joints;
    const points = [pelvis, legs[0].ankle, legs[1].ankle, arms[0].shoulder, arms[1].shoulder];
    const middle = (axis: 0 | 2): number => points.reduce((sum, p) => sum + p[axis], 0) / points.length;
    const x = middle(0);
    const z = middle(2);
    const spread = (axis: 0 | 2, centre: number): number =>
      Math.max(...points.map(p => Math.abs(p[axis] - centre))) + 0.4;
    const lowest = Math.min(...points.map(p => p[1]), arms[0].wrist[1], arms[1].wrist[1]);
    return {
      x,
      z,
      width: spread(0, x),
      depth: spread(2, z),
      strength: 0.42 / (1 + 3 * Math.max(0, lowest - 0.12)),
    };
  }

  /** Perspective × tilt × turn, sized so the whole movement fits. */
  private updateCamera(): void {
    const { view } = this;
    const aspect = this.width / this.height;
    const distance = Math.max(view.halfHeight / FIELD_OF_VIEW, view.halfWidth / (FIELD_OF_VIEW * aspect));
    const near = 1;
    const far = distance + 5;
    const fy = 1 / FIELD_OF_VIEW;
    const fx = fy / aspect;
    const a = (far + near) / (near - far);
    const b = (2 * far * near) / (near - far);

    const angle = this.yaw + this.lean;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const ct = Math.cos(view.tilt);
    const st = Math.sin(view.tilt);

    // Rows of the view matrix, after turning about the target and tilting.
    const right = [c, 0, s, -view.z * s];
    const up = [st * s, ct, -st * c, -view.y * ct + view.z * st * c];
    const depth = [-ct * s, st, ct * c, -view.y * st - view.z * ct * c - distance];

    for (let column = 0; column < 4; column++) {
      this.matrix[column * 4] = fx * right[column];
      this.matrix[column * 4 + 1] = fy * up[column];
      this.matrix[column * 4 + 2] = a * depth[column] + (column === 3 ? b : 0);
      this.matrix[column * 4 + 3] = -depth[column];
    }
  }

  private uniform(program: WebGLProgram, name: string): WebGLUniformLocation | null {
    const key = (program === this.shadow ? 'shadow.' : '') + name;
    let location = this.uniforms.get(key);
    if (location === undefined) {
      location = this.gl.getUniformLocation(program, name);
      this.uniforms.set(key, location);
    }
    return location;
  }

  private attribute(program: WebGLProgram, name: string, size: number, stride: number, offset: number): void {
    const location = this.gl.getAttribLocation(program, name);
    if (location < 0) return;
    this.gl.enableVertexAttribArray(location);
    this.gl.vertexAttribPointer(location, size, this.gl.FLOAT, false, stride, offset);
  }

  private indexBuffer(data: Uint16Array): WebGLBuffer | null {
    const buffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, buffer);
    this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER, data, this.gl.STATIC_DRAW);
    return buffer;
  }

  private link(vertex: string, fragment: string): WebGLProgram {
    const gl = this.gl;
    const program = gl.createProgram();
    if (!program) throw new Error('WebGL program could not be created');
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as Array<[number, string]>) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('WebGL shader could not be created');
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? 'WebGL program did not link');
    }
    return program;
  }
}
