import { CoachExercise, Landmark, Side, angle } from './coach-exercises';

export interface CoachFrame {
  /** False when the joints this exercise needs are out of view. */
  tracked: boolean;
  /** Progress through the working half of the rep, 0 to 1. */
  depth: number;
  /** Full reps, or seconds held. */
  reps: number;
  clean: number;
  short: number;
  cue: string;
  good: boolean;
  /** Seconds the last counted rep took. */
  tempo: number | null;
  /** True only on the frame a rep is counted; in a hold, every ten seconds. */
  counted: boolean;
}

const VISIBLE = 0.5;
/** Frames a fault must last before it is called out. */
const FAULT_FRAMES = 6;
/** How far into position a hold must be for the clock to run. */
const HELD = 0.72;
/** The most one frame can add to a hold: longer gaps are pauses, not time held. */
const MAX_GAP = 1;

/** One limb on its way through a rep. */
interface Track {
  smooth: number | null;
  working: boolean;
  startedAt: number;
  deepest: number;
  fault: string | null;
}

const track = (): Track => ({ smooth: null, working: false, startedAt: 0, deepest: 0, fault: null });

/** Counts reps, or seconds held, from a stream of poses. */
export class RepCounter {
  private reps = 0;
  private clean = 0;
  private short = 0;
  private tempos: number[] = [];
  private held = 0;
  private heldClean = 0;
  private lastTime: number | null = null;

  /** Left and right when they alternate; otherwise only the first is used. */
  private tracks = [track(), track()];
  private faultFrames = 0;
  private blocked = false;
  private cue = '';
  private good = true;

  constructor(readonly exercise: CoachExercise) {}

  get averageTempo(): number | null {
    return this.tempos.length ? this.tempos.reduce((a, b) => a + b, 0) / this.tempos.length : null;
  }

  update(landmarks: Landmark[], timeMs: number): CoachFrame {
    const gap = this.lastTime === null ? 0 : (timeMs - this.lastTime) / 1000;
    this.lastTime = timeMs;

    const near = this.score(landmarks, 1) > this.score(landmarks, 0) ? 1 : 0;
    if (this.score(landmarks, near) < VISIBLE) {
      // Losing sight of the body mid-rep must not count as finishing it.
      this.reset();
      return this.frame(false, 0, false);
    }

    const body = sideOf(landmarks, near);
    const blocker = this.exercise.blocker?.(body) ?? null;
    if (blocker) {
      this.reset();
      this.blocked = true;
      this.say(blocker, false);
      return this.frame(true, 0, false);
    }

    if (this.blocked) {
      this.blocked = false;
      this.say('In position. Start when you are ready.', true);
    }

    const fault = this.exercise.fault?.(body, landmarks) ?? null;
    this.faultFrames = fault ? this.faultFrames + 1 : 0;
    const lasting = fault && this.faultFrames >= FAULT_FRAMES ? fault : null;
    if (lasting) this.say(lasting, false);

    if (this.exercise.hold) {
      const depth = this.depth(landmarks, near, this.tracks[0]);
      return this.frame(true, depth, this.hold(depth, gap, lasting));
    }

    const sides = this.exercise.alternating
      ? [0, 1].filter(offset => this.score(landmarks, offset) >= VISIBLE)
      : [near];
    let deepest = 0;
    let counted = false;
    for (const offset of sides) {
      const limb = this.tracks[this.exercise.alternating ? offset : 0];
      const depth = this.depth(landmarks, offset, limb);
      counted = this.rep(limb, depth, timeMs, lasting) || counted;
      deepest = Math.max(deepest, depth);
    }
    return this.frame(true, deepest, counted);
  }

  /** Follows one limb with hysteresis; true when it completes a full rep. */
  private rep(limb: Track, depth: number, timeMs: number, fault: string | null): boolean {
    if (!limb.working) {
      if (depth > 0.3) Object.assign(limb, { working: true, startedAt: timeMs, deepest: depth, fault: null });
      return false;
    }
    limb.fault = fault ?? limb.fault;
    limb.deepest = Math.max(limb.deepest, depth);
    if (depth >= 0.14) return false;

    limb.working = false;
    const seconds = (timeMs - limb.startedAt) / 1000;
    const { fast, short } = this.exercise;
    if (limb.deepest < 0.9) {
      this.short++;
      this.say(short, false);
      return false;
    }
    // Faster than this is tracking noise, not a rep.
    if (seconds < (fast ? 0.15 : 0.4)) return false;

    this.reps++;
    this.tempos.push(seconds);
    if (limb.fault) {
      this.say(limb.fault, false);
      return true;
    }
    this.clean++;
    if (fast || seconds >= 1.2) this.say('Good rep.', true);
    else this.say('Good range. Now slow it down.', false);
    return true;
  }

  /** Runs the clock while the position is right; true every ten seconds. */
  private hold(depth: number, gap: number, fault: string | null): boolean {
    if (depth < HELD) {
      this.say(this.exercise.short, false);
      return false;
    }
    const before = Math.floor(this.held);
    const time = Math.min(gap, MAX_GAP);
    this.held += time;
    if (!fault) this.heldClean += time;
    if (!fault) this.say('Hold it there.', true);
    this.reps = Math.floor(this.held);
    this.clean = Math.floor(this.heldClean);
    return this.reps > before && this.reps % 10 === 0;
  }

  private depth(landmarks: Landmark[], offset: number, limb: Track): number {
    const { start, full, joint, measure } = this.exercise;
    const [a, b, c] = joint.map(index => landmarks[index + offset]);
    const raw = measure ? measure(sideOf(landmarks, offset)) : angle(a, b, c);
    limb.smooth = limb.smooth === null ? raw : limb.smooth + (raw - limb.smooth) * 0.5;
    return Math.min(1, Math.max(0, (limb.smooth - start) / (full - start)));
  }

  private score(landmarks: Landmark[], offset: number): number {
    return Math.min(...this.exercise.joint.map(index => landmarks[index + offset]?.visibility ?? 0));
  }

  private reset(): void {
    this.tracks = [track(), track()];
    this.faultFrames = 0;
  }

  private say(cue: string, good: boolean): void {
    this.cue = cue;
    this.good = good;
  }

  private frame(tracked: boolean, depth: number, counted: boolean): CoachFrame {
    return {
      tracked,
      depth,
      counted,
      reps: this.reps,
      clean: this.clean,
      short: this.short,
      cue: tracked ? this.cue : this.exercise.setup,
      good: this.good,
      tempo: this.tempos[this.tempos.length - 1] ?? null,
    };
  }
}

function sideOf(landmarks: Landmark[], offset: number): Side {
  return {
    shoulder: landmarks[11 + offset],
    elbow: landmarks[13 + offset],
    wrist: landmarks[15 + offset],
    hip: landmarks[23 + offset],
    knee: landmarks[25 + offset],
    ankle: landmarks[27 + offset],
  };
}
