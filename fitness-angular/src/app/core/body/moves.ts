import { HIP_HALF, HIP_HEIGHT } from './figure';

export type V3 = [number, number, number];

/**
 * One position of the body. Lengths are metres and angles radians. World
 * coordinates are (out from the midline, up, forward); chest coordinates are
 * (out, towards the head, forward from the chest), measured from the shoulder.
 * A field ending in L is the left limb; it copies the right one unless given.
 */
export interface Pose {
  /** Pelvis: height below standing, forward and sideways offset. */
  drop: number;
  shift: number;
  across: number;
  /** Pelvis tilt: forward lean and sideways roll. */
  lean: number;
  tilt: number;
  /** Spine: rounding forward, bending sideways and turning. */
  curl: number;
  bend: number;
  twist: number;
  /** How far the head stays upright: 0 follows the spine, 1 stays vertical. */
  head: number;
  nod: [number, number];
  shrug: number;
  /** Hand target and elbow direction, in chest coordinates. */
  hand: V3;
  handL: V3;
  elbow: V3;
  elbowL: V3;
  /** Hand target in the world, used as far as `grip` says (0 to 1). */
  held: V3;
  heldL: V3;
  grip: number;
  /** 0 holds dumbbells across the body, 1 palm-in. */
  neutral: number;
  /** Ankle position in the world, toe-down pitch, and knee direction. */
  foot: V3;
  footL: V3;
  toe: number;
  toeL: number;
  knee: V3;
  kneeL: V3;
  /** How much the knees open as the pelvis drops. */
  flare: number;
  heel: number;
  /** Alternating knee drive, -1 to 1. */
  stride: number;
  /** Wrist curl towards the palm. */
  wrist: number;
}

/** Furniture: centre and half sizes in the world, tipped by `pitch`. */
export interface Prop {
  at: V3;
  size: V3;
  pitch?: number;
  /** An exercise ball or foam roller instead of a block; size[1] is its radius. */
  round?: 'ball' | 'roller';
}

export interface Move {
  /** Positions the rep passes through; it returns by the same path. */
  keys: Pose[];
  /** Seconds for one full rep. */
  seconds: number;
  /** A weight in each hand, in the right hand only, or one shared by both. */
  hold?: 'each' | 'right' | 'together';
  props?: Prop[];
  /** Where cables and bands are fixed, mirrored for the left hand. */
  anchor?: V3;
  /** False when the anchor is not a machine. */
  post?: boolean;
  /** Attaches the cable to the ankle instead of the hands. */
  tether?: 'foot';
  /** Where a landmine bar meets the floor. */
  pivot?: V3;
  /** Hands and feet swing round the shoulder and hip, so straight limbs stay straight. */
  arc?: boolean;
  /** Size of a held ball next to a medicine ball. */
  bulk?: number;
  /** Camera angle that shows this movement best. */
  yaw?: number;
}

/** What the figure holds. */
export type Load = 'none' | 'barbell' | 'dumbbell' | 'kettlebell' | 'cable' | 'band' | 'ball' | 'plate';

type Changes = Partial<Pose> & {
  /** Pelvis height above the floor; easier to write than `drop`. */
  y?: number;
  /** Feet this far from the midline. */
  stance?: number;
};

const NEUTRAL: Pose = {
  drop: 0,
  shift: 0,
  across: 0,
  lean: 0.02,
  tilt: 0,
  curl: 0,
  bend: 0,
  twist: 0,
  head: 0.45,
  nod: [0, 0],
  shrug: 0,
  hand: [0.1, -0.5, 0.05],
  handL: [0.1, -0.5, 0.05],
  elbow: [0.35, 0, -1],
  elbowL: [0.35, 0, -1],
  held: [0.2, 1, 0.3],
  heldL: [0.2, 1, 0.3],
  grip: 0,
  neutral: 0,
  foot: [0.13, 0.08, 0],
  footL: [0.13, 0.08, 0],
  toe: 0,
  toeL: 0,
  knee: [0.25, 0, 1],
  kneeL: [0.25, 0, 1],
  flare: 1,
  heel: 0,
  stride: 0,
  wrist: 0,
};

/** A position described by how it differs from another. */
function from(base: Pose, { y, stance, ...changes }: Changes): Pose {
  const pose: Pose = { ...base, ...changes };
  if (y !== undefined) pose.drop = HIP_HEIGHT - y;
  if (stance !== undefined) pose.foot = [stance, 0.08, 0];
  if (changes.hand && !changes.handL) pose.handL = changes.hand;
  if (changes.elbow && !changes.elbowL) pose.elbowL = changes.elbow;
  if (changes.held) {
    if (!changes.heldL) pose.heldL = changes.held;
    if (changes.grip === undefined && base.grip === 0) pose.grip = 1;
  }
  if ((changes.foot || stance !== undefined) && !changes.footL) pose.footL = pose.foot;
  if (changes.toe !== undefined && changes.toeL === undefined) pose.toeL = changes.toe;
  if (changes.knee && !changes.kneeL) pose.kneeL = changes.knee;
  return pose;
}

const pose = (changes: Changes): Pose => from(NEUTRAL, changes);

/** The other side's version of an alternating position. */
const mirror = (p: Pose): Pose => ({
  ...p,
  across: -p.across,
  tilt: -p.tilt,
  bend: -p.bend,
  twist: -p.twist,
  nod: [p.nod[0], -p.nod[1]],
  stride: -p.stride,
  hand: p.handL,
  handL: p.hand,
  elbow: p.elbowL,
  elbowL: p.elbow,
  held: p.heldL,
  heldL: p.held,
  foot: p.footL,
  footL: p.foot,
  toe: p.toeL,
  toeL: p.toe,
  knee: p.kneeL,
  kneeL: p.knee,
});

// --- Starting positions ---------------------------------------------------------

const QUARTER = Math.PI / 2;

/** On the back, head towards -z. */
const supine = pose({
  y: 0.115,
  lean: -QUARTER,
  head: 0.06,
  flare: 0,
  foot: [0.1, 0.07, 0.86],
  toe: -1.35,
  knee: [0.1, 1, 0],
  hand: [0.1, -0.5, -0.04],
  elbow: [1, 0, 0.1],
});
const supineBent = from(supine, { foot: [0.15, 0.08, 0.42], toe: 0 });

const BENCH_TOP = 0.42;
const onBench = from(supine, {
  y: BENCH_TOP + 0.115,
  foot: [0.24, 0.08, 0.42],
  toe: 0.05,
  knee: [0.3, 1, 0.3],
});
const seated = pose({
  y: BENCH_TOP + 0.11,
  lean: -0.04,
  flare: 0,
  foot: [0.17, 0.08, 0.42],
  knee: [0.2, 1, 0.8],
});
const kneeling = pose({
  y: 0.5,
  flare: 0,
  foot: [0.13, 0.06, -0.41],
  toe: 1.5,
  knee: [0.1, -1, 1],
});

/** A straight body from the toes (or raised feet) to shoulders at a height. */
function plank(shoulderY: number, footY = 0.19, footZ = -0.8, changes: Changes = {}): Pose {
  const angle = Math.asin((shoulderY - footY) / 1.335);
  const reach = 0.845;
  return pose({
    y: footY + reach * Math.sin(angle),
    shift: footZ + reach * Math.cos(angle),
    lean: QUARTER - angle,
    head: 0.16,
    flare: 0,
    foot: [0.09, footY, footZ],
    toe: 1.2,
    knee: [0, -1, 0.2],
    elbow: [0.8, -0.7, -0.6],
    grip: 1,
    ...changes,
  });
}

const allFours = pose({
  y: 0.49,
  shift: -0.25,
  lean: 1.44,
  head: 0.14,
  flare: 0,
  foot: [0.12, 0.06, -0.68],
  toe: 1.5,
  knee: [0, -1, 0.6],
  held: [0.2, 0.1, 0.25],
  elbow: [0.6, -0.4, -1],
});

/** Bent forward at the hips with a flat back. */
const bentOver = pose({
  drop: 0.12,
  shift: -0.2,
  lean: 1.12,
  stance: 0.15,
  hand: [0.05, -0.22, 0.47],
  elbow: [0.6, -0.4, -1],
});

const hanging = pose({
  y: 1.11,
  shift: -0.03,
  lean: -0.03,
  head: 0.3,
  flare: 0,
  foot: [0.07, 0.27, -0.06],
  toe: 0.7,
  held: [0.27, 2.09, 0],
  elbow: [1, 0, 0.2],
});

// --- Furniture --------------------------------------------------------------------

const bench = (z = -0.35, half = 0.6): Prop[] => [
  { at: [0, BENCH_TOP - 0.045, z], size: [0.14, 0.045, half] },
  { at: [0, 0.17, z - half + 0.14], size: [0.12, 0.17, 0.025] },
  { at: [0, 0.17, z + half - 0.14], size: [0.12, 0.17, 0.025] },
];
const SEAT: Prop[] = [
  { at: [0, BENCH_TOP - 0.05, -0.02], size: [0.19, 0.045, 0.19] },
  { at: [0, 0.17, -0.02], size: [0.05, 0.17, 0.05] },
];
/** A backrest behind a seated body that leans back by an angle. */
const backrest = (lean: number, half = 0.36): Prop => {
  const along = 0.4;
  return {
    at: [
      0,
      BENCH_TOP + 0.11 + along * Math.cos(lean) - 0.15 * Math.sin(lean),
      -along * Math.sin(lean) - 0.15 * Math.cos(lean),
    ],
    size: [0.15, half, 0.035],
    pitch: -lean,
  };
};
const PULL_UP_BAR: Prop[] = [
  { at: [0, 2.145, 0], size: [0.62, 0.016, 0.016] },
  { at: [0.62, 1.07, 0], size: [0.025, 1.07, 0.025] },
  { at: [-0.62, 1.07, 0], size: [0.025, 1.07, 0.025] },
];
const box = (height: number, z: number, half = 0.2): Prop => ({
  at: [0, height / 2, z],
  size: [0.27, height / 2, half],
});

// --- Movements --------------------------------------------------------------------

const backRack: Changes = { hand: [0.13, -0.02, -0.07], elbow: [0.4, -1, -0.5] };
const frontRack: Changes = { hand: [0.0, 0.0, 0.16], elbow: [0.35, -0.3, 1] };
const goblet: Changes = { hand: [-0.14, -0.13, 0.19], elbow: [0.3, -1, 0.1] };
const overhead: Changes = { hand: [0.09, 0.52, 0.03], elbow: [1, 0, 0.2] };
const sides: Changes = { hand: [0.08, -0.52, 0.02], elbow: [0.2, 0, -1], neutral: 1 };
const hipHands: Changes = { hand: [0.0, -0.43, 0.1], elbow: [1, 0, -0.6] };

const squatDown: Changes = { stance: 0.2, drop: 0.42, shift: -0.2, lean: 0.62 };
const uprightSquat: Changes = { stance: 0.21, drop: 0.46, shift: -0.12, lean: 0.36 };
const lungeDown: Changes = {
  y: 0.5,
  shift: -0.05,
  lean: 0.08,
  flare: 0,
  foot: [0.11, 0.08, 0.36],
  footL: [0.11, 0.17, -0.42],
  toe: 0,
  toeL: 1.0,
  knee: [0.05, 0, 1],
};
const splitStand: Changes = { ...lungeDown, y: 0.83 };

const define = (keys: Pose[], seconds: number, options: Omit<Move, 'keys' | 'seconds'> = {}): Move => ({
  keys,
  seconds,
  ...options,
});

/** Two halves of an alternating movement, passing through the middle. */
const alternate = (one: Pose, seconds: number, options: Omit<Move, 'keys' | 'seconds'> = {}): Move =>
  define([one, mirror(one)], seconds, options);

const SIDE_VIEW = 1.15;

const BASE = {
  idle: define([NEUTRAL, pose({ lean: 0.045, hand: [0.115, -0.495, 0.06] })], 5),

  // Squats and lunges
  squat: define([pose({ stance: 0.2, ...backRack }), pose({ ...squatDown, ...backRack })], 3.4, { yaw: 0.7 }),
  'air-squat': define([pose({ stance: 0.2 }), pose({ ...squatDown, hand: [0.02, 0.05, 0.5], elbow: [1, -0.4, 0] })], 3, { yaw: 0.8 }),
  'front-squat': define([pose({ stance: 0.2, ...frontRack }), pose({ ...uprightSquat, ...frontRack })], 3.4, { yaw: 0.75 }),
  'goblet-squat': define([pose({ stance: 0.21, ...goblet }), pose({ ...uprightSquat, ...goblet })], 3.4, { hold: 'together', yaw: 0.6 }),
  'dumbbell-squat': define([pose({ stance: 0.18, ...sides }), pose({ ...squatDown, stance: 0.18, lean: 0.5, hand: [0.1, -0.48, 0.2], elbow: [0.2, 0, -1], neutral: 1 })], 3.2, { yaw: 0.8 }),
  'overhead-squat': define([pose({ stance: 0.22, hand: [0.3, 0.44, 0], elbow: [1, 0, 0.1] }), pose({ ...uprightSquat, lean: 0.42, hand: [0.3, 0.42, -0.14], elbow: [1, 0, 0.1] })], 3.6, { yaw: 0.6 }),
  'sumo-squat': define([pose({ stance: 0.36, hand: [-0.13, -0.5, 0.12], elbow: [0.4, 0, -1] }), pose({ stance: 0.36, drop: 0.36, shift: -0.06, lean: 0.24, knee: [1, 0, 0.8], hand: [-0.13, -0.5, 0.12], elbow: [0.4, 0, -1] })], 3.2, { hold: 'together', yaw: 0.35 }),
  'box-squat': define([pose({ stance: 0.21, ...backRack }), pose({ stance: 0.21, y: 0.56, shift: -0.3, lean: 0.6, ...backRack })], 3.6, { props: [box(0.43, -0.36)], yaw: 1.0 }),
  'jump-squat': define([pose({ ...squatDown, lean: 0.7, hand: [0.08, -0.35, -0.3], elbow: [0.2, 0.4, -1] }), pose({ stance: 0.15, heel: 0.6 }), pose({ drop: -0.26, foot: [0.13, 0.3, 0], toe: 0.75, hand: [0.1, 0.3, 0.35], elbow: [1, -0.3, 0] })], 1.9, { yaw: 0.8 }),
  'wall-sit': define([pose({ y: 0.52, shift: -0.3, lean: 0, flare: 0, stance: 0.15, foot: [0.15, 0.08, 0.12], ...hipHands }), pose({ y: 0.5, shift: -0.3, lean: 0, flare: 0, foot: [0.15, 0.08, 0.12], ...hipHands })], 4, { props: [{ at: [0, 0.85, -0.46], size: [0.55, 0.85, 0.03] }], yaw: 0.95 }),
  pistol: define([pose({ footL: [0.1, 0.3, 0.35], foot: [0.05, 0.08, 0], toeL: -0.4, hand: [0, -0.02, 0.5], elbow: [1, -0.4, 0] }), pose({ y: 0.42, shift: -0.17, lean: 0.75, flare: 0.3, foot: [0.05, 0.08, 0], footL: [0.12, 0.42, 0.62], toeL: -0.9, kneeL: [0.1, 1, 0.5], hand: [0, 0.12, 0.5], elbow: [1, -0.4, 0] })], 3.6, { yaw: 1.0, hold: 'together' }),
  lunge: define([pose({ stance: 0.11, ...sides }), pose({ ...lungeDown, ...sides })], 3, { yaw: SIDE_VIEW }),
  'barbell-lunge': define([pose({ stance: 0.11, ...backRack }), pose({ ...lungeDown, ...backRack })], 3.2, { yaw: 1.0 }),
  'walking-lunge': alternate(pose({ ...lungeDown, ...sides }), 3.6, { yaw: SIDE_VIEW }),
  'split-squat': define([pose({ ...splitStand, ...sides }), pose({ ...lungeDown, ...sides })], 3, { yaw: SIDE_VIEW }),
  'barbell-split-squat': define([pose({ ...splitStand, ...backRack }), pose({ ...lungeDown, ...backRack })], 3, { yaw: 1.0 }),
  'bulgarian-split-squat': define([pose({ ...splitStand, y: 0.86, footL: [0.1, 0.5, -0.5], toeL: 1.5, ...sides }), pose({ ...lungeDown, y: 0.55, lean: 0.25, footL: [0.1, 0.5, -0.55], toeL: 1.5, ...sides })], 3.2, { props: [box(0.42, -0.58, 0.16)], yaw: SIDE_VIEW }),
  'side-lunge': define([pose({ stance: 0.14, ...goblet }), pose({ y: 0.58, across: 0.26, shift: -0.16, lean: 0.6, flare: 0, foot: [0.38, 0.08, 0], footL: [0.5, 0.08, 0], knee: [0.3, 0, 1], ...goblet })], 3, { hold: 'together', yaw: 0.2 }),
  'step-up': define([pose({ ...sides, lean: 0.16, foot: [0.1, 0.48, 0.3], footL: [0.1, 0.08, -0.12] }), pose({ ...sides, y: 1.32, shift: 0.3, foot: [0.1, 0.48, 0.3], footL: [0.1, 0.48, 0.3] })], 3, { props: [box(0.4, 0.34, 0.24)], yaw: SIDE_VIEW }),
  'box-jump': define([pose({ ...squatDown, stance: 0.16, shift: -0.38, foot: [0.16, 0.08, -0.2], lean: 0.7, hand: [0.08, -0.35, -0.3], elbow: [0.2, 0.4, -1] }), pose({ y: 1.24, shift: 0.08, lean: 0.4, foot: [0.15, 0.6, 0.14], toe: 0.3, hand: [0.1, 0.2, 0.4], elbow: [1, -0.4, 0] }), pose({ y: 1.22, shift: 0.3, lean: 0.24, foot: [0.15, 0.53, 0.38], hand: [0.1, -0.1, 0.4], elbow: [0.6, -1, -0.3] })], 2.4, { props: [box(0.45, 0.4, 0.27)], yaw: SIDE_VIEW }),
  'leg-press': define([pose({ y: 0.4, shift: -0.35, lean: -0.75, head: 0.3, flare: 0, foot: [0.16, 0.98, 0.29], toe: -1.0, knee: [0.35, 1, -0.3], hand: [0.06, -0.42, 0.05], elbow: [0.6, 0, -1] }), pose({ y: 0.4, shift: -0.35, lean: -0.75, head: 0.3, flare: 0, foot: [0.13, 0.76, -0.02], toe: -1.0, knee: [0.45, 1, -0.6], hand: [0.06, -0.42, 0.05], elbow: [0.6, 0, -1] })], 3.2, { props: [{ at: [0, 0.6, -0.78], size: [0.2, 0.42, 0.04], pitch: -0.75 }, { at: [0, 0.26, -0.28], size: [0.2, 0.04, 0.2], pitch: -0.35 }, { at: [0, 0.1, -0.42], size: [0.18, 0.1, 0.42] }], yaw: SIDE_VIEW }),
  'leg-extension': define([from(seated, { foot: [0.13, 0.17, 0.33], hand: [0.05, -0.45, -0.02], elbow: [0.4, 0, -1] }), from(seated, { foot: [0.13, 0.6, 0.82], toe: -0.9, hand: [0.05, -0.45, -0.02], elbow: [0.4, 0, -1] })], 2.8, { props: [...SEAT, backrest(0.04)], yaw: SIDE_VIEW }),
  'leg-curl': define([pose({ y: 0.55, lean: QUARTER, head: 0.12, flare: 0, foot: [0.1, 0.52, -0.85], toe: 1.5, knee: [0, -1, 0], hand: [0.02, 0.3, 0.3], elbow: [1, 0, 0] }), pose({ y: 0.55, lean: QUARTER, head: 0.12, flare: 0, foot: [0.1, 0.93, -0.42], toe: 2.6, knee: [0, -1, -1], hand: [0.02, 0.3, 0.3], elbow: [1, 0, 0] })], 2.8, { props: bench(0.12, 0.62), yaw: SIDE_VIEW }),
  'hip-abduction-seated': define([from(seated, { foot: [0.07, 0.08, 0.42], knee: [0, 1, 0.8], ...hipHands }), from(seated, { foot: [0.34, 0.08, 0.34], knee: [1.2, 1, 0.6], ...hipHands })], 2.6, { props: [...SEAT, backrest(0.04)], yaw: 0.25 }),

  // Hips and hamstrings
  hinge: define([pose({ stance: 0.15, hand: [0.05, -0.51, 0.09], elbow: [0.3, 0, -1] }), pose({ stance: 0.15, drop: 0.1, shift: -0.22, lean: 1.15, hand: [0.05, -0.24, 0.46], elbow: [0.6, 0, -1] })], 3.6, { yaw: SIDE_VIEW }),
  deadlift: define([pose({ stance: 0.14, drop: 0.36, shift: -0.27, lean: 1.0, hand: [0.06, -0.3, 0.43], elbow: [0.4, 0, -1] }), pose({ stance: 0.14, hand: [0.06, -0.51, 0.1], elbow: [0.4, 0, -1] })], 3.4, { yaw: 1.05 }),
  'sumo-deadlift': define([pose({ stance: 0.38, drop: 0.4, shift: -0.17, lean: 0.72, knee: [1, 0, 0.8], hand: [-0.07, -0.4, 0.33], elbow: [0.4, 0, -1] }), pose({ stance: 0.38, hand: [-0.07, -0.51, 0.1], elbow: [0.4, 0, -1] })], 3.4, { yaw: 0.6 }),
  'single-leg-deadlift': define([pose({ foot: [0.05, 0.08, 0], hand: [0.03, -0.51, 0.08] }), pose({ y: 0.89, shift: -0.06, lean: 1.35, flare: 0, foot: [0.05, 0.08, 0], footL: [0.09, 0.86, -0.85], toeL: 1.3, kneeL: [0, -1, 0], hand: [0.03, -0.1, 0.5], elbow: [0.6, 0, -1] })], 3.6, { yaw: SIDE_VIEW }),
  swing: define([pose({ stance: 0.22, drop: 0.16, shift: -0.22, lean: 1.0, hand: [-0.17, -0.5, 0.05], elbow: [0.3, 0, -1] }), pose({ stance: 0.22, lean: -0.05, hand: [-0.17, -0.02, 0.5], elbow: [0.3, -1, 0] })], 1.9, { hold: 'together', yaw: 1.0 }),
  'pull-through': define([pose({ stance: 0.22, drop: 0.14, shift: -0.2, lean: 1.1, hand: [-0.17, -0.5, 0.1], elbow: [0.3, 0, -1] }), pose({ stance: 0.22, lean: -0.04, hand: [-0.17, -0.5, 0.14], elbow: [0.3, 0, -1] })], 3, { anchor: [0.02, 0.2, -0.95], yaw: SIDE_VIEW }),
  bridge: define([supineBent, from(supineBent, { y: 0.34, lean: -1.99, shift: 0.02, head: -0.2 })], 2.8, { yaw: SIDE_VIEW }),
  'single-leg-bridge': define([from(supineBent, { footL: [0.1, 0.5, 0.75], toeL: -1.2 }), from(supineBent, { y: 0.34, lean: -1.99, shift: 0.02, head: -0.2, footL: [0.1, 0.8, 0.72], toeL: -1.2 })], 3, { yaw: SIDE_VIEW }),
  'hip-thrust': define([pose({ y: 0.2, shift: 0.02, lean: -0.85, head: 0.35, flare: 0, foot: [0.17, 0.08, 0.5], knee: [0.2, 1, 0], hand: [0.05, -0.42, 0.18], elbow: [1, 0, 0] }), pose({ y: 0.49, shift: 0.08, lean: -1.5, head: 0.3, flare: 0, foot: [0.17, 0.08, 0.5], knee: [0.2, 1, 0.3], hand: [0.05, -0.42, 0.18], elbow: [1, 0, 0] })], 3, { props: [box(0.4, -0.52, 0.17)], yaw: SIDE_VIEW }),
  'donkey-kick': define([allFours, from(allFours, { foot: [0.1, 0.98, -0.5], footL: [0.12, 0.06, -0.68], toe: 2.6, toeL: 1.5, knee: [0, -0.4, -1], kneeL: [0, -1, 0.6] })], 2.6, { yaw: -SIDE_VIEW }),
  'fire-hydrant': define([allFours, from(allFours, { foot: [0.5, 0.5, -0.62], footL: [0.12, 0.06, -0.68], toe: 1.5, knee: [1, 0.2, 0.6], kneeL: [0, -1, 0.6] })], 2.6, { yaw: 2.5 }),
  'cable-kickback': define([pose({ lean: 0.3, footL: [0.1, 0.08, 0], foot: [0.1, 0.12, 0.12], held: [0.12, 1.08, 0.5], elbow: [0.5, -1, 0] }), pose({ lean: 0.38, footL: [0.1, 0.08, 0], foot: [0.1, 0.4, -0.7], toe: 0.7, held: [0.12, 1.08, 0.5], elbow: [0.5, -1, 0] })], 2.6, { anchor: [0.1, 0.12, 0.75], tether: 'foot', yaw: -SIDE_VIEW }),
  'leg-abduction': define([pose({ ...hipHands, foot: [0.09, 0.08, 0] }), pose({ ...hipHands, footL: [0.05, 0.08, 0], foot: [0.62, 0.32, 0], tilt: -0.07 })], 2.4, { yaw: 0.1 }),
  'leg-adduction': define([pose({ ...hipHands, footL: [0.05, 0.08, -0.05], foot: [0.45, 0.2, 0.05] }), pose({ ...hipHands, footL: [0.05, 0.08, -0.05], foot: [-0.12, 0.18, 0.16] })], 2.4, { anchor: [0.95, 0.15, 0.04], tether: 'foot', yaw: 0.2 }),
  'band-walk': define([pose({ ...squatDown, drop: 0.2, lean: 0.4, shift: -0.1, stance: 0.16, ...goblet }), pose({ ...squatDown, drop: 0.24, lean: 0.4, shift: -0.1, stance: 0.4, ...goblet })], 1.8, { yaw: 0.25 }),
  'good-morning': define([pose({ stance: 0.17, ...backRack }), pose({ stance: 0.17, drop: 0.08, shift: -0.2, lean: 1.2, ...backRack })], 3.6, { yaw: SIDE_VIEW }),
  'back-extension': define([pose({ y: 0.86, shift: 0, lean: 2.2, head: 0, flare: 0, foot: [0.1, 0.32, -0.63], toe: 0.6, knee: [0, -1, 0], hand: [-0.12, 0.0, 0.16], elbow: [1, -0.4, 0] }), pose({ y: 0.86, lean: 1.0, head: 0.1, flare: 0, foot: [0.1, 0.32, -0.63], toe: 0.6, knee: [0, -1, 0], hand: [-0.12, 0.0, 0.16], elbow: [1, -0.4, 0] })], 3.2, { props: [{ at: [0, 0.68, -0.0], size: [0.2, 0.05, 0.15], pitch: -0.6 }, { at: [0, 0.33, 0.0], size: [0.04, 0.33, 0.04] }, { at: [0, 0.2, -0.72], size: [0.2, 0.05, 0.05] }], yaw: SIDE_VIEW }),
  superman: define([pose({ y: 0.115, lean: QUARTER, head: 0.1, flare: 0, foot: [0.1, 0.1, -0.85], toe: 1.5, knee: [0, -1, 0], hand: [0.03, 0.52, 0.03], elbow: [1, 0, 0.2] }), pose({ y: 0.13, lean: 1.5, curl: -0.42, head: 0.25, flare: 0, foot: [0.12, 0.33, -0.8], toe: 1.6, knee: [0, -1, 0], hand: [0.03, 0.52, 0.0], elbow: [1, 0, 0.2] })], 3, { yaw: 1.3 }),

  // Calves
  calf: define([pose(hipHands), pose({ heel: 1, ...hipHands })], 2.2, { yaw: 2.6 }),
  'loaded-calf': define([pose(sides), pose({ heel: 1, ...sides })], 2.2, { yaw: 2.6 }),
  'barbell-calf': define([pose(backRack), pose({ heel: 1, ...backRack })], 2.2, { yaw: 2.6 }),
  'seated-calf': define([from(seated, { hand: [-0.02, -0.36, 0.34], elbow: [0.6, 0, -1] }), from(seated, { foot: [0.17, 0.16, 0.42], toe: 0.6, hand: [-0.02, -0.33, 0.36], elbow: [0.6, 0, -1] })], 2.2, { props: SEAT, yaw: SIDE_VIEW }),

  // Chest
  'bench-press': define([from(onBench, { hand: [0.12, 0.02, 0.52], elbow: [1, -0.5, -0.2] }), from(onBench, { hand: [0.13, -0.09, 0.13], elbow: [1, -0.5, -1] })], 3.2, { props: bench(), yaw: 1.05 }),
  'close-bench-press': define([from(onBench, { hand: [-0.02, 0.0, 0.52], elbow: [0.4, -1, -0.2] }), from(onBench, { hand: [-0.02, -0.14, 0.14], elbow: [0.35, -1, -0.6] })], 3.2, { props: bench(), yaw: 1.05 }),
  'incline-press': define([from(seated, { lean: -0.8, head: 0.2, foot: [0.24, 0.08, 0.42], hand: [0.09, 0.12, 0.5], elbow: [1, -0.6, 0] }), from(seated, { lean: -0.8, head: 0.2, foot: [0.24, 0.08, 0.42], hand: [0.13, -0.04, 0.14], elbow: [1, -0.8, -0.8] })], 3.2, { props: [...SEAT, backrest(0.8, 0.42)], yaw: 1.0 }),
  'decline-press': define([from(onBench, { y: 0.62, lean: -1.85, foot: [0.14, 0.42, 0.62], hand: [0.12, -0.05, 0.51], elbow: [1, -0.5, -0.2] }), from(onBench, { y: 0.62, lean: -1.85, foot: [0.14, 0.42, 0.62], hand: [0.13, -0.12, 0.13], elbow: [1, -0.5, -1] })], 3.2, { props: [{ at: [0, 0.38, -0.34], size: [0.14, 0.04, 0.62], pitch: -0.28 }, { at: [0, 0.22, 0.12], size: [0.1, 0.22, 0.03] }, { at: [0, 0.1, -0.75], size: [0.1, 0.1, 0.03] }], yaw: 1.05 }),
  'floor-press': define([from(supineBent, { hand: [0.06, 0, 0.52], elbow: [1, -0.6, -0.2] }), from(supineBent, { hand: [0.17, -0.06, 0.2], elbow: [1, -0.6, -1] })], 3, { yaw: 1.05 }),
  fly: define([from(onBench, { neutral: 1, hand: [-0.1, 0, 0.5], elbow: [1, -0.4, -0.3] }), from(onBench, { neutral: 1, hand: [0.48, -0.02, 0.06], elbow: [0.4, -0.5, -1] })], 3.4, { arc: true, props: bench(), yaw: 0.8 }),
  'incline-fly': define([from(seated, { lean: -0.8, head: 0.2, foot: [0.24, 0.08, 0.42], neutral: 1, hand: [-0.1, 0.1, 0.49], elbow: [1, -0.4, -0.3] }), from(seated, { lean: -0.8, head: 0.2, foot: [0.24, 0.08, 0.42], neutral: 1, hand: [0.48, 0.02, 0.06], elbow: [0.4, -0.5, -1] })], 3.4, { arc: true, props: [...SEAT, backrest(0.8, 0.42)], yaw: 0.7 }),
  pullover: define([from(onBench, { hand: [-0.14, 0.04, 0.5], elbow: [1, 0, 0.2] }), from(onBench, { hand: [-0.14, 0.5, 0.06], elbow: [1, 0, 0.4] })], 3.4, { arc: true, hold: 'together', props: bench(), yaw: SIDE_VIEW }),
  'push-up': define([plank(0.63, 0.19, -0.8, { held: [0.25, 0.1, 0.47] }), plank(0.22, 0.19, -0.8, { held: [0.25, 0.1, 0.47] })], 2.6, { yaw: SIDE_VIEW }),
  'close-push-up': define([plank(0.63, 0.19, -0.8, { held: [0.12, 0.1, 0.44], elbow: [0.3, -1, -0.5] }), plank(0.23, 0.19, -0.8, { held: [0.12, 0.1, 0.44], elbow: [0.3, -1, -0.8] })], 2.6, { yaw: SIDE_VIEW }),
  'scapular-push-up': define([plank(0.61, 0.19, -0.8, { held: [0.21, 0.1, 0.48] }), plank(0.665, 0.19, -0.8, { held: [0.21, 0.1, 0.48], curl: 0.12 })], 2.6, { yaw: SIDE_VIEW }),
  'wide-push-up': define([plank(0.57, 0.19, -0.8, { held: [0.42, 0.1, 0.48] }), plank(0.22, 0.19, -0.8, { held: [0.42, 0.1, 0.48], elbow: [1, -0.3, -0.6] })], 2.6, { yaw: 0.8 }),
  'incline-push-up': define([plank(0.98, 0.19, -0.85, { held: [0.24, 0.52, 0.28] }), plank(0.68, 0.19, -0.85, { held: [0.24, 0.52, 0.28] })], 2.6, { props: [box(0.42, 0.4, 0.2)], yaw: SIDE_VIEW }),
  'decline-push-up': define([plank(0.64, 0.6, -0.86, { held: [0.25, 0.1, 0.48] }), plank(0.23, 0.6, -0.82, { held: [0.25, 0.1, 0.48] })], 2.6, { props: [box(0.42, -0.95, 0.2)], yaw: SIDE_VIEW }),
  'knee-push-up': define([from(allFours, { y: 0.36, shift: -0.12, lean: 1.1, foot: [0.1, 0.16, -0.82], held: [0.25, 0.1, 0.33], elbow: [0.8, -0.7, -0.6] }), from(allFours, { y: 0.22, shift: -0.06, lean: 1.52, foot: [0.1, 0.16, -0.82], held: [0.25, 0.1, 0.33], elbow: [0.8, -0.7, -0.6] })], 2.6, { yaw: SIDE_VIEW }),
  dip: define([pose({ y: 1.16, lean: 0.16, flare: 0, foot: [0.08, 0.5, -0.38], toe: 0.9, held: [0.25, 1.12, 0.06], elbow: [0.3, 0, -1] }), pose({ y: 0.86, shift: -0.04, lean: 0.42, flare: 0, foot: [0.08, 0.22, -0.46], toe: 0.9, held: [0.25, 1.12, 0.06], elbow: [0.35, 0.6, -1] })], 3, { props: [{ at: [0.25, 1.06, 0], size: [0.018, 0.018, 0.34] }, { at: [-0.25, 1.06, 0], size: [0.018, 0.018, 0.34] }, { at: [0.25, 0.53, -0.3], size: [0.02, 0.53, 0.02] }, { at: [-0.25, 0.53, -0.3], size: [0.02, 0.53, 0.02] }], yaw: 0.85 }),
  push: define([pose({ stance: 0.16, lean: 0.06, hand: [0.1, -0.1, 0.16], elbow: [1, -0.35, -0.5] }), pose({ stance: 0.16, lean: 0.06, hand: [-0.04, -0.07, 0.5], elbow: [1, -0.3, 0] })], 2.8, { anchor: [0.3, 1.36, -0.95] }),
  'machine-press': define([from(seated, { hand: [0.12, -0.12, 0.17], elbow: [1, -0.4, -0.6] }), from(seated, { hand: [0.04, -0.09, 0.51], elbow: [1, -0.3, 0] })], 2.8, { props: [...SEAT, backrest(0.04)], anchor: [0.31, 0.85, 0.62], post: false, yaw: 0.85 }),
  crossover: define([pose({ foot: [0.1, 0.08, 0.16], footL: [0.1, 0.08, -0.16], lean: 0.2, hand: [0.46, 0.08, 0.1], elbow: [0.2, -0.4, -1] }), pose({ foot: [0.1, 0.08, 0.16], footL: [0.1, 0.08, -0.16], lean: 0.24, hand: [-0.16, -0.22, 0.43], elbow: [1, 0, -0.2] })], 3, { anchor: [1.0, 1.95, -0.1], yaw: 0.3 }),
  'low-crossover': define([pose({ foot: [0.1, 0.08, 0.16], footL: [0.1, 0.08, -0.16], lean: 0.08, hand: [0.36, -0.36, 0.02], elbow: [0.2, -0.2, -1] }), pose({ foot: [0.1, 0.08, 0.16], footL: [0.1, 0.08, -0.16], lean: 0.08, hand: [-0.14, 0.05, 0.47], elbow: [1, -0.5, 0] })], 3, { anchor: [1.0, 0.2, -0.1], yaw: 0.3 }),
  'pec-deck': define([from(seated, { hand: [0.46, -0.02, 0.12], elbow: [0.4, -0.5, -1] }), from(seated, { hand: [-0.12, -0.04, 0.46], elbow: [1, -0.4, 0] })], 2.8, { props: [...SEAT, backrest(0.04)], yaw: 0.4 }),

  // Back
  row: define([bentOver, from(bentOver, { hand: [0.09, -0.27, 0.04], elbow: [0.45, -0.2, -1] })], 2.8, { yaw: 1.2 }),
  'one-arm-row': define([pose({ y: 0.78, shift: -0.25, lean: 1.3, head: 0.2, foot: [0.18, 0.08, -0.32], footL: [0.12, 0.47, -0.52], toeL: 1.5, flare: 0, knee: [0.1, 0, 1], kneeL: [0, -1, 1], neutral: 1, hand: [0.02, -0.1, 0.5], handL: [0.02, 0.02, 0.52], elbow: [0.2, -0.4, -1] }), pose({ y: 0.78, shift: -0.25, lean: 1.3, head: 0.2, foot: [0.18, 0.08, -0.32], footL: [0.12, 0.47, -0.52], toeL: 1.5, flare: 0, knee: [0.1, 0, 1], kneeL: [0, -1, 1], neutral: 1, hand: [0.06, -0.24, 0.05], handL: [0.02, 0.02, 0.52], elbow: [0.2, -0.3, -1] })], 2.8, { hold: 'right', props: bench(0.0, 0.55), yaw: -0.95 }),
  'chest-supported-row': define([pose({ y: 0.7, shift: -0.2, lean: 0.9, head: 0.2, flare: 0, foot: [0.2, 0.17, -0.62], toe: 0.9, neutral: 1, hand: [0.02, -0.3, 0.42], elbow: [0.5, -0.3, -1] }), pose({ y: 0.7, shift: -0.2, lean: 0.9, head: 0.2, flare: 0, foot: [0.2, 0.17, -0.62], toe: 0.9, neutral: 1, hand: [0.1, -0.24, 0.02], elbow: [0.4, -0.2, -1] })], 2.8, { props: [{ at: [0, 0.8, 0.13], size: [0.14, 0.42, 0.035], pitch: 0.9 }, { at: [0, 0.36, 0.15], size: [0.03, 0.36, 0.03] }], yaw: 1.2 }),
  'renegade-row': define([plank(0.66, 0.19, -0.8, { foot: [0.22, 0.19, -0.8], held: [0.17, 0.13, 0.47], neutral: 1 }), plank(0.66, 0.19, -0.8, { foot: [0.22, 0.19, -0.8], held: [0.24, 0.5, 0.2], heldL: [0.17, 0.13, 0.47], neutral: 1, elbow: [0.2, -0.2, -1] })], 2.8, { yaw: -SIDE_VIEW }),
  'seated-row': define([pose({ y: 0.32, lean: 0.16, flare: 0, foot: [0.13, 0.3, 0.76], toe: -1.1, knee: [0.1, 1, 0], neutral: 1, hand: [-0.12, -0.12, 0.5], elbow: [0.4, -1, -0.4] }), pose({ y: 0.32, lean: -0.1, flare: 0, foot: [0.13, 0.3, 0.76], toe: -1.1, knee: [0.1, 1, 0], neutral: 1, hand: [-0.1, -0.29, 0.13], elbow: [0.3, -0.3, -1] })], 2.8, { props: [{ at: [0, 0.17, 0], size: [0.16, 0.035, 0.28] }, { at: [0, 0.3, 0.9], size: [0.22, 0.16, 0.025] }], anchor: [0.02, 0.62, 1.15], yaw: SIDE_VIEW }),
  'standing-row': define([pose({ stance: 0.17, drop: 0.08, hand: [-0.05, -0.12, 0.5], elbow: [0.5, -1, -0.4] }), pose({ stance: 0.17, drop: 0.08, lean: -0.04, neutral: 1, hand: [0.03, -0.27, 0.05], elbow: [0.4, -0.3, -1] })], 2.6, { anchor: [0.03, 1.2, 1.05], yaw: SIDE_VIEW }),
  'inverted-row': define([pose({ y: 0.4, shift: 0.45, lean: -1.32, head: 0.1, flare: 0, foot: [0.1, 0.12, 1.24], toe: -1.1, knee: [0, 1, 0], held: [0.27, 1.02, 0], elbow: [1, -0.3, -0.4] }), pose({ y: 0.68, shift: 0.46, lean: -1.02, head: 0.1, flare: 0, foot: [0.1, 0.12, 1.2], toe: -1.1, knee: [0, 1, 0], held: [0.27, 1.02, 0], elbow: [0.8, -0.5, -1] })], 2.8, { props: [{ at: [0, 1.06, 0], size: [0.62, 0.016, 0.016] }, { at: [0.62, 0.53, 0], size: [0.025, 0.53, 0.025] }, { at: [-0.62, 0.53, 0], size: [0.025, 0.53, 0.025] }], yaw: SIDE_VIEW }),
  pull: define([from(seated, { lean: -0.05, held: [0.4, 1.68, 0.1], grip: 1, elbow: [1, 0, 0.1] }), from(seated, { lean: -0.24, held: [0.36, 1.18, 0.1], grip: 1, elbow: [0.7, -1, -0.1] })], 3, { props: SEAT, anchor: [0.03, 2.1, 0.12], yaw: 3.6 }),
  'close-pulldown': define([from(seated, { lean: -0.08, neutral: 1, held: [0.08, 1.68, 0.12], grip: 1, elbow: [0.5, -0.3, 1] }), from(seated, { lean: -0.24, neutral: 1, held: [0.08, 1.12, 0.14], grip: 1, elbow: [0.35, -1, 0] })], 3, { props: SEAT, anchor: [0.03, 2.1, 0.12], yaw: 1.0 }),
  'straight-arm-pulldown': define([pose({ stance: 0.15, lean: 0.4, shift: -0.1, hand: [-0.03, 0.2, 0.48], elbow: [1, 0, 0] }), pose({ stance: 0.15, lean: 0.28, shift: -0.08, hand: [-0.03, -0.45, 0.25], elbow: [1, 0, -0.4] })], 2.8, { anchor: [0.03, 1.95, 0.85], yaw: SIDE_VIEW }),
  'pull-up': define([hanging, from(hanging, { y: 1.42, lean: -0.16, shift: -0.1, foot: [0.07, 0.6, -0.2], elbow: [0.8, -1, -0.2] })], 3, { props: PULL_UP_BAR, yaw: 3.5 }),
  'chin-up': define([from(hanging, { held: [0.17, 2.09, 0], elbow: [0.4, 0, 1] }), from(hanging, { y: 1.44, lean: -0.16, shift: -0.12, foot: [0.07, 0.62, -0.22], held: [0.17, 2.09, 0], elbow: [0.4, -1, 0.5] })], 3, { props: PULL_UP_BAR, yaw: 0.7 }),
  'scapular-pull-up': define([hanging, from(hanging, { y: 1.17, shrug: -0.04, foot: [0.07, 0.33, -0.08] })], 2.4, { props: PULL_UP_BAR, yaw: 3.5 }),
  shrug: define([pose(sides), pose({ ...sides, shrug: 0.055 })], 2, { yaw: 3.5 }),
  'barbell-shrug': define([pose({ hand: [0.06, -0.51, 0.1], elbow: [0.4, 0, -1] }), pose({ hand: [0.06, -0.51, 0.1], elbow: [0.4, 0, -1], shrug: 0.055 })], 2, { yaw: 3.7 }),
  'upright-row': define([pose({ hand: [-0.08, -0.49, 0.12], elbow: [1, 0, -0.4] }), pose({ hand: [-0.08, -0.06, 0.16], elbow: [1, 0.55, 0] })], 2.8, { yaw: 0.4 }),
  'reverse-fly': define([from(bentOver, { neutral: 1, hand: [-0.1, -0.12, 0.49] }), from(bentOver, { neutral: 1, hand: [0.49, -0.02, 0.05], elbow: [0.2, -1, -0.3] })], 2.8, { arc: true, yaw: 2.7 }),
  'face-pull': define([pose({ stance: 0.16, neutral: 1, hand: [-0.13, 0.1, 0.49], elbow: [1, -0.4, 0] }), pose({ stance: 0.16, neutral: 1, lean: -0.05, hand: [0.1, 0.14, 0.14], elbow: [1, 0.15, -0.5] })], 2.8, { anchor: [0.03, 1.62, 1.0], yaw: 0.9 }),
  'pull-apart': define([pose({ hand: [-0.05, 0, 0.51], elbow: [1, -0.5, 0] }), pose({ hand: [0.5, 0, 0.06], elbow: [0.2, -1, -0.5] })], 2.6, { anchor: [0, 1.41, 0.42], post: false, yaw: 0.5 }),

  // Shoulders
  press: define([pose({ stance: 0.15, hand: [0.09, 0.02, 0.17], elbow: [0.5, -1, 0.15] }), pose({ stance: 0.15, ...overhead })], 3, { yaw: 0.4 }),
  'seated-press': define([from(seated, { hand: [0.14, 0.05, 0.08], elbow: [1, -1, 0] }), from(seated, overhead)], 3, { props: [...SEAT, backrest(0.04)], yaw: 0.5 }),
  'one-arm-press': define([pose({ stance: 0.17, hand: [0.06, 0.04, 0.14], elbow: [0.6, -1, 0.15], handL: [0.0, -0.43, 0.1], elbowL: [1, 0, -0.6] }), pose({ stance: 0.17, hand: [0.05, 0.52, 0.02], elbow: [1, 0, 0.2], handL: [0.0, -0.43, 0.1], elbowL: [1, 0, -0.6] })], 2.8, { hold: 'right', yaw: 0.4 }),
  'push-press': define([pose({ stance: 0.16, drop: 0.14, shift: -0.05, lean: 0.08, hand: [0.09, 0.02, 0.17], elbow: [0.5, -1, 0.15] }), pose({ stance: 0.16, heel: 0.5, ...overhead })], 2.2, { yaw: 0.5 }),
  'arnold-press': define([pose({ hand: [-0.08, -0.04, 0.22], elbow: [0.1, -1, 0.5] }), pose({ hand: [0.16, 0.12, 0.1], elbow: [1, -1, 0] }), pose(overhead)], 3.6, { yaw: 0.4 }),
  'pike-push-up': define([pose({ y: 0.92, shift: -0.18, lean: 2.42, head: 0, flare: 0, foot: [0.1, 0.17, -0.55], toe: 0.9, knee: [0, -1, 0.4], held: [0.24, 0.1, 0.5], elbow: [1, 0, -0.4] }), pose({ y: 0.82, shift: -0.12, lean: 2.72, head: 0, flare: 0, foot: [0.1, 0.17, -0.55], toe: 0.9, knee: [0, -1, 0.4], held: [0.24, 0.1, 0.42], elbow: [1, 0, -0.8] })], 2.8, { yaw: SIDE_VIEW }),
  'handstand-push-up': define([pose({ y: 1.13, lean: 3.12, head: 0, flare: 0, foot: [0.08, 1.98, -0.02], toe: 2.8, knee: [0, 0, 1], held: [0.27, 0.1, 0.06], elbow: [1, 0, -0.4] }), pose({ y: 0.84, lean: 3.12, head: 0, flare: 0, foot: [0.08, 1.69, -0.02], toe: 2.8, knee: [0, 0, 1], held: [0.27, 0.1, 0.06], elbow: [1, 0, -0.6] })], 3, { props: [{ at: [0, 1.05, -0.24], size: [0.55, 1.05, 0.025] }], yaw: 0.8 }),
  'lateral-raise': define([pose(sides), pose({ hand: [0.5, 0.0, 0.08], elbow: [0.2, -0.3, -1], neutral: 1 })], 2.8, { arc: true, yaw: 0.35 }),
  'one-arm-lateral-raise': define([pose({ hand: [0.02, -0.5, 0.12], handL: [0, -0.43, 0.1], elbowL: [1, 0, -0.6] }), pose({ hand: [0.5, 0.0, 0.08], elbow: [0.2, -0.3, -1], handL: [0, -0.43, 0.1], elbowL: [1, 0, -0.6] })], 2.8, { arc: true, hold: 'right', anchor: [-0.75, 0.12, 0.08], yaw: 0.25 }),
  'front-raise': define([pose({ hand: [0.0, -0.5, 0.12], elbow: [0.5, 0, -1] }), pose({ hand: [-0.02, 0.02, 0.52], elbow: [1, -0.4, 0] })], 2.8, { arc: true, yaw: 0.95 }),
  'external-rotation': define([pose({ hand: [-0.16, -0.27, 0.19], elbow: [0.1, -1, -0.3], handL: [0.0, -0.43, 0.1], elbowL: [1, 0, -0.6] }), pose({ hand: [0.23, -0.27, 0.12], elbow: [0.05, -1, -0.3], handL: [0.0, -0.43, 0.1], elbowL: [1, 0, -0.6] })], 2.6, { hold: 'right', anchor: [-0.95, 1.12, 0.1], yaw: 0.35 }),
  'internal-rotation': define([pose({ hand: [0.23, -0.27, 0.12], elbow: [0.05, -1, -0.3], handL: [0.0, -0.43, 0.1], elbowL: [1, 0, -0.6] }), pose({ hand: [-0.16, -0.27, 0.19], elbow: [0.1, -1, -0.3], handL: [0.0, -0.43, 0.1], elbowL: [1, 0, -0.6] })], 2.6, { hold: 'right', anchor: [0.95, 1.12, 0.1], yaw: 0.35 }),
  'arm-circles': define([pose({ hand: [0.5, -0.12, 0.05], elbow: [0.2, -1, -0.3] }), pose({ hand: [0.5, 0.0, 0.16], elbow: [0.2, -1, -0.3] }), pose({ hand: [0.5, 0.14, 0.0], elbow: [0.2, -1, -0.3] })], 2, { yaw: 0.4 }),
  halo: define([pose({ hand: [-0.14, 0.06, 0.24], elbow: [1, -0.6, 0.2] }), pose({ hand: [0.1, 0.22, 0.02], handL: [-0.4, 0.24, 0.06], elbow: [1, 0, 0] }), pose({ hand: [-0.13, 0.16, -0.17], elbow: [1, 0.6, 0.4] })], 3, { hold: 'together', yaw: 0.6 }),

  // Arms
  curl: define([pose({ hand: [0.06, -0.5, 0.1], elbow: [0.1, -0.3, -1] }), pose({ hand: [0.05, -0.06, 0.22], elbow: [0.1, -1, -0.35] })], 2.8, { yaw: 0.7 }),
  'alternate-curl': alternate(pose({ hand: [0.05, -0.06, 0.22], elbow: [0.1, -1, -0.35], handL: [0.07, -0.51, 0.05], elbowL: [0.1, -0.3, -1] }), 3, { yaw: 0.5 }),
  'hammer-curl': define([pose({ ...sides, elbow: [0.1, -0.3, -1] }), pose({ neutral: 1, hand: [0.05, -0.06, 0.22], elbow: [0.1, -1, -0.35] })], 2.8, { yaw: 0.8 }),
  'seated-curl': define([from(seated, { hand: [0.12, -0.51, 0.03], elbow: [0.1, -0.3, -1] }), from(seated, { hand: [0.1, -0.06, 0.22], elbow: [0.1, -1, -0.35] })], 2.8, { props: SEAT, yaw: 0.8 }),
  'incline-curl': define([from(seated, { lean: -0.6, head: 0.2, hand: [0.12, -0.44, -0.27], elbow: [0.1, -0.3, -1] }), from(seated, { lean: -0.6, head: 0.2, hand: [0.1, -0.1, 0.2], elbow: [0.1, -1, -0.5] })], 3, { props: [...SEAT, backrest(0.6, 0.42)], yaw: 1.0 }),
  'preacher-curl': define([from(seated, { lean: 0.22, hand: [-0.03, -0.3, 0.43], elbow: [0.1, -1, 0.3] }), from(seated, { lean: 0.22, hand: [-0.03, 0.02, 0.27], elbow: [0.1, -1, 0.6] })], 3, { props: [...SEAT, { at: [0, 0.8, 0.37], size: [0.24, 0.17, 0.03], pitch: -0.75 }, { at: [0, 0.36, 0.42], size: [0.035, 0.36, 0.035] }], yaw: 1.05 }),
  'concentration-curl': define([from(seated, { lean: 0.65, foot: [0.32, 0.08, 0.38], knee: [0.8, 1, 0.8], hand: [-0.02, -0.35, 0.4], elbow: [0.1, -1, -0.2], handL: [0.06, -0.2, 0.32], elbowL: [1, 0, -0.4] }), from(seated, { lean: 0.65, foot: [0.32, 0.08, 0.38], knee: [0.8, 1, 0.8], hand: [-0.06, 0.02, 0.28], elbow: [0.1, -1, 0.1], handL: [0.06, -0.2, 0.32], elbowL: [1, 0, -0.4] })], 2.8, { hold: 'right', props: SEAT, yaw: 0.6 }),
  'high-curl': define([pose({ hand: [0.5, 0.02, 0.06], elbow: [0.2, -1, 0] }), pose({ hand: [0.13, 0.17, 0.05], elbow: [1, -0.3, 0] })], 2.8, { anchor: [1.0, 1.72, 0], yaw: 0.2 }),
  pushdown: define([pose({ stance: 0.13, lean: 0.14, hand: [-0.05, -0.12, 0.26], elbow: [0.15, -1, -0.4] }), pose({ stance: 0.13, lean: 0.14, hand: [-0.01, -0.49, 0.16], elbow: [0.15, -0.4, -1] })], 2.6, { anchor: [0.03, 1.95, 0.62], yaw: SIDE_VIEW }),
  'overhead-extension': define([pose({ hand: [-0.14, 0.19, -0.2], elbow: [0.35, 1, 0.5] }), pose({ hand: [-0.14, 0.51, -0.02], elbow: [0.5, 0, 1] })], 2.8, { hold: 'together', yaw: SIDE_VIEW }),
  'cable-overhead-extension': define([pose({ foot: [0.1, 0.08, 0.22], footL: [0.1, 0.08, -0.24], lean: 0.4, hand: [-0.12, 0.2, -0.16], elbow: [0.35, 1, 0.5] }), pose({ foot: [0.1, 0.08, 0.22], footL: [0.1, 0.08, -0.24], lean: 0.4, hand: [-0.1, 0.44, 0.26], elbow: [0.5, -0.3, 1] })], 2.8, { anchor: [0.03, 0.2, -0.85], yaw: SIDE_VIEW }),
  skullcrusher: define([from(onBench, { hand: [-0.04, 0.06, 0.52], elbow: [0.3, -0.6, 1] }), from(onBench, { hand: [-0.04, 0.27, 0.22], elbow: [0.3, 0, 1] })], 2.8, { props: bench(), yaw: SIDE_VIEW }),
  'triceps-kickback': define([from(bentOver, { neutral: 1, hand: [0.05, -0.24, 0.16], elbow: [0.1, -0.3, -1] }), from(bentOver, { neutral: 1, hand: [0.05, -0.52, -0.06], elbow: [0.1, 0, -1] })], 2.6, { yaw: SIDE_VIEW }),
  'bench-dip': define([pose({ y: 0.52, shift: 0.16, lean: -0.03, flare: 0, foot: [0.12, 0.09, 0.98], toe: -0.9, knee: [0, 1, 0], held: [0.21, 0.5, -0.03], elbow: [0.2, 0, -1] }), pose({ y: 0.26, shift: 0.19, lean: 0.02, flare: 0, foot: [0.12, 0.09, 0.98], toe: -0.9, knee: [0, 1, 0], held: [0.21, 0.5, -0.03], elbow: [0.2, 0.5, -1] })], 2.8, { props: [box(0.42, -0.16, 0.17)], yaw: SIDE_VIEW }),

  // Core
  crunch: define([from(supineBent, { hand: [-0.08, 0.12, 0.02], elbow: [1, 0.3, 0] }), from(supineBent, { curl: 0.75, hand: [-0.08, 0.12, 0.02], elbow: [1, 0.3, 0] })], 2.4, { yaw: SIDE_VIEW }),
  'sit-up': define([from(supineBent, { hand: [-0.12, -0.06, 0.16], elbow: [0.8, -0.8, 0] }), from(supineBent, { lean: -0.1, curl: 0.42, head: 0.3, hand: [-0.12, -0.06, 0.16], elbow: [0.8, -0.8, 0] })], 2.8, { yaw: SIDE_VIEW }),
  'reverse-crunch': define([from(supine, { foot: [0.06, 0.45, 0.62], toe: -0.5 }), from(supine, { y: 0.2, lean: -2.15, curl: 0.5, head: 0, foot: [0.06, 0.86, 0.02], toe: -0.9, knee: [0.1, 0.4, -1] })], 2.6, { yaw: SIDE_VIEW }),
  'leg-raise': define([from(supine, { foot: [0.06, 0.16, 0.86] }), from(supine, { foot: [0.06, 0.96, 0.1], toe: -2.2, knee: [0, 0.4, -1] })], 3, { arc: true, yaw: SIDE_VIEW }),
  'flutter-kick': alternate(from(supine, { foot: [0.07, 0.36, 0.82], footL: [0.07, 0.13, 0.86], hand: [0.02, -0.46, -0.06] }), 0.9, { yaw: SIDE_VIEW }),
  'v-up': define([from(supine, { hand: [0.02, 0.52, 0.03], elbow: [1, 0, 0.2] }), from(supine, { y: 0.13, lean: -0.75, curl: 0.4, head: 0.2, foot: [0.07, 0.72, 0.6], toe: -1.8, knee: [0, 1, -0.3], hand: [0.0, -0.02, 0.52], elbow: [1, -0.3, 0] })], 2.8, { yaw: SIDE_VIEW }),
  'dead-bug': alternate(from(supine, { foot: [0.09, 0.2, 0.82], footL: [0.09, 0.54, 0.4], toe: -1.2, toeL: -0.2, hand: [0.0, 0.04, 0.51], handL: [0.0, 0.5, 0.1], elbow: [1, 0, 0.1] }), 3.4, { yaw: SIDE_VIEW }),
  bicycle: alternate(from(supine, { curl: 0.55, twist: 0.4, foot: [0.09, 0.32, 0.8], footL: [0.09, 0.58, 0.18], toe: -1.2, toeL: -0.4, hand: [-0.08, 0.12, 0.02], elbow: [1, 0.3, 0] }), 1.7, { yaw: 1.0 }),
  'heel-touch': alternate(from(supineBent, { curl: 0.42, bend: 0.3, hand: [0.12, -0.52, 0.02], elbow: [1, 0, 0] }), 2, { yaw: 0.9 }),
  'russian-twist': alternate(pose({ y: 0.125, lean: -0.62, curl: 0.25, twist: 0.6, flare: 0, foot: [0.08, 0.3, 0.6], toe: -0.4, knee: [0.1, 1, 0], hand: [-0.17, -0.2, 0.36], elbow: [0.5, -1, 0] }), 2, { hold: 'together', yaw: 0.7 }),
  plank: define([plank(0.36, 0.19, -0.8, { held: [0.17, 0.05, 0.71], elbow: [0.1, -1, -0.8] }), plank(0.375, 0.19, -0.8, { held: [0.17, 0.05, 0.71], elbow: [0.1, -1, -0.8] })], 4, { yaw: SIDE_VIEW }),
  'side-plank': define([pose({ y: 0.33, across: 0.0, tilt: 1.32, flare: 0, head: 0.2, foot: [-0.78, 0.07, 0.03], footL: [0.8, 0.16, -0.03], toe: 0, knee: [0, 0, 1], held: [0.42, 0.06, 0.26], heldL: [-0.42, 1.0, 0], grip: 1, elbow: [0, 0.2, -1], elbowL: [0, 0, -1] }), pose({ y: 0.37, across: 0.0, tilt: 1.28, flare: 0, head: 0.2, foot: [-0.78, 0.07, 0.03], footL: [0.8, 0.16, -0.03], toe: 0, knee: [0, 0, 1], held: [0.42, 0.06, 0.26], heldL: [-0.42, 1.04, 0], grip: 1, elbow: [0, 0.2, -1], elbowL: [0, 0, -1] })], 4, { yaw: 0.25 }),
  'mountain-climber': alternate(plank(0.62, 0.19, -0.8, { held: [0.2, 0.1, 0.5], foot: [0.08, 0.26, -0.02], footL: [0.09, 0.19, -0.8], knee: [0.1, 0, 1], kneeL: [0, -1, 0.2] }), 0.95, { yaw: SIDE_VIEW }),
  'bird-dog': alternate(from(allFours, { foot: [0.1, 0.5, -1.08], footL: [0.12, 0.06, -0.68], toe: 1.5, knee: [0, -1, 0], kneeL: [0, -1, 0.6], held: [0.2, 0.1, 0.25], heldL: [0.17, 0.62, 0.78], grip: 1 }), 4, { yaw: SIDE_VIEW }),
  'hanging-knee-raise': define([hanging, from(hanging, { lean: -0.2, foot: [0.08, 0.86, 0.2], toe: 0.3, knee: [0.05, 1, 1] })], 2.6, { props: PULL_UP_BAR, yaw: 0.9 }),
  'hanging-leg-raise': define([hanging, from(hanging, { lean: -0.3, foot: [0.08, 1.2, 0.8], toe: -1.2, knee: [0, 1, 0] })], 3, { arc: true, props: PULL_UP_BAR, yaw: 0.95 }),
  rollout: define([from(kneeling, { y: 0.44, shift: -0.1, lean: 0.95, curl: 0.3, hand: [-0.02, -0.02, 0.5], held: [0.18, 0.14, 0.42], elbow: [1, 0, 0] }), from(kneeling, { y: 0.33, shift: 0.24, lean: 1.42, held: [0.18, 0.14, 1.24], elbow: [1, 0, 0] })], 3.4, { yaw: SIDE_VIEW }),
  'cable-crunch': define([from(kneeling, { lean: 0.3, hand: [-0.11, 0.12, 0.17], elbow: [0.6, -0.6, 0.8] }), from(kneeling, { y: 0.46, shift: -0.1, lean: 0.55, curl: 0.95, head: 0, hand: [-0.11, 0.12, 0.17], elbow: [0.6, -0.6, 0.8] })], 2.8, { anchor: [0.03, 1.95, 0.72], yaw: 1.3 }),
  woodchop: define([pose({ stance: 0.24, twist: -0.55, bend: -0.05, hand: [-0.17, 0.28, 0.38], elbow: [0.8, -0.4, 0] }), pose({ stance: 0.24, drop: 0.1, twist: 0.55, lean: 0.2, hand: [-0.17, -0.38, 0.3], elbow: [0.8, 0, -0.4] })], 2.6, { hold: 'together', anchor: [-0.95, 1.9, 0.15], yaw: 0.2 }),
  'pallof-press': define([pose({ stance: 0.19, drop: 0.05, hand: [-0.15, -0.12, 0.17], elbow: [0.8, -1, 0] }), pose({ stance: 0.19, drop: 0.05, hand: [-0.17, -0.1, 0.48], elbow: [1, -0.5, 0] })], 3, { hold: 'together', anchor: [-0.95, 1.3, 0.2], yaw: 0.6 }),
  'side-bend': define([pose({ ...sides, handL: [-0.08, 0.12, 0.02], elbowL: [1, 0.3, 0], bend: 0.42 }), pose({ ...sides, handL: [-0.08, 0.12, 0.02], elbowL: [1, 0.3, 0], bend: -0.22 })], 2.8, { hold: 'right', yaw: 0.15 }),
  hollow: define([from(supine, { lean: -1.42, curl: 0.42, foot: [0.05, 0.28, 0.83], hand: [0.0, 0.52, 0.05], elbow: [1, 0, 0.2] }), from(supine, { lean: -1.38, curl: 0.46, foot: [0.05, 0.32, 0.82], hand: [0.0, 0.52, 0.05], elbow: [1, 0, 0.2] })], 3, { yaw: SIDE_VIEW }),
  'bear-crawl': alternate(from(allFours, { y: 0.53, lean: 1.5, foot: [0.13, 0.17, -0.42], footL: [0.13, 0.17, -0.72], toe: 1.1, knee: [0, 0, 1], held: [0.2, 0.1, 0.18], heldL: [0.2, 0.1, 0.42], grip: 1 }), 1.6, { yaw: SIDE_VIEW }),

  // Conditioning and Olympic lifts
  run: define([pose({ stride: -1, lean: 0.12, drop: 0.03, hand: [0.04, -0.27, 0.16], elbow: [0.3, -0.5, -1] }), pose({ stride: 1, lean: 0.12, drop: 0.03, hand: [0.04, -0.27, 0.16], elbow: [0.3, -0.5, -1] })], 0.95, { yaw: SIDE_VIEW }),
  march: define([pose({ stride: -0.85, hand: [0.05, -0.3, 0.14], elbow: [0.3, -0.5, -1] }), pose({ stride: 0.85, hand: [0.05, -0.3, 0.14], elbow: [0.3, -0.5, -1] })], 1.7, { yaw: 1.0 }),
  carry: define([pose({ ...sides, stride: -0.35 }), pose({ ...sides, stride: 0.35 })], 1.5, { yaw: 0.6 }),
  'jumping-jack': define([pose({ stance: 0.07, ...sides }), pose({ drop: -0.08, foot: [0.3, 0.16, 0], toe: 0.4, hand: [0.2, 0.4, 0.02], elbow: [1, 0, 0] }), pose({ foot: [0.42, 0.08, 0], hand: [0.02, 0.52, 0.02], elbow: [1, 0, 0] })], 1.2, { yaw: 0.15 }),
  'jump-rope': define([pose({ stance: 0.07, drop: 0.05, hand: [0.2, -0.36, 0.12], elbow: [0.4, -0.5, -1] }), pose({ drop: -0.06, foot: [0.07, 0.15, 0], toe: 0.6, hand: [0.22, -0.34, 0.1], elbow: [0.4, -0.5, -1] })], 0.6, { yaw: 0.6 }),
  burpee: define([pose({ drop: -0.12, foot: [0.13, 0.19, 0], toe: 0.7, ...overhead }), pose({ stance: 0.16, y: 0.36, shift: -0.2, lean: 1.25, held: [0.22, 0.1, 0.36], elbow: [0.6, 0, -1] }), plank(0.63, 0.19, -0.92, { held: [0.22, 0.1, 0.36] }), plank(0.24, 0.19, -0.92, { held: [0.22, 0.1, 0.36] })], 4, { yaw: 1.05 }),
  skater: alternate(pose({ y: 0.74, across: 0.22, shift: -0.08, lean: 0.55, flare: 0, foot: [0.28, 0.08, 0], footL: [-0.34, 0.24, -0.36], toeL: 0.8, hand: [0.02, -0.38, 0.28], handL: [0.0, -0.3, 0.38], elbow: [0.4, 0, -1] }), 1.7, { yaw: 0.3 }),
  clean: define([pose({ stance: 0.14, drop: 0.36, shift: -0.27, lean: 1.0, hand: [0.06, -0.3, 0.43], elbow: [0.4, 0, -1] }), pose({ stance: 0.15, heel: 0.8, shrug: 0.03, hand: [0.04, -0.3, 0.12], elbow: [1, 0.4, -0.3] }), pose({ stance: 0.2, drop: 0.12, shift: -0.05, lean: 0.1, ...frontRack })], 3.2, { yaw: 0.9 }),
  'clean-and-press': define([pose({ stance: 0.14, drop: 0.36, shift: -0.27, lean: 1.0, hand: [0.06, -0.3, 0.43], elbow: [0.4, 0, -1] }), pose({ stance: 0.17, drop: 0.08, ...frontRack }), pose({ stance: 0.17, ...overhead })], 4, { yaw: 0.8 }),
  snatch: define([pose({ stance: 0.15, drop: 0.4, shift: -0.27, lean: 1.02, hand: [0.26, -0.28, 0.36], elbow: [0.4, 0, -1] }), pose({ stance: 0.16, heel: 0.8, hand: [0.24, -0.2, 0.12], elbow: [1, 0.5, -0.2] }), pose({ stance: 0.2, drop: 0.14, shift: -0.05, lean: 0.12, hand: [0.27, 0.45, 0], elbow: [1, 0, 0.1] })], 3.2, { yaw: 0.8 }),
  'one-arm-snatch': define([pose({ stance: 0.2, drop: 0.24, shift: -0.24, lean: 1.0, hand: [-0.17, -0.46, 0.2], elbow: [0.3, 0, -1], handL: [0.3, -0.3, 0], elbowL: [0.5, 0, -1] }), pose({ stance: 0.2, heel: 0.6, hand: [-0.02, -0.04, 0.24], elbow: [1, 0.5, 0], handL: [0.3, -0.35, 0], elbowL: [0.5, 0, -1] }), pose({ stance: 0.2, hand: [0.04, 0.52, 0.0], elbow: [1, 0, 0.1], handL: [0.3, -0.35, 0], elbowL: [0.5, 0, -1] })], 2.6, { hold: 'right', yaw: 0.8 }),
  thruster: define([pose({ ...uprightSquat, ...frontRack }), pose({ stance: 0.21, ...frontRack }), pose({ stance: 0.21, heel: 0.3, ...overhead })], 3, { yaw: 0.7 }),
  'high-pull': define([pose({ stance: 0.3, drop: 0.34, shift: -0.18, lean: 0.8, hand: [-0.13, -0.38, 0.35], elbow: [0.4, 0, -1] }), pose({ stance: 0.3, heel: 0.4, hand: [-0.13, -0.04, 0.19], elbow: [1, 0.55, 0] })], 2.4, { hold: 'together', yaw: 0.6 }),
  bike: define([pose({ y: 0.98, shift: -0.12, lean: 0.55, flare: 0, foot: [0.1, 0.55, 0.2], footL: [0.1, 0.22, 0.02], toe: 0.2, knee: [0, 0.5, 1], held: [0.2, 1.08, 0.5], elbow: [0.4, -1, 0] }), pose({ y: 0.98, shift: -0.12, lean: 0.55, flare: 0, foot: [0.1, 0.22, 0.02], footL: [0.1, 0.55, 0.2], toe: 0.2, knee: [0, 0.5, 1], held: [0.2, 1.08, 0.5], elbow: [0.4, -1, 0] })], 1, { props: [{ at: [0, 0.82, -0.16], size: [0.09, 0.035, 0.13] }, { at: [0, 0.4, -0.16], size: [0.02, 0.4, 0.02] }, { at: [0, 1.04, 0.5], size: [0.24, 0.016, 0.016] }, { at: [0, 0.52, 0.5], size: [0.02, 0.52, 0.02] }, { at: [0, 0.03, 0.17], size: [0.03, 0.03, 0.45] }], yaw: SIDE_VIEW }),
  'rowing-machine': define([pose({ y: 0.4, shift: 0.32, lean: 0.42, flare: 0, foot: [0.1, 0.24, 0.62], toe: -0.4, knee: [0.1, 1, 0], hand: [-0.08, -0.1, 0.5], elbow: [0.5, -1, 0] }), pose({ y: 0.4, shift: -0.2, lean: -0.3, flare: 0, foot: [0.1, 0.24, 0.62], toe: -0.8, knee: [0.1, 1, 0], hand: [-0.04, -0.2, 0.14], elbow: [0.4, -0.4, -1] })], 2.4, { props: [{ at: [0, 0.23, 0.1], size: [0.035, 0.03, 0.85] }, { at: [0, 0.1, -0.7], size: [0.15, 0.1, 0.02] }, { at: [0, 0.3, 0.95], size: [0.07, 0.3, 0.16] }], anchor: [0.02, 0.52, 0.85], post: false, yaw: SIDE_VIEW }),
  'battle-rope': alternate(pose({ stance: 0.2, drop: 0.2, shift: -0.12, lean: 0.45, hand: [0.0, 0.02, 0.36], handL: [0.0, -0.3, 0.36], elbow: [0.5, -1, -0.2] }), 0.6, { anchor: [0.04, 0.05, 1.3], post: false, yaw: 0.8 }),

  // Mobility
  'cat-cow': define([from(allFours, { curl: -0.45, lean: 1.75, head: 0.35 }), from(allFours, { curl: 0.7, lean: 1.05, head: -0.35, y: 0.51 })], 4, { yaw: SIDE_VIEW }),
  'childs-pose': define([from(allFours, {}), pose({ y: 0.24, shift: -0.5, lean: 1.5, curl: 0.18, head: 0, flare: 0, foot: [0.13, 0.06, -0.66], toe: 1.5, knee: [0.3, 0, 1], held: [0.18, 0.08, 0.5], elbow: [1, 0, 0.2] })], 6, { yaw: SIDE_VIEW }),
  cobra: define([pose({ y: 0.115, lean: QUARTER, head: 0.1, flare: 0, foot: [0.1, 0.1, -0.85], toe: 1.5, knee: [0, -1, 0], held: [0.24, 0.1, 0.34], elbow: [0.4, -0.6, -1] }), pose({ y: 0.12, lean: 1.4, curl: -0.95, head: 0.3, flare: 0, foot: [0.1, 0.1, -0.85], toe: 1.5, knee: [0, -1, 0], held: [0.24, 0.1, 0.34], elbow: [0.4, -0.6, -1] })], 5, { yaw: SIDE_VIEW }),
  'forward-fold': define([NEUTRAL, pose({ shift: -0.12, lean: 1.7, curl: 0.5, head: 0, hand: [0.0, 0.1, 0.51], elbow: [1, 0, 0] })], 5, { yaw: SIDE_VIEW }),
  'seated-forward-fold': define([pose({ y: 0.115, lean: 0, flare: 0, foot: [0.09, 0.08, 0.86], toe: -1.4, knee: [0, 1, 0], hand: [0.0, -0.3, 0.4], elbow: [0.6, -1, 0] }), pose({ y: 0.115, lean: 0.55, curl: 0.6, head: 0.1, flare: 0, foot: [0.09, 0.08, 0.86], toe: -1.4, knee: [0, 1, 0], hand: [0.0, 0.16, 0.5], elbow: [0.6, -1, 0] })], 5, { yaw: SIDE_VIEW }),
  'hip-flexor-stretch': define([pose({ ...lungeDown, y: 0.48, shift: -0.06, footL: [0.11, 0.06, -0.49], toeL: 1.5, ...hipHands }), pose({ ...lungeDown, y: 0.42, shift: 0.1, lean: -0.08, footL: [0.11, 0.06, -0.49], toeL: 1.5, ...hipHands })], 5, { yaw: SIDE_VIEW }),
  'butterfly-stretch': define([pose({ y: 0.115, lean: 0.02, flare: 0, foot: [0.04, 0.08, 0.36], knee: [1, 0.7, 0.3], held: [0.07, 0.17, 0.36], elbow: [1, -0.6, 0] }), pose({ y: 0.115, lean: 0.3, curl: 0.25, flare: 0, foot: [0.04, 0.08, 0.36], knee: [1, 0.2, 0.3], held: [0.07, 0.17, 0.36], elbow: [1, -0.6, 0] })], 5, { yaw: 0.4 }),
  'quad-stretch': define([pose({ foot: [0.09, 0.42, -0.4], footL: [0.09, 0.08, 0], toe: 1.6, toeL: 0, held: [0.12, 0.55, -0.42], heldL: [0.55, 1.3, 0], grip: 0.8, elbow: [0.4, 0, -1] }), pose({ foot: [0.09, 0.8, -0.3], footL: [0.09, 0.08, 0], toe: 2.4, toeL: 0, knee: [0.05, -1, 0], kneeL: [0.2, 0, 1], held: [0.12, 0.92, -0.3], heldL: [0.62, 1.35, 0], grip: 1, elbow: [0.4, 0, -1] })], 5, { yaw: -1.1 }),
  'calf-stretch': define([pose({ lean: 0.2, shift: 0.02, foot: [0.1, 0.08, 0.3], footL: [0.1, 0.08, -0.34], held: [0.2, 1.3, 0.62], elbow: [0.5, -1, 0] }), pose({ y: 0.82, lean: 0.42, shift: 0.12, foot: [0.1, 0.08, 0.3], footL: [0.1, 0.08, -0.42], held: [0.2, 1.3, 0.62], elbow: [0.5, -1, 0] })], 5, { props: [{ at: [0, 1, 0.74], size: [0.5, 1, 0.03] }], yaw: 1.3 }),
  'chest-stretch': define([pose({ hand: [0.1, -0.46, -0.16], elbow: [0.4, 0, -1] }), pose({ curl: -0.2, hand: [0.02, -0.42, -0.31], elbow: [0.5, 0, -1] })], 5, { yaw: 0.7 }),
  'shoulder-stretch': define([pose({ hand: [0.1, -0.1, 0.5], elbow: [1, -0.5, 0], handL: [-0.02, -0.25, 0.32], elbowL: [0.6, -1, 0] }), pose({ hand: [-0.46, -0.05, 0.24], elbow: [0.4, -0.5, 1], handL: [-0.1, -0.05, 0.3], elbowL: [0.6, -1, 0.4] })], 5, { yaw: 0.3 }),
  'triceps-stretch': define([pose({ ...overhead, handL: [-0.12, 0.3, 0.05], elbowL: [1, 0, 0.3] }), pose({ hand: [-0.13, 0.08, -0.13], elbow: [0.3, 1, 0.3], handL: [-0.32, 0.26, -0.02], elbowL: [0.6, 1, 0.3] })], 5, { yaw: 2.7 }),
  'side-stretch': alternate(pose({ stance: 0.17, bend: 0.5, handL: [-0.08, 0.5, 0.02], elbowL: [1, 0, 0.1], hand: [0.0, -0.43, 0.1], elbow: [1, 0, -0.6] }), 6, { yaw: 0.15 }),
  'neck-tilt': alternate(pose({ nod: [0, 0.55] }), 5, { yaw: 0.2 }),
  'neck-nod': define([pose({ nod: [-0.35, 0] }), pose({ nod: [0.6, 0] })], 4.5, { yaw: 0.9 }),
  'torso-twist': alternate(pose({ twist: 0.75, hand: [0.0, -0.05, 0.3], elbow: [1, 0, -0.2] }), 3.4, { yaw: 0.3 }),
};

// --- Variations of the movements above -----------------------------------------------

type Options = Partial<Omit<Move, 'keys'>>;

const vary = (move: Move, options: Options): Move => ({ ...move, ...options });

/** The same movement with other hands, such as a bar on the back. */
const carrying = (move: Move, arms: Changes, options: Options = {}): Move => ({
  ...move,
  hold: undefined,
  ...options,
  keys: move.keys.map(key => from(key, { neutral: 0, ...arms })),
});

const ON_HIP: Changes = { handL: [0.0, -0.43, 0.1], elbowL: [1, 0, -0.6] };
const AT_SIDE: Changes = { handL: [0.12, -0.5, 0.03], elbowL: [0.4, 0, -1] };

/** The right arm works while the left rests. */
const oneArm = (move: Move, rest: Changes = ON_HIP, options: Options = {}): Move => ({
  ...move,
  hold: 'right',
  ...options,
  keys: move.keys.map(key => from(key, rest)),
});

/** The arms take turns: one is at the top while the other is at the bottom. */
const seesaw = (move: Move, options: Options = {}): Move => {
  const start = move.keys[0];
  const end = move.keys[move.keys.length - 1];
  const one = from(start, { handL: end.handL, elbowL: end.elbowL });
  return { ...move, ...options, keys: [one, mirror(one)] };
};

/** An arm movement done from another body position. */
const armsOn = (base: Pose, move: Move, options: Options = {}): Move => ({
  ...move,
  props: undefined,
  ...options,
  keys: move.keys.map(({ hand, handL, elbow, elbowL, neutral, shrug }) => ({
    ...base,
    hand,
    handL,
    elbow,
    elbowL,
    neutral,
    shrug,
  })),
});

const RECLINED_PROPS: Prop[] = [...SEAT, backrest(0.8, 0.42)];
const reclined = from(seated, { lean: -0.8, head: 0.2, foot: [0.24, 0.08, 0.42] });
const seatedOver = from(seated, { lean: 1.05, head: 0.3, foot: [0.17, 0.08, 0.36] });
const UPRIGHT_SEAT: Prop[] = [...SEAT, backrest(0.04)];
const onDecline = BASE['decline-press'].keys[0];
const DECLINE_PROPS = BASE['decline-press'].props;
/** Chest down on an incline bench. */
const proneIncline = BASE['chest-supported-row'].keys[0];
const PRONE_INCLINE_PROPS = BASE['chest-supported-row'].props;
/** Chest down on a high flat bench. */
const proneHigh = pose({ y: 0.8, lean: QUARTER, head: 0.12, flare: 0, foot: [0.1, 0.78, -0.85], toe: 1.5, knee: [0, -1, 0] });
const HIGH_BENCH: Prop[] = [
  { at: [0, 0.635, 0.0], size: [0.14, 0.045, 0.72] },
  { at: [0, 0.29, -0.5], size: [0.12, 0.29, 0.025] },
  { at: [0, 0.29, 0.4], size: [0.12, 0.29, 0.025] },
];
const FRONT_PAD: Prop[] = [
  ...SEAT,
  { at: [0, 0.88, 0.2], size: [0.13, 0.17, 0.03] },
  { at: [0, 0.44, 0.27], size: [0.03, 0.44, 0.03] },
];
const exerciseBall = (z: number, radius = 0.3): Prop => ({ at: [0, radius, z], size: [radius, radius, radius], round: 'ball' });
const roller = (z: number): Prop[] => [{ at: [0, 0.075, z], size: [0.3, 0.075, 0.075], round: 'roller' }];
const TREADMILL: Prop[] = [
  { at: [0, 0.0, 0.05], size: [0.32, 0.02, 0.8] },
  { at: [0.33, 0.55, 0.62], size: [0.025, 0.55, 0.025] },
  { at: [-0.33, 0.55, 0.62], size: [0.025, 0.55, 0.025] },
  { at: [0, 1.12, 0.62], size: [0.34, 0.09, 0.025], pitch: -0.5 },
];
const SLED: Prop[] = [
  { at: [0, 0.07, 1.0], size: [0.3, 0.05, 0.42] },
  { at: [0.2, 0.5, 0.72], size: [0.02, 0.45, 0.02] },
  { at: [-0.2, 0.5, 0.72], size: [0.02, 0.45, 0.02] },
];
const LANDMINE: V3 = [0, 0.03, -1.0];

const extendOne: Move = define(
  [pose({ hand: [-0.04, 0.17, -0.2], elbow: [0.35, 1, 0.4] }), pose({ hand: [0.02, 0.52, 0.0], elbow: [0.5, 0, 1] })],
  2.8,
  { yaw: 2.3 }
);
const catchLow: Changes = { ...lungeDown, y: 0.7, lean: 0.05 };
const hangStart = pose({ stance: 0.15, drop: 0.1, shift: -0.18, lean: 0.75, hand: [0.05, -0.37, 0.36], elbow: [0.4, 0, -1] });
const [, cleanPull, cleanRack] = BASE.clean.keys;
const [, snatchPull, snatchTop] = BASE.snatch.keys;
const oneArmFloor = BASE['one-arm-snatch'].keys;
const oneRack = pose({ stance: 0.2, drop: 0.05, neutral: 1, hand: [-0.02, -0.02, 0.17], elbow: [0.4, -1, 0.2], ...ON_HIP });
const oneTop = pose({ stance: 0.2, hand: [0.05, 0.52, 0.02], elbow: [1, 0, 0.2], ...ON_HIP });
const kneel = (angle: number, changes: Changes = {}, lift = 0): Pose =>
  from(kneeling, { y: 0.07 + lift + 0.43 * Math.cos(angle), shift: 0.43 * Math.sin(angle), lean: angle, foot: [0.13, 0.06 + lift, -0.41], ...changes });
const crossedArms: Changes = { hand: [-0.12, -0.06, 0.16], elbow: [0.8, -0.8, 0] };
const airborne: Changes = { drop: -0.24, foot: [0.13, 0.28, 0], toe: 0.75 };
const armsBack: Changes = { hand: [0.08, -0.35, -0.3], elbow: [0.2, 0.4, -1] };
const armsUp: Changes = { hand: [0.1, 0.3, 0.35], elbow: [1, -0.3, 0] };
const loadUp = pose({ ...squatDown, lean: 0.7, ...armsBack });
const legUp = from(supine, { foot: [0.08, 0.72, 0.5], footL: [0.1, 0.07, 0.86], toe: -1.6, toeL: -1.35, knee: [0, 1, -0.5], kneeL: [0.1, 1, 0], hand: [0.0, -0.3, 0.38], elbow: [1, -0.4, 0] });
const longSit = BASE['seated-forward-fold'].keys[0];
const lowLunge = pose({ ...lungeDown, y: 0.4, shift: -0.08, lean: 1.0, foot: [0.11, 0.08, 0.38], footL: [0.11, 0.19, -0.86], toeL: 1.2, kneeL: [0, -1, 0.2], held: [0.3, 0.1, 0.42], elbow: [0.4, 0, -1] });

const MORE = {
  // One arm at a time
  'one-arm-bench-press': oneArm(BASE['bench-press'], AT_SIDE),
  'one-arm-floor-press': oneArm(BASE['floor-press'], AT_SIDE),
  'one-arm-fly': oneArm(BASE.fly, AT_SIDE),
  'one-arm-curl': oneArm(BASE.curl),
  'one-arm-preacher-curl': oneArm(BASE['preacher-curl'], { handL: [0.02, -0.38, 0.3], elbowL: [0.6, 0, -1] }),
  'one-arm-pushdown': oneArm(BASE.pushdown),
  'one-arm-extension': oneArm(extendOne),
  'one-arm-kickback': oneArm(BASE['triceps-kickback'], { handL: [-0.02, -0.33, 0.34], elbowL: [0.6, 0, -1] }),
  'one-arm-upright-row': oneArm(BASE['upright-row']),
  'one-arm-crossover': oneArm(BASE.crossover),
  'one-arm-seated-row': oneArm(BASE['seated-row'], { handL: [0.02, -0.36, 0.3], elbowL: [0.6, 0, -1] }, { yaw: -SIDE_VIEW }),
  'one-arm-standing-row': oneArm(BASE['standing-row'], ON_HIP, { yaw: -SIDE_VIEW }),
  'one-arm-pulldown': define([from(seated, { lean: -0.05, held: [0.22, 1.7, 0.12], heldL: [0.17, 0.62, 0.22], elbow: [0.6, -0.3, 1], elbowL: [0.6, 0, -1] }), from(seated, { lean: -0.16, held: [0.24, 1.12, 0.1], heldL: [0.17, 0.62, 0.22], elbow: [0.5, -1, -0.1], elbowL: [0.6, 0, -1] })], 3, { hold: 'right', props: SEAT, anchor: [0.15, 2.1, 0.16], post: false, yaw: 0.7 }),
  'one-arm-swing': define([pose({ stance: 0.22, drop: 0.16, shift: -0.22, lean: 1.0, hand: [-0.17, -0.5, 0.05], elbow: [0.3, 0, -1], handL: [0.3, -0.35, -0.1], elbowL: [0.4, 0, -1] }), pose({ stance: 0.22, lean: -0.05, hand: [-0.12, -0.02, 0.51], elbow: [0.3, -1, 0], handL: [0.25, -0.44, -0.05], elbowL: [0.4, 0, -1] })], 1.9, { hold: 'right', yaw: 0.9 }),
  'one-arm-clean': define([oneArmFloor[0], oneArmFloor[1], oneRack], 2.8, { hold: 'right', yaw: 0.7 }),
  'one-arm-clean-and-press': define([oneArmFloor[0], oneRack, oneTop], 3.4, { hold: 'right', yaw: 0.7 }),
  'one-arm-push-press': define([from(oneRack, { drop: 0.14, shift: -0.04 }), from(oneTop, { heel: 0.5 })], 2.3, { hold: 'right', yaw: 0.5 }),
  'one-arm-overhead-squat': define([oneTop, pose({ ...uprightSquat, lean: 0.42, hand: [0.08, 0.5, -0.17], elbow: [1, 0, 0.2], handL: [0.36, -0.1, 0.33], elbowL: [0.6, -0.6, -0.4] })], 3.6, { hold: 'right', yaw: 0.6 }),
  'alternate-press': seesaw(BASE.press),
  'alternate-row': seesaw(BASE.row),
  'alternate-floor-press': seesaw(BASE['floor-press']),
  'alternate-hammer-curl': seesaw(BASE['hammer-curl']),
  'alternate-incline-curl': seesaw(BASE['incline-curl']),
  'cross-body-curl': alternate(pose({ neutral: 1, hand: [-0.2, -0.1, 0.22], elbow: [0.2, -1, -0.3], handL: [0.08, -0.51, 0.03], elbowL: [0.1, -0.3, -1] }), 3, { yaw: 0.4 }),

  // Seated, reclined and prone arm work
  'seated-lateral-raise': armsOn(seated, BASE['lateral-raise'], { props: SEAT }),
  'seated-cable-lateral-raise': armsOn(seated, BASE['lateral-raise'], { props: SEAT, anchor: [-0.75, 0.12, 0.05] }),
  'seated-rear-raise': armsOn(seatedOver, BASE['reverse-fly'], { props: SEAT, yaw: 0.7 }),
  'seated-kickback': armsOn(seatedOver, BASE['triceps-kickback'], { props: SEAT }),
  'seated-one-arm-kickback': oneArm(armsOn(seatedOver, BASE['triceps-kickback'], { props: SEAT }), { handL: [-0.02, -0.26, 0.24], elbowL: [0.8, 0, -1] }),
  'seated-extension': armsOn(seated, BASE['overhead-extension'], { props: SEAT }),
  'incline-front-raise': armsOn(reclined, BASE['front-raise'], { props: RECLINED_PROPS }),
  'incline-extension': armsOn(reclined, BASE.skullcrusher, { props: RECLINED_PROPS }),
  'incline-cable-extension': armsOn(reclined, BASE.skullcrusher, { props: RECLINED_PROPS, anchor: [0.03, 0.4, -1.15] }),
  'decline-extension': armsOn(onDecline, BASE.skullcrusher, { props: DECLINE_PROPS }),
  'decline-fly': armsOn(onDecline, BASE.fly, { props: DECLINE_PROPS }),
  'prone-incline-curl': define([from(proneIncline, { neutral: 0, hand: [0.04, -0.33, 0.4], elbow: [0.1, -0.4, -1] }), from(proneIncline, { neutral: 0, hand: [0.03, 0.08, 0.36], elbow: [0.1, -1, 0.4] })], 2.8, { props: PRONE_INCLINE_PROPS, yaw: 1.2 }),
  'prone-incline-shrug': define([proneIncline, from(proneIncline, { shrug: -0.05, hand: [0.04, -0.28, 0.38] })], 2.4, { props: PRONE_INCLINE_PROPS, yaw: 2.6 }),
  'prone-incline-fly': define([from(proneIncline, { hand: [-0.08, -0.26, 0.42], elbow: [0.6, 0, -1] }), from(proneIncline, { hand: [0.49, -0.05, 0.04], elbow: [0.2, -1, -0.3] })], 2.8, { arc: true, props: PRONE_INCLINE_PROPS, yaw: 2.5 }),
  'prone-incline-front-raise': define([from(proneIncline, { neutral: 0, hand: [0.0, -0.3, 0.42] }), from(proneIncline, { neutral: 0, hand: [0.03, 0.46, 0.22], elbow: [1, 0, 0] })], 2.8, { arc: true, props: PRONE_INCLINE_PROPS, yaw: 1.2 }),
  'prone-rear-raise': define([from(proneHigh, { neutral: 1, hand: [0.06, -0.03, 0.5], elbow: [1, 0, -0.4] }), from(proneHigh, { neutral: 1, hand: [0.51, -0.02, 0.03], elbow: [0.2, -1, -0.3] })], 2.8, { props: HIGH_BENCH, yaw: 0.9 }),
  'one-arm-prone-rear-raise': oneArm(define([from(proneHigh, { neutral: 1, hand: [0.06, -0.03, 0.5], elbow: [1, 0, -0.4] }), from(proneHigh, { neutral: 1, hand: [0.51, -0.02, 0.03], elbow: [0.2, -1, -0.3] })], 2.8, { props: HIGH_BENCH, yaw: -0.9 }), { handL: [0.05, 0.05, 0.4], elbowL: [1, 0, 0] }),
  'seal-row': define([from(proneHigh, { hand: [0.08, -0.04, 0.5], elbow: [1, -0.4, 0] }), from(proneHigh, { hand: [0.12, -0.18, 0.1], elbow: [0.7, -0.3, -1] })], 2.8, { props: HIGH_BENCH, yaw: 1.1 }),
  'preacher-hammer-curl': carrying(BASE['preacher-curl'], { neutral: 1 }, {}),
  'around-the-world': define([from(onBench, { hand: [0.16, -0.5, 0.06], elbow: [1, 0, -0.5] }), from(onBench, { hand: [0.52, 0.0, 0.05], elbow: [0.3, -0.4, -1] }), from(onBench, { hand: [0.12, 0.5, 0.08], elbow: [1, 0, 0.4] })], 4, { props: bench(), yaw: 0.8 }),
  'tate-press': define([from(onBench, { hand: [-0.03, 0.0, 0.52], elbow: [1, 0, 0] }), from(onBench, { hand: [-0.12, -0.02, 0.24], elbow: [1, -0.1, 0.5] })], 2.8, { props: bench(), yaw: 0.6 }),
  'barbell-pullover': define([from(onBench, { hand: [0.04, 0.04, 0.52], elbow: [1, 0, 0.2] }), from(onBench, { hand: [0.04, 0.5, 0.05], elbow: [1, 0, 0.4] })], 3.4, { arc: true, props: bench(), yaw: SIDE_VIEW }),
  'decline-pullover': define([from(onDecline, { hand: [0.12, 0.04, 0.5], elbow: [1, 0, 0.2] }), from(onDecline, { hand: [0.12, 0.49, 0.05], elbow: [1, 0, 0.4] })], 3.4, { arc: true, props: DECLINE_PROPS, yaw: SIDE_VIEW }),
  scaption: define([pose(sides), pose({ neutral: 1, hand: [0.34, 0.02, 0.38], elbow: [0.6, -0.6, -0.5] })], 2.8, { yaw: 0.5 }),
  'lateral-to-front-raise': define([pose(sides), pose({ neutral: 1, hand: [0.5, 0.0, 0.08], elbow: [0.2, -0.3, -1] }), pose({ neutral: 1, hand: [-0.02, 0.0, 0.52], elbow: [1, -0.4, 0] })], 4, { arc: true, yaw: 0.5 }),
  'overhead-front-raise': define([pose({ hand: [0.0, -0.5, 0.12], elbow: [0.5, 0, -1] }), pose({ hand: [0.0, 0.02, 0.52], elbow: [1, -0.4, 0] }), pose({ hand: [0.03, 0.52, 0.03], elbow: [1, 0, 0.2] })], 3.4, { arc: true, yaw: 0.95 }),
  'cuban-press': define([pose({ hand: [0.04, -0.48, 0.1], elbow: [1, 0, -0.4] }), pose({ hand: [0.28, -0.24, 0.05], elbow: [1, 0.05, 0] }), pose({ hand: [0.28, 0.25, 0.03], elbow: [1, -0.05, 0] }), pose(overhead)], 4.4, { yaw: 0.35 }),
  'plate-curl': define([pose({ hand: [-0.06, -0.5, 0.12], elbow: [0.3, -0.3, -1] }), pose({ hand: [-0.06, -0.06, 0.24], elbow: [0.3, -1, -0.35] })], 2.8, { hold: 'together', yaw: 0.7 }),

  // Forearms
  'wrist-curl': define([from(seated, { lean: 0.55, hand: [0, -0.15, 0.37], elbow: [0.1, -1, -0.3], wrist: -0.6 }), from(seated, { lean: 0.55, hand: [0, -0.15, 0.37], elbow: [0.1, -1, -0.3], wrist: 0.8 })], 2.2, { props: SEAT, yaw: SIDE_VIEW }),
  'one-arm-wrist-curl': oneArm(define([from(seated, { lean: 0.55, hand: [0, -0.15, 0.37], elbow: [0.1, -1, -0.3], wrist: -0.6 }), from(seated, { lean: 0.55, hand: [0, -0.15, 0.37], elbow: [0.1, -1, -0.3], wrist: 0.8 })], 2.2, { props: SEAT, yaw: SIDE_VIEW }), { handL: [0.0, -0.18, 0.33], elbowL: [0.8, 0, -1] }),
  'cable-wrist-curl': define([from(seated, { lean: 0.55, hand: [0, -0.15, 0.37], elbow: [0.1, -1, -0.3], wrist: -0.6 }), from(seated, { lean: 0.55, hand: [0, -0.15, 0.37], elbow: [0.1, -1, -0.3], wrist: 0.8 })], 2.2, { props: SEAT, anchor: [0.03, 0.15, 1.05], yaw: SIDE_VIEW }),
  'bench-wrist-curl': define([from(kneeling, { shift: -0.12, lean: 0.9, hand: [0, 0, 0.41], elbow: [0.1, -1, -0.6], wrist: -0.6 }), from(kneeling, { shift: -0.12, lean: 0.9, hand: [0, 0, 0.41], elbow: [0.1, -1, -0.6], wrist: 0.8 })], 2.2, { props: [{ at: [0, 0.38, 0.4], size: [0.4, 0.045, 0.14] }, { at: [0, 0.17, 0.4], size: [0.03, 0.17, 0.1] }], yaw: SIDE_VIEW }),
  'behind-back-wrist-curl': define([pose({ hand: [0.0, -0.48, -0.17], elbow: [0.5, 0, -1], wrist: 0.5 }), pose({ hand: [0.0, -0.48, -0.17], elbow: [0.5, 0, -1], wrist: -0.7 })], 2.2, { yaw: 2.6 }),

  // Machines
  'hack-squat': define([pose({ y: 0.88, shift: -0.2, lean: -0.35, head: 0.3, flare: 0, foot: [0.17, 0.16, 0.2], toe: -0.15, hand: [0.05, 0.0, 0.14], elbow: [0.5, -1, 0.2] }), pose({ y: 0.5, shift: -0.07, lean: -0.35, head: 0.3, flare: 0, foot: [0.17, 0.16, 0.2], toe: -0.15, knee: [0.35, 0.2, 1], hand: [0.05, 0.0, 0.14], elbow: [0.5, -1, 0.2] })], 3.4, { props: [{ at: [0, 0.98, -0.4], size: [0.2, 0.62, 0.035], pitch: -0.35 }, { at: [0, 0.04, 0.26], size: [0.3, 0.04, 0.24] }, { at: [0, 0.35, -0.62], size: [0.04, 0.35, 0.04] }], yaw: SIDE_VIEW }),
  'leg-press-calf': define([from(BASE['leg-press'].keys[0], { toe: -1.3 }), from(BASE['leg-press'].keys[0], { foot: [0.14, 0.95, 0.24], toe: -0.7 })], 2.2, { props: BASE['leg-press'].props, yaw: SIDE_VIEW }),
  'seated-leg-curl': define([from(seated, { foot: [0.13, 0.55, 0.82], toe: -0.7, hand: [0.05, -0.45, -0.02], elbow: [0.4, 0, -1] }), from(seated, { foot: [0.13, 0.2, 0.18], toe: 0.6, hand: [0.05, -0.45, -0.02], elbow: [0.4, 0, -1] })], 2.8, { props: UPRIGHT_SEAT, yaw: SIDE_VIEW }),
  'band-leg-curl': define([from(seated, { foot: [0.13, 0.5, 0.82], toe: -0.7, ...hipHands }), from(seated, { foot: [0.13, 0.2, 0.18], toe: 0.6, ...hipHands })], 2.8, { props: SEAT, anchor: [0.1, 0.3, 1.3], tether: 'foot', yaw: SIDE_VIEW }),
  'one-leg-extension': define([from(seated, { foot: [0.13, 0.17, 0.33], hand: [0.05, -0.45, -0.02], elbow: [0.4, 0, -1] }), from(seated, { foot: [0.13, 0.6, 0.82], footL: [0.13, 0.17, 0.33], toe: -0.9, toeL: 0, hand: [0.05, -0.45, -0.02], elbow: [0.4, 0, -1] })], 2.8, { props: UPRIGHT_SEAT, yaw: SIDE_VIEW }),
  'standing-leg-curl': define([pose({ lean: 0.12, foot: [0.1, 0.12, -0.1], footL: [0.1, 0.08, 0], held: [0.2, 1.15, 0.42], elbow: [0.5, -1, 0] }), pose({ lean: 0.12, foot: [0.1, 0.62, -0.42], footL: [0.1, 0.08, 0], toe: 1.8, toeL: 0, held: [0.2, 1.15, 0.42], elbow: [0.5, -1, 0] })], 2.6, { props: [{ at: [0, 1.15, 0.5], size: [0.26, 0.018, 0.018] }, { at: [0, 0.57, 0.5], size: [0.03, 0.57, 0.03] }], yaw: -SIDE_VIEW }),
  'reverse-hyper': define([pose({ y: 1.0, lean: QUARTER, head: 0.12, flare: 0, foot: [0.09, 0.17, -0.1], toe: 0.4, held: [0.22, 0.78, 0.45], elbow: [1, 0, -0.3] }), pose({ y: 1.0, lean: QUARTER, head: 0.12, flare: 0, foot: [0.09, 1.02, -0.84], toe: 1.5, knee: [0, -1, 0.2], held: [0.22, 0.78, 0.45], elbow: [1, 0, -0.3] })], 3, { props: [{ at: [0, 0.83, 0.3], size: [0.2, 0.05, 0.32] }, { at: [0, 0.39, 0.3], size: [0.05, 0.39, 0.2] }], yaw: SIDE_VIEW }),
  'nordic-curl': define([kneel(0.05, crossedArms), kneel(1.05, crossedArms)], 3.8, { props: [{ at: [0, 0.17, -0.42], size: [0.22, 0.045, 0.05] }], yaw: SIDE_VIEW }),
  'glute-ham-raise': define([kneel(1.45, crossedArms, 0.55), kneel(0.1, crossedArms, 0.55)], 3.6, { props: [{ at: [0, 0.5, 0.06], size: [0.2, 0.08, 0.14] }, { at: [0, 0.74, -0.42], size: [0.2, 0.045, 0.045] }, { at: [0, 0.35, -0.5], size: [0.2, 0.35, 0.025] }, { at: [0, 0.21, 0.06], size: [0.04, 0.21, 0.04] }], yaw: SIDE_VIEW }),
  'machine-crunch': define([from(seated, { hand: [-0.03, 0.14, 0.2], elbow: [0.5, -0.8, 0.8] }), from(seated, { lean: 0.15, curl: 0.85, head: 0.1, hand: [-0.03, 0.14, 0.2], elbow: [0.5, -0.8, 0.8] })], 2.8, { props: UPRIGHT_SEAT, yaw: SIDE_VIEW }),
  'machine-dip': define([from(seated, { lean: 0.1, neutral: 1, hand: [0.08, -0.22, 0.14], elbow: [0.25, 0, -1] }), from(seated, { lean: 0.1, neutral: 1, hand: [0.08, -0.5, 0.1], elbow: [0.25, 0, -1] })], 2.6, { props: UPRIGHT_SEAT, yaw: 0.9 }),
  'machine-extension': define([from(seated, { lean: 0.22, hand: [-0.03, 0.02, 0.27], elbow: [0.1, -1, 0.6] }), from(seated, { lean: 0.22, hand: [-0.03, -0.3, 0.43], elbow: [0.1, -1, 0.3] })], 2.8, { props: BASE['preacher-curl'].props, yaw: 1.05 }),
  'machine-row': define([from(seated, { neutral: 1, hand: [0.0, -0.1, 0.5], elbow: [0.5, -1, -0.4] }), from(seated, { neutral: 1, hand: [0.06, -0.27, 0.06], elbow: [0.4, -0.3, -1] })], 2.8, { props: FRONT_PAD, yaw: 1.2 }),
  'machine-high-row': define([from(seated, { lean: 0.06, neutral: 1, hand: [0.05, 0.32, 0.4], elbow: [0.6, -0.6, 0.4] }), from(seated, { lean: 0.0, neutral: 1, hand: [0.12, -0.12, 0.12], elbow: [0.6, -0.8, -1] })], 2.8, { props: FRONT_PAD, yaw: 1.1 }),
  'machine-incline-press': define([from(seated, { lean: -0.3, head: 0.3, hand: [0.13, -0.05, 0.16], elbow: [1, -0.7, -0.4] }), from(seated, { lean: -0.3, head: 0.3, hand: [0.05, 0.16, 0.48], elbow: [1, -0.5, 0] })], 2.8, { props: [...SEAT, backrest(0.3)], yaw: 0.95 }),
  'machine-decline-press': define([from(seated, { hand: [0.13, -0.18, 0.16], elbow: [1, 0, -0.6] }), from(seated, { hand: [0.05, -0.3, 0.43], elbow: [1, 0, 0] })], 2.8, { props: UPRIGHT_SEAT, yaw: 0.95 }),
  'reverse-pec-deck': define([from(seated, { lean: 0.05, hand: [-0.1, -0.03, 0.49], elbow: [1, -0.5, 0] }), from(seated, { lean: 0.05, hand: [0.51, -0.03, 0.03], elbow: [0.2, -1, -0.4] })], 2.8, { props: FRONT_PAD, yaw: 2.6 }),
  'treadmill-run': vary(BASE.run, { props: TREADMILL }),
  'treadmill-walk': define([pose({ stride: -0.45, lean: 0.05, hand: [0.06, -0.42, 0.12], elbow: [0.3, 0, -1] }), pose({ stride: 0.45, lean: 0.05, hand: [0.06, -0.42, 0.12], elbow: [0.3, 0, -1] })], 1.3, { props: TREADMILL, yaw: SIDE_VIEW }),
  walk: define([pose({ stride: -0.45, lean: 0.04, hand: [0.07, -0.46, 0.08], elbow: [0.3, 0, -1] }), pose({ stride: 0.45, lean: 0.04, hand: [0.07, -0.46, 0.08], elbow: [0.3, 0, -1] })], 1.3, { yaw: SIDE_VIEW }),
  'stair-climber': alternate(pose({ y: 1.05, lean: 0.16, flare: 0, foot: [0.1, 0.55, 0.3], footL: [0.1, 0.26, -0.02], held: [0.32, 1.22, 0.4], elbow: [0.4, -0.4, -1] }), 1.6, { props: [{ at: [0, 0.09, -0.02], size: [0.26, 0.09, 0.14] }, { at: [0, 0.23, 0.32], size: [0.26, 0.23, 0.18] }, { at: [0.33, 1.18, 0.3], size: [0.02, 0.02, 0.35] }, { at: [-0.33, 1.18, 0.3], size: [0.02, 0.02, 0.35] }, { at: [0, 0.62, 0.62], size: [0.33, 0.62, 0.05] }], yaw: SIDE_VIEW }),
  elliptical: alternate(pose({ y: 1.0, lean: 0.06, flare: 0, foot: [0.12, 0.26, 0.32], footL: [0.12, 0.3, -0.32], toe: -0.05, toeL: 0.5, held: [0.24, 1.28, 0.22], heldL: [0.24, 1.28, 0.5], elbow: [0.4, -1, -0.4] }), 1.5, { props: [{ at: [0, 0.62, 0.66], size: [0.05, 0.62, 0.06] }, { at: [0, 0.03, 0.05], size: [0.05, 0.03, 0.75] }, { at: [0, 0.2, 0.78], size: [0.09, 0.2, 0.2] }], yaw: SIDE_VIEW }),
  'recumbent-bike': alternate(from(seated, { lean: -0.3, foot: [0.1, 0.62, 0.5], footL: [0.1, 0.4, 0.74], toe: -0.7, hand: [0.05, -0.44, 0.12], elbow: [0.4, 0, -1] }), 1.1, { props: [...SEAT, backrest(0.3), { at: [0, 0.25, 0.68], size: [0.05, 0.25, 0.14] }, { at: [0, 0.03, 0.3], size: [0.04, 0.03, 0.6] }], yaw: SIDE_VIEW }),

  // Barbell
  'landmine-row': define([from(bentOver, { neutral: 1, hand: [-0.13, -0.24, 0.46] }), from(bentOver, { neutral: 1, hand: [-0.11, -0.28, 0.13], elbow: [0.4, -0.2, -1] })], 2.8, { pivot: LANDMINE, yaw: 1.2 }),
  'one-arm-landmine-row': oneArm(define([from(bentOver, { neutral: 1, hand: [-0.08, -0.24, 0.46] }), from(bentOver, { neutral: 1, hand: [0.04, -0.28, 0.1], elbow: [0.3, -0.2, -1] })], 2.8, { yaw: -1.1 }), { handL: [-0.02, -0.33, 0.34], elbowL: [0.6, 0, -1] }, { pivot: [0.1, 0.03, -1.0] }),
  'supported-landmine-row': vary(carrying(BASE['chest-supported-row'], { neutral: 1 }), { pivot: [0, 0.2, -1.1] }),
  'landmine-press': define([pose({ stance: 0.17, lean: 0.1, neutral: 1, hand: [-0.12, -0.08, 0.2], elbow: [0.6, -1, 0] }), pose({ stance: 0.17, lean: 0.2, neutral: 1, hand: [-0.12, 0.25, 0.42], elbow: [1, -0.6, 0] })], 2.8, { pivot: [0, 0.03, 1.55], yaw: 1.0 }),
  'one-arm-landmine-press': oneArm(define([pose({ stance: 0.17, lean: 0.1, neutral: 1, hand: [-0.02, -0.02, 0.18], elbow: [0.4, -1, 0] }), pose({ stance: 0.17, lean: 0.2, neutral: 1, hand: [-0.06, 0.25, 0.44], elbow: [1, -0.6, 0] })], 2.8, { yaw: 0.95 }), ON_HIP, { pivot: [0.12, 0.03, 1.55] }),
  'landmine-twist': alternate(pose({ stance: 0.22, twist: 0.5, neutral: 1, hand: [-0.08, -0.32, 0.38], handL: [-0.3, -0.3, 0.3], elbow: [0.8, 0, -0.4] }), 2.6, { pivot: [0, 0.03, 1.5], yaw: 0.6 }),
  'rack-pull': define([pose({ stance: 0.14, drop: 0.12, shift: -0.2, lean: 0.75, hand: [0.06, -0.38, 0.34], elbow: [0.4, 0, -1] }), BASE.deadlift.keys[1]], 3, { yaw: 1.05 }),
  'side-handle-deadlift': define([pose({ stance: 0.15, drop: 0.4, shift: -0.2, lean: 0.72, neutral: 1, hand: [0.1, -0.42, 0.29], elbow: [0.3, 0, -1] }), pose({ stance: 0.15, ...sides })], 3.4, { yaw: 1.0 }),
  'cable-deadlift': vary(BASE.deadlift, { anchor: [0.05, 0.05, 0.3], post: false }),
  'hang-clean': define([hangStart, cleanPull, cleanRack], 2.8, { yaw: 0.9 }),
  'hang-snatch': define([from(hangStart, { hand: [0.24, -0.33, 0.3] }), snatchPull, snatchTop], 2.8, { yaw: 0.8 }),
  'split-clean': define([hangStart, cleanPull, pose({ ...catchLow, ...frontRack })], 3.2, { yaw: 1.0 }),
  'split-snatch': define([from(hangStart, { hand: [0.24, -0.33, 0.3] }), snatchPull, pose({ ...catchLow, hand: [0.27, 0.45, 0], elbow: [1, 0, 0.1] })], 3.2, { yaw: 1.0 }),
  'split-jerk': define([pose({ stance: 0.16, ...frontRack }), pose({ stance: 0.16, drop: 0.13, shift: -0.04, ...frontRack }), pose({ ...catchLow, ...overhead })], 3, { yaw: 1.0 }),
  'one-arm-split-jerk': define([oneRack, from(oneRack, { drop: 0.15 }), pose({ ...catchLow, hand: [0.05, 0.52, 0.02], elbow: [1, 0, 0.2], ...ON_HIP })], 3, { hold: 'right', yaw: 0.9 }),
  'one-arm-split-snatch': define([oneArmFloor[0], oneArmFloor[1], pose({ ...catchLow, hand: [0.05, 0.52, 0.0], elbow: [1, 0, 0.2], ...ON_HIP })], 3, { hold: 'right', yaw: 0.9 }),
  'squat-jerk': define([pose({ stance: 0.2, ...frontRack }), pose({ stance: 0.2, drop: 0.13, shift: -0.04, ...frontRack }), BASE['overhead-squat'].keys[1]], 3.4, { yaw: 0.7 }),
  'snatch-balance': define([pose({ stance: 0.2, hand: [0.24, -0.02, -0.06], elbow: [0.6, -1, -0.4] }), BASE['overhead-squat'].keys[1], BASE['overhead-squat'].keys[0]], 4, { yaw: 0.6 }),
  'dip-and-drive': define([pose({ stance: 0.17, ...frontRack }), pose({ stance: 0.17, drop: 0.16, shift: -0.05, ...frontRack }), pose({ stance: 0.17, heel: 0.8, ...frontRack })], 2.4, { yaw: 0.9 }),
  'zercher-squat': carrying(BASE['front-squat'], { hand: [-0.03, -0.24, 0.24], elbow: [0.2, -1, -0.2] }),
  'kneeling-squat': define([from(kneeling, { foot: [0.18, 0.06, -0.41], ...backRack }), from(kneeling, { y: 0.29, shift: -0.27, lean: 0.5, foot: [0.18, 0.06, -0.41], ...backRack })], 3, { yaw: SIDE_VIEW }),
  'kneeling-jump': define([from(kneeling, { y: 0.32, shift: -0.25, lean: 0.4, foot: [0.18, 0.06, -0.41], ...backRack }), pose({ y: 0.55, shift: -0.12, lean: 0.55, flare: 0, stance: 0.2, ...backRack })], 2.2, { yaw: SIDE_VIEW }),
  'seated-good-morning': define([from(seated, { foot: [0.28, 0.08, 0.36], ...backRack }), from(seated, { lean: 1.0, foot: [0.28, 0.08, 0.36], ...backRack })], 3.4, { props: SEAT, yaw: SIDE_VIEW }),
  'seated-twist-bar': alternate(from(seated, { twist: 0.65, ...backRack }), 3, { props: SEAT, yaw: 0.5 }),
  'barbell-side-bend': alternate(pose({ stance: 0.17, bend: 0.42, ...backRack }), 3.4, { yaw: 0.2 }),
  'barbell-step-up': carrying(BASE['step-up'], backRack),
  'barbell-bulgarian': carrying(BASE['bulgarian-split-squat'], backRack),
  'barbell-jump-squat': carrying(BASE['jump-squat'], backRack),
  'barbell-side-lunge': carrying(BASE['side-lunge'], backRack),
  'dumbbell-box-squat': carrying(BASE['box-squat'], { neutral: 1, hand: [0.1, -0.5, 0.12], elbow: [0.2, 0, -1] }),
  'behind-back-shrug': define([pose({ hand: [0.0, -0.48, -0.17], elbow: [0.5, 0, -1] }), pose({ hand: [0.0, -0.48, -0.17], elbow: [0.5, 0, -1], shrug: 0.055 })], 2, { yaw: 2.7 }),
  'sissy-squat': define([pose({ stance: 0.12, held: [0.3, 1.1, 0.25], elbow: [0.6, 0, -1] }), pose({ y: 0.68, shift: 0.02, lean: -0.62, head: 0.3, flare: 0, foot: [0.12, 0.18, -0.02], toe: 0.75, held: [0.3, 1.05, 0.25], elbow: [0.6, 0, -1] })], 3, { yaw: SIDE_VIEW }),
  'press-sit-up': define([from(supineBent, { hand: [0.06, 0.0, 0.52], elbow: [1, -0.6, 0] }), from(supineBent, { lean: -0.15, curl: 0.15, head: 0.3, hand: [0.06, 0.52, 0.04], elbow: [1, 0, 0.2] })], 3.4, { yaw: SIDE_VIEW }),
  'yoke-walk': carrying(BASE.carry, backRack),
  'stone-lift': define([pose({ stance: 0.24, drop: 0.36, shift: -0.26, lean: 1.2, curl: 0.25, hand: [-0.04, -0.35, 0.36], elbow: [1, 0, -0.3] }), pose({ stance: 0.24, drop: 0.36, shift: -0.2, lean: 0.55, curl: 0.2, hand: [-0.04, -0.3, 0.34], elbow: [1, 0, -0.3] }), pose({ stance: 0.2, lean: -0.1, hand: [-0.04, -0.16, 0.34], elbow: [1, -0.4, 0] })], 4, { bulk: 1.6, yaw: 1.0 }),

  // Cable
  'low-rear-fly': define([from(bentOver, { neutral: 1, hand: [-0.16, -0.14, 0.45] }), from(bentOver, { neutral: 1, hand: [0.49, -0.02, 0.05], elbow: [0.2, -1, -0.3] })], 2.8, { arc: true, anchor: [-0.95, 0.15, 0.25], yaw: 0.5 }),
  'lying-cable-extension': vary(BASE.skullcrusher, { anchor: [0.03, 0.35, -1.45] }),
  'lying-high-curl': define([from(onBench, { hand: [-0.02, 0.02, 0.52], elbow: [0.3, -1, 0] }), from(onBench, { hand: [-0.02, 0.14, 0.22], elbow: [0.3, -0.6, 1] })], 2.8, { props: bench(), anchor: [0.03, 2.0, -0.35], yaw: SIDE_VIEW }),
  'lying-cable-curl': define([from(supine, { hand: [0.03, -0.5, 0.06], elbow: [0.4, -0.3, -1] }), from(supine, { hand: [0.02, -0.08, 0.24], elbow: [0.4, -1, -0.35] })], 2.8, { anchor: [0.03, 0.2, 1.3], yaw: SIDE_VIEW }),
  'cable-preacher-curl': vary(BASE['preacher-curl'], { anchor: [0.03, 0.2, 1.1] }),
  'cable-reverse-crunch': vary(BASE['reverse-crunch'], { anchor: [0.05, 0.12, 1.45], tether: 'foot' }),
  'cable-front-raise': vary(BASE['front-raise'], { anchor: [0.03, 0.15, -0.75] }),
  'cable-bench-fly': vary(BASE.fly, { anchor: [1.0, 0.2, -0.45] }),
  'cable-incline-fly': vary(BASE['incline-fly'], { anchor: [1.0, 0.2, -0.45] }),
  'cable-incline-press': vary(BASE['incline-press'], { anchor: [0.95, 0.2, -0.55] }),
  'kneeling-high-row': define([from(kneeling, { lean: 0.12, neutral: 1, hand: [-0.03, 0.27, 0.44], elbow: [0.6, -0.6, 0.4] }), from(kneeling, { lean: -0.05, neutral: 1, hand: [0.04, -0.22, 0.1], elbow: [0.5, -0.8, -1] })], 2.8, { anchor: [0.03, 1.9, 1.0], yaw: SIDE_VIEW }),
  'one-arm-kneeling-high-row': oneArm(define([from(kneeling, { lean: 0.12, neutral: 1, hand: [-0.03, 0.27, 0.44], elbow: [0.6, -0.6, 0.4] }), from(kneeling, { lean: -0.05, neutral: 1, hand: [0.04, -0.22, 0.1], elbow: [0.5, -0.8, -1] })], 2.8, { anchor: [0.1, 1.9, 1.0], yaw: -SIDE_VIEW })),
  'kneeling-extension': armsOn(from(kneeling, { lean: 0.35 }), BASE['cable-overhead-extension'], { anchor: [0.03, 1.5, -0.95] }),
  'seated-cable-crunch': define([from(seated, { hand: [-0.11, 0.1, 0.15], elbow: [0.6, -0.6, 0.8] }), from(seated, { lean: 0.2, curl: 0.9, head: 0, hand: [-0.11, 0.1, 0.15], elbow: [0.6, -0.6, 0.8] })], 2.8, { props: SEAT, anchor: [0.03, 1.9, -0.55], yaw: 1.2 }),
  'standing-cable-crunch': define([pose({ stance: 0.17, lean: 0.12, hand: [-0.11, 0.1, 0.15], elbow: [0.6, -0.6, 0.8] }), pose({ stance: 0.17, lean: 0.25, shift: -0.06, curl: 0.95, head: 0, hand: [-0.11, 0.1, 0.15], elbow: [0.6, -0.6, 0.8] })], 2.8, { anchor: [0.03, 2.05, -0.5], yaw: 1.2 }),
  'cable-lift': define([pose({ stance: 0.24, drop: 0.1, twist: -0.55, lean: 0.2, hand: [-0.17, -0.38, 0.3], elbow: [0.8, 0, -0.4] }), pose({ stance: 0.24, twist: 0.55, hand: [-0.17, 0.28, 0.38], elbow: [0.8, -0.4, 0] })], 2.6, { hold: 'together', anchor: [-0.95, 0.2, 0.15], yaw: 0.2 }),
  'pallof-twist': define([...BASE['pallof-press'].keys, pose({ stance: 0.19, drop: 0.05, twist: 0.7, hand: [-0.17, -0.1, 0.48], elbow: [1, -0.5, 0] })], 4, { hold: 'together', anchor: [-0.95, 1.3, 0.2], yaw: 0.6 }),
  'knee-drive': define([pose({ ...hipHands, footL: [0.1, 0.08, 0], foot: [0.1, 0.14, -0.22], toe: 0.5, toeL: 0 }), pose({ ...hipHands, footL: [0.1, 0.08, 0], foot: [0.1, 0.62, 0.3], toe: 0.1, toeL: 0 })], 2.4, { anchor: [0.1, 0.12, -0.85], tether: 'foot', yaw: -SIDE_VIEW }),

  // Kettlebell and medicine ball
  windmill: define([pose({ stance: 0.27, hand: [0.05, 0.52, 0.02], elbow: [1, 0, 0.2], handL: [0.12, -0.51, 0.04], elbowL: [0.3, 0, -1] }), pose({ stance: 0.27, across: 0.1, shift: -0.08, lean: 0.45, bend: -1.0, twist: 0.35, hand: [0.44, 0.27, 0.02], elbow: [0, 1, 0.2], handL: [0.42, -0.3, 0.05], elbowL: [0.2, 0, -1] })], 4, { hold: 'right', yaw: 0.2 }),
  'turkish-get-up': define([
    from(supine, { held: [0.21, 0.66, -0.5], heldL: [0.55, 0.06, -0.3], foot: [0.17, 0.08, 0.42], footL: [0.22, 0.07, 0.84], toe: 0, toeL: -1.35, elbow: [1, 0, 0.2] }),
    pose({ y: 0.115, lean: -0.2, flare: 0, held: [0.22, 1.12, -0.08], heldL: [0.4, 0.09, -0.32], foot: [0.17, 0.08, 0.42], footL: [0.22, 0.07, 0.84], toe: 0, toeL: -1.35, knee: [0.2, 1, 0], elbow: [1, 0, 0.2] }),
    pose({ ...lungeDown, y: 0.49, footL: [0.13, 0.1, -0.44], toeL: 1.4, held: [0.23, 1.52, 0.0], heldL: [0.5, 0.7, 0.05], elbow: [1, 0, 0.2] }),
    pose({ stance: 0.15, held: [0.23, 1.94, 0.02], heldL: [0.36, 0.95, 0.02], elbow: [1, 0, 0.2] }),
  ], 8, { hold: 'right', yaw: 0.9 }),
  'ball-slam': define([pose({ stance: 0.2, heel: 0.6, hand: [-0.1, 0.48, 0.1], elbow: [1, 0, 0.4] }), pose({ stance: 0.2, drop: 0.28, shift: -0.22, lean: 0.95, curl: 0.2, hand: [-0.1, -0.28, 0.4], elbow: [0.8, 0, -0.6] })], 1.8, { yaw: 1.0 }),
  'chest-pass': define([pose({ stance: 0.17, hand: [-0.09, -0.12, 0.2], elbow: [1, -0.6, -0.3] }), pose({ stance: 0.17, lean: 0.12, hand: [-0.09, -0.02, 0.51], elbow: [1, -0.6, 0] })], 1.8, { yaw: 1.0 }),
  'kneeling-chest-pass': define([from(kneeling, { hand: [-0.09, -0.12, 0.2], elbow: [1, -0.6, -0.3] }), from(kneeling, { lean: 0.35, shift: 0.05, hand: [-0.09, 0.0, 0.51], elbow: [1, -0.6, 0] })], 1.8, { yaw: 1.0 }),
  'overhead-throw': define([pose({ foot: [0.12, 0.08, 0.16], footL: [0.12, 0.08, -0.18], lean: -0.15, hand: [-0.1, 0.3, -0.18], elbow: [0.5, 1, 0.4] }), pose({ foot: [0.12, 0.08, 0.16], footL: [0.12, 0.08, -0.18], lean: 0.3, hand: [-0.1, 0.38, 0.34], elbow: [0.6, 0, 1] })], 1.8, { yaw: SIDE_VIEW }),
  'scoop-throw': define([pose({ ...squatDown, lean: 0.75, hand: [-0.1, -0.45, 0.2], elbow: [0.5, 0, -1] }), pose({ stance: 0.2, heel: 0.9, lean: -0.1, hand: [-0.1, 0.5, 0.1], elbow: [0.6, 0, 1] })], 2, { yaw: 1.0 }),
  'lying-chest-throw': define([from(supineBent, { hand: [-0.09, -0.08, 0.2], elbow: [1, -0.6, -0.3] }), from(supineBent, { hand: [-0.09, 0.0, 0.52], elbow: [1, -0.6, 0] })], 1.8, { yaw: SIDE_VIEW }),
  'lying-overhead-throw': define([from(supineBent, { hand: [-0.1, 0.5, 0.06], elbow: [1, 0, 0.4] }), from(supineBent, { lean: -0.3, curl: 0.4, head: 0.3, hand: [-0.1, 0.12, 0.5], elbow: [1, -0.5, 0.4] })], 2.4, { yaw: SIDE_VIEW }),
  'standing-twist': alternate(pose({ stance: 0.2, drop: 0.05, twist: 0.8, hand: [-0.09, -0.2, 0.4], elbow: [0.8, -0.8, 0] }), 2.2, { yaw: 0.4 }),
  'weighted-crunch': define([from(supineBent, { hand: [-0.09, -0.06, 0.22], elbow: [1, -0.6, 0] }), from(supineBent, { curl: 0.75, hand: [-0.09, -0.06, 0.22], elbow: [1, -0.6, 0] })], 2.4, { yaw: SIDE_VIEW }),

  // Jumps and drills
  'high-knees': alternate(pose({ lean: 0.03, foot: [0.09, 0.52, 0.34], footL: [0.1, 0.1, 0.02], toe: 0.3, toeL: 0.2, hand: [0.04, -0.33, 0.04], handL: [0.04, -0.14, 0.26], elbow: [0.3, -0.5, -1] }), 0.9, { yaw: 1.0 }),
  'tuck-jump': define([loadUp, pose({ drop: -0.26, lean: 0.25, flare: 0, foot: [0.11, 0.82, 0.12], toe: 0.3, hand: [0.05, -0.2, 0.42], elbow: [0.8, -1, 0] })], 1.8, { yaw: 1.0 }),
  'hurdle-hop': define([loadUp, pose({ drop: -0.26, lean: 0.25, flare: 0, foot: [0.11, 0.72, 0.1], toe: 0.3, ...armsUp })], 1.8, { props: [{ at: [0, 0.34, 0.45], size: [0.42, 0.015, 0.015] }, { at: [0.42, 0.17, 0.45], size: [0.015, 0.17, 0.05] }, { at: [-0.42, 0.17, 0.45], size: [0.015, 0.17, 0.05] }], yaw: 0.9 }),
  'star-jump': define([pose({ stance: 0.1, drop: 0.3, shift: -0.15, lean: 0.55, hand: [-0.05, -0.4, 0.25], elbow: [0.6, 0, -1] }), pose({ drop: -0.28, foot: [0.5, 0.36, 0], toe: 0.6, hand: [0.4, 0.33, 0.02], elbow: [0.6, -1, 0] })], 1.8, { yaw: 0.2 }),
  'long-jump': define([loadUp, pose({ drop: -0.2, lean: 0.45, shift: -0.1, flare: 0, foot: [0.13, 0.42, 0.45], toe: -0.4, ...armsUp }), pose({ ...squatDown, foot: [0.18, 0.08, 0.1], hand: [0.05, 0.0, 0.5], elbow: [1, -0.4, 0] })], 2.2, { yaw: SIDE_VIEW }),
  'split-jump': define([pose({ ...lungeDown, y: 0.6, ...hipHands }), pose({ ...airborne, ...hipHands }), mirror(pose({ ...lungeDown, y: 0.6, ...hipHands }))], 1.9, { yaw: SIDE_VIEW }),
  'single-leg-hop': define([pose({ drop: 0.2, shift: -0.08, lean: 0.45, flare: 0, foot: [0.05, 0.08, 0], footL: [0.1, 0.42, -0.34], toe: 0, toeL: 1.4, ...armsBack }), pose({ drop: -0.22, foot: [0.07, 0.26, 0], footL: [0.1, 0.62, 0.1], toe: 0.75, toeL: 0.5, ...armsUp })], 1.5, { yaw: SIDE_VIEW }),
  'lateral-hop': define([pose({ across: 0.32, drop: 0.2, shift: -0.08, lean: 0.4, flare: 0, foot: [0.42, 0.08, 0], footL: [-0.22, 0.08, 0], toe: 0, toeL: 0, hand: [0.1, -0.3, 0.3], elbow: [0.4, 0, -1] }), pose({ drop: -0.16, lean: 0.2, foot: [0.1, 0.42, 0], toe: 0.6, hand: [0.2, -0.2, 0.3], elbow: [0.6, 0, -1] }), pose({ across: -0.32, drop: 0.2, shift: -0.08, lean: 0.4, flare: 0, foot: [-0.22, 0.08, 0], footL: [0.42, 0.08, 0], toe: 0, toeL: 0, hand: [0.1, -0.3, 0.3], elbow: [0.4, 0, -1] })], 1.6, { props: [{ at: [0, 0.1, 0], size: [0.04, 0.1, 0.22] }], yaw: 0.25 }),
  'lateral-box-jump': define([pose({ across: -0.42, drop: 0.28, shift: -0.12, lean: 0.5, flare: 0, foot: [-0.28, 0.08, 0], footL: [0.56, 0.08, 0], toe: 0, toeL: 0, ...armsBack }), pose({ across: -0.05, y: 1.3, lean: 0.25, flare: 0, foot: [0.1, 0.72, 0], footL: [0.2, 0.72, 0], toe: 0.4, ...armsUp }), pose({ across: 0.25, y: 1.2, shift: -0.05, lean: 0.25, flare: 0, foot: [0.38, 0.46, 0], footL: [-0.12, 0.46, 0], hand: [0.1, -0.2, 0.4], elbow: [0.6, -1, -0.3] })], 2.2, { props: [{ at: [0.27, 0.19, 0], size: [0.3, 0.19, 0.26] }], yaw: 0.25 }),
  'depth-jump': define([pose({ y: 1.3, shift: -0.42, foot: [0.13, 0.48, -0.42], ...sides }), pose({ ...squatDown, shift: -0.02, foot: [0.17, 0.08, 0.18], ...armsBack }), pose({ y: 1.18, shift: 0.2, foot: [0.13, 0.32, 0.2], toe: 0.75, ...armsUp })], 2.8, { props: [box(0.4, -0.5, 0.24)], yaw: SIDE_VIEW }),
  'butt-kick': alternate(pose({ lean: 0.08, foot: [0.09, 0.62, -0.4], footL: [0.1, 0.1, 0.02], toe: 1.9, toeL: 0.2, hand: [0.04, -0.27, 0.16], elbow: [0.3, -0.5, -1] }), 0.95, { yaw: SIDE_VIEW }),
  'wall-drill': alternate(pose({ y: 0.86, shift: -0.05, lean: 0.55, flare: 0, foot: [0.1, 0.52, 0.12], footL: [0.1, 0.17, -0.48], toe: 0.2, toeL: 0.9, held: [0.2, 1.42, 0.68], elbow: [0.4, -1, 0] }), 1.1, { props: [{ at: [0, 1, 0.8], size: [0.5, 1, 0.03] }], yaw: SIDE_VIEW }),
  boxing: alternate(pose({ foot: [0.16, 0.08, -0.1], footL: [0.14, 0.08, 0.16], drop: 0.06, lean: 0.12, twist: -0.45, hand: [-0.12, 0.06, 0.5], elbow: [1, -0.4, 0], handL: [-0.02, 0.06, 0.18], elbowL: [0.3, -1, 0.1] }), 1.1, { yaw: 0.8 }),
  'one-arm-push-up': define([plank(0.63, 0.19, -0.8, { foot: [0.28, 0.19, -0.8], held: [0.12, 0.1, 0.46], heldL: [0.03, 0.62, -0.12], elbow: [0.5, -0.6, -1], elbowL: [1, 0.4, 0] }), plank(0.27, 0.19, -0.8, { foot: [0.28, 0.19, -0.8], held: [0.12, 0.1, 0.46], heldL: [0.03, 0.4, -0.12], elbow: [0.5, -0.6, -1], elbowL: [1, 0.4, 0] })], 3, { yaw: SIDE_VIEW }),
  'box-pistol': carrying(define([BASE.pistol.keys[0], from(BASE.pistol.keys[1], { y: 0.54, shift: -0.27 })], 3.6, { yaw: 1.0 }), { hand: [0, 0.02, 0.5], elbow: [1, -0.4, 0] }, { props: [box(0.41, -0.36)] }),
  inchworm: define([pose({ y: 0.86, shift: -0.86, lean: 2.15, curl: 0.35, head: 0, foot: [0.1, 0.1, -0.78], held: [0.2, 0.1, -0.2], elbow: [0.6, 0, -1] }), plank(0.63, 0.15, -0.78, { held: [0.22, 0.1, 0.5] })], 4, { yaw: SIDE_VIEW }),
  'muscle-up': define([hanging, from(hanging, { y: 1.5, lean: -0.25, shift: -0.2, foot: [0.07, 0.72, 0.1], elbow: [0.8, -1, -0.2] }), from(hanging, { y: 1.72, lean: 0.55, shift: -0.14, foot: [0.07, 0.92, -0.1], elbow: [0.4, 0.6, -1] }), from(hanging, { y: 2.06, lean: 0.1, shift: -0.08, foot: [0.07, 1.22, -0.16], elbow: [0.4, 0, -1] })], 4, { props: PULL_UP_BAR, yaw: 0.9 }),
  'one-arm-hang': define([from(hanging, { across: 0.12, held: [0.2, 2.09, 0], heldL: [0.12, 1.12, 0.05], elbowL: [0.4, 0, -1] }), from(hanging, { across: 0.12, y: 1.12, held: [0.2, 2.09, 0], heldL: [0.12, 1.13, 0.05], elbowL: [0.4, 0, -1] })], 4, { props: PULL_UP_BAR, yaw: 0.4 }),
  'chair-knee-raise': define([pose({ y: 1.12, lean: -0.05, flare: 0, foot: [0.08, 0.32, 0.0], toe: 0.6, held: [0.25, 1.4, 0.26], elbow: [0.2, -1, -0.4] }), pose({ y: 1.12, lean: -0.1, curl: 0.15, flare: 0, foot: [0.08, 0.92, 0.34], toe: 0.2, knee: [0.05, 1, 1], held: [0.25, 1.4, 0.26], elbow: [0.2, -1, -0.4] })], 2.6, { props: [{ at: [0, 1.4, -0.17], size: [0.15, 0.3, 0.035] }, { at: [0.26, 1.3, 0.12], size: [0.05, 0.03, 0.2] }, { at: [-0.26, 1.3, 0.12], size: [0.05, 0.03, 0.2] }, { at: [0, 0.6, -0.24], size: [0.05, 0.6, 0.04] }], yaw: 0.9 }),
  'donkey-calf': define([pose({ y: 0.92, shift: -0.12, lean: 1.4, held: [0.2, 0.84, 0.62], elbow: [0.6, 0, -1] }), pose({ y: 0.92, shift: -0.12, lean: 1.4, heel: 1, held: [0.2, 0.84, 0.62], elbow: [0.6, 0, -1] })], 2.2, { props: [box(0.8, 0.7, 0.12)], yaw: SIDE_VIEW }),
  'seated-leg-tuck': define([from(seated, { lean: -0.75, head: 0.4, foot: [0.07, 0.42, 0.84], toe: -1.1, hand: [0.03, -0.4, -0.2], elbow: [0.4, 0, -1] }), from(seated, { lean: -0.4, curl: 0.25, head: 0.4, foot: [0.07, 0.66, 0.34], toe: -0.3, hand: [0.03, -0.42, -0.2], elbow: [0.4, 0, -1] })], 2.6, { props: bench(-0.25, 0.45), yaw: SIDE_VIEW }),
  'bench-leg-raise': define([from(onBench, { foot: [0.06, 0.5, 0.86], toe: -1.35, knee: [0, 1, 0], hand: [0.05, -0.45, -0.02] }), from(onBench, { foot: [0.06, 1.38, 0.06], toe: -2.4, knee: [0, 0.4, -1], hand: [0.05, -0.45, -0.02] })], 3, { arc: true, props: bench(), yaw: SIDE_VIEW }),
  'decline-crunch': define([from(onDecline, { hand: [-0.08, 0.12, 0.02], elbow: [1, 0.3, 0] }), from(onDecline, { lean: -1.6, curl: 0.8, hand: [-0.08, 0.12, 0.02], elbow: [1, 0.3, 0] })], 2.6, { props: DECLINE_PROPS, yaw: SIDE_VIEW }),
  'decline-reverse-crunch': define([from(onDecline, { y: 0.4, lean: -1.2, foot: [0.07, 0.42, 0.75], toe: -1, hand: [-0.08, 0.3, 0.1], elbow: [1, 0, 0.6] }), from(onDecline, { y: 0.46, lean: -1.7, curl: 0.45, foot: [0.07, 1.0, 0.12], toe: -1, knee: [0.1, 0.6, -1], hand: [-0.08, 0.3, 0.1], elbow: [1, 0, 0.6] })], 2.8, { props: [{ at: [0, 0.4, -0.38], size: [0.14, 0.04, 0.66], pitch: 0.36 }, { at: [0, 0.27, -0.85], size: [0.1, 0.27, 0.03] }, { at: [0, 0.09, 0.05], size: [0.1, 0.09, 0.03] }], yaw: SIDE_VIEW }),
  cocoon: define([from(supine, { hand: [0.02, 0.52, 0.03], elbow: [1, 0, 0.2] }), from(supine, { y: 0.14, lean: -1.0, curl: 0.5, head: 0.2, foot: [0.07, 0.42, 0.42], toe: -0.6, hand: [0.05, 0.0, 0.5], elbow: [1, -0.4, 0] })], 2.8, { yaw: SIDE_VIEW }),
  'lying-toe-touch': define([from(supine, { foot: [0.06, 0.96, 0.1], toe: -2.2, knee: [0, 0.4, -1], hand: [-0.05, 0.0, 0.52], elbow: [1, 0, 0] }), from(supine, { foot: [0.06, 0.96, 0.1], toe: -2.2, knee: [0, 0.4, -1], curl: 0.75, hand: [-0.05, 0.1, 0.51], elbow: [1, 0, 0] })], 2.2, { yaw: SIDE_VIEW }),
  'arm-swings': define([pose({ hand: [-0.12, 0.0, 0.5], elbow: [1, -0.4, 0] }), pose({ hand: [0.49, 0.02, -0.12], elbow: [0.2, -1, -0.4] })], 1.8, { yaw: 0.6 }),
  'overhead-swings': define([pose({ hand: [0.06, -0.48, -0.12], elbow: [0.3, 0, -1] }), pose({ hand: [0.05, 0.02, 0.52], elbow: [1, -0.4, 0] }), pose({ hand: [0.05, 0.52, 0.0], elbow: [1, 0, 0.2] })], 2.2, { yaw: 0.9 }),

  // Suspension trainer and sled
  'suspended-row': define([pose({ y: 0.59, shift: 0.16, lean: -0.95, head: 0.2, flare: 0, foot: [0.1, 0.1, 0.85], toe: -0.7, knee: [0, 1, 0], held: [0.17, 1.3, 0.05], elbow: [0.6, -0.3, -0.4] }), pose({ y: 0.79, shift: 0.38, lean: -0.6, head: 0.2, flare: 0, foot: [0.1, 0.1, 0.85], toe: -0.45, knee: [0, 1, 0], held: [0.2, 1.2, 0.22], elbow: [0.4, -0.3, -1] })], 2.8, { anchor: [0.08, 2.3, 0.0], post: false, yaw: SIDE_VIEW }),
  'suspended-push-up': vary(BASE['incline-push-up'], { props: undefined, anchor: [0.14, 2.2, 0.45], post: false }),
  'suspended-fallout': define([plank(1.02, 0.19, -0.8, { held: [0.2, 0.6, 0.42] }), plank(0.72, 0.19, -0.8, { held: [0.2, 0.72, 0.95], elbow: [1, 0, 0.2] })], 3.4, { anchor: [0.14, 2.3, 0.55], post: false, yaw: SIDE_VIEW }),
  'ring-dip': vary(BASE.dip, { props: undefined, anchor: [0.25, 2.3, 0.04], post: false }),
  'sled-push': define([pose({ y: 0.76, shift: -0.12, lean: 0.95, stride: -0.75, held: [0.2, 0.88, 0.68], elbow: [0.4, -0.4, -1] }), pose({ y: 0.76, shift: -0.12, lean: 0.95, stride: 0.75, held: [0.2, 0.88, 0.68], elbow: [0.4, -0.4, -1] })], 1.3, { props: SLED, yaw: SIDE_VIEW }),
  'sled-drag': define([pose({ drop: 0.16, shift: -0.12, lean: -0.22, stride: -0.35, hand: [-0.03, -0.2, 0.47], elbow: [0.6, 0, -1] }), pose({ drop: 0.16, shift: -0.12, lean: -0.22, stride: 0.35, hand: [-0.03, -0.2, 0.47], elbow: [0.6, 0, -1] })], 1.4, { props: [{ at: [0, 0.08, 1.35], size: [0.28, 0.06, 0.3] }, { at: [0, 0.3, 1.4], size: [0.03, 0.18, 0.03] }], anchor: [0.08, 0.14, 1.05], post: false, yaw: SIDE_VIEW }),
  'sled-row': vary(BASE['standing-row'], { props: [{ at: [0, 0.08, 1.35], size: [0.28, 0.06, 0.3] }], anchor: [0.08, 0.14, 1.05], post: false }),
  'sled-reverse-fly': define([pose({ stance: 0.16, drop: 0.08, neutral: 1, hand: [-0.08, -0.08, 0.5], elbow: [1, -0.4, 0] }), pose({ stance: 0.16, drop: 0.08, neutral: 1, hand: [0.5, -0.02, 0.06], elbow: [0.2, -1, -0.4] })], 2.8, { arc: true, props: [{ at: [0, 0.08, 1.35], size: [0.28, 0.06, 0.3] }], anchor: [0.08, 0.14, 1.05], post: false, yaw: 0.9 }),

  // Exercise ball
  'ball-leg-curl': define([from(supineBent, { y: 0.4, lean: -1.98, shift: 0.02, head: -0.2, foot: [0.1, 0.66, 0.78], toe: -1.2 }), from(supineBent, { y: 0.44, lean: -2.05, shift: 0.02, head: -0.2, foot: [0.1, 0.66, 0.44], toe: -0.5 })], 3, { props: [exerciseBall(0.66)], yaw: SIDE_VIEW }),
  'ball-bridge': define([from(supine, { foot: [0.1, 0.66, 0.6], toe: -1.2, knee: [0.1, 1, 0] }), from(supine, { y: 0.42, lean: -2.0, head: -0.2, foot: [0.1, 0.66, 0.74], toe: -1.2, knee: [0.1, 1, 0] })], 3, { props: [exerciseBall(0.66)], yaw: SIDE_VIEW }),
  'ball-crunch-legs-up': define([from(supine, { foot: [0.12, 0.62, 0.52], toe: -0.9, knee: [0.1, 1, 0], hand: [-0.08, 0.12, 0.02], elbow: [1, 0.3, 0] }), from(supine, { foot: [0.12, 0.62, 0.52], toe: -0.9, knee: [0.1, 1, 0], curl: 0.75, hand: [-0.08, 0.12, 0.02], elbow: [1, 0.3, 0] })], 2.4, { props: [exerciseBall(0.56, 0.27)], yaw: SIDE_VIEW }),
  'ball-crunch': define([pose({ y: 0.58, lean: -1.35, head: 0.1, flare: 0, foot: [0.18, 0.08, 0.5], knee: [0.2, 1, 0.3], hand: [-0.08, 0.12, 0.02], elbow: [1, 0.3, 0] }), pose({ y: 0.58, lean: -1.2, curl: 0.7, head: 0.1, flare: 0, foot: [0.18, 0.08, 0.5], knee: [0.2, 1, 0.3], hand: [-0.08, 0.12, 0.02], elbow: [1, 0.3, 0] })], 2.6, { props: [exerciseBall(-0.14, 0.25)], yaw: SIDE_VIEW }),
  'ball-pull-in': define([plank(0.64, 0.64, -0.86, { held: [0.22, 0.1, 0.48] }), pose({ y: 0.8, shift: -0.1, lean: 1.75, head: 0.1, flare: 0, foot: [0.09, 0.64, -0.42], toe: 1.2, knee: [0, -0.4, 1], held: [0.22, 0.1, 0.48], elbow: [0.8, -0.7, -0.6] })], 2.8, { props: [exerciseBall(-0.68, 0.27)], yaw: SIDE_VIEW }),
  'ball-push-up': vary(BASE['decline-push-up'], { props: [exerciseBall(-0.78, 0.25)] }),
  'ball-back-extension': define([pose({ y: 0.6, shift: -0.05, lean: 2.1, head: 0, flare: 0, foot: [0.18, 0.17, -0.75], toe: 1, knee: [0, -1, 0.2], hand: [-0.08, 0.1, 0.04], elbow: [1, 0.2, 0] }), pose({ y: 0.6, shift: -0.05, lean: 1.15, head: 0.1, flare: 0, foot: [0.18, 0.17, -0.75], toe: 1, knee: [0, -1, 0.2], hand: [-0.08, 0.1, 0.04], elbow: [1, 0.2, 0] })], 3, { props: [exerciseBall(0.1, 0.24)], yaw: SIDE_VIEW }),

  // Foam roller
  'roll-calves': define([from(longSit, { y: 0.2, shift: -0.08, lean: -0.35, foot: [0.09, 0.21, 0.74], held: [0.26, 0.07, -0.42], elbow: [0.4, 0, -1] }), from(longSit, { y: 0.2, shift: 0.1, lean: -0.55, foot: [0.09, 0.21, 0.92], held: [0.26, 0.07, -0.42], elbow: [0.4, 0, -1] })], 3, { props: roller(0.62), yaw: SIDE_VIEW }),
  'roll-hamstrings': define([from(longSit, { y: 0.23, shift: -0.1, lean: -0.35, foot: [0.09, 0.2, 0.72], held: [0.26, 0.07, -0.46], elbow: [0.4, 0, -1] }), from(longSit, { y: 0.23, shift: 0.1, lean: -0.55, foot: [0.09, 0.2, 0.92], held: [0.26, 0.07, -0.46], elbow: [0.4, 0, -1] })], 3, { props: roller(0.22), yaw: SIDE_VIEW }),
  'roll-glutes': define([pose({ y: 0.25, shift: -0.05, lean: -0.55, flare: 0, foot: [0.15, 0.08, 0.42], knee: [0.2, 1, 0], held: [0.26, 0.07, -0.5], elbow: [0.4, 0, -1] }), pose({ y: 0.25, shift: 0.06, lean: -0.65, flare: 0, foot: [0.15, 0.08, 0.42], knee: [0.2, 1, 0], held: [0.26, 0.07, -0.5], elbow: [0.4, 0, -1] })], 3, { props: roller(0.0), yaw: SIDE_VIEW }),
  'roll-upper-back': define([from(supineBent, { y: 0.24, shift: -0.05, lean: -1.5, ...crossedArms }), from(supineBent, { y: 0.26, shift: 0.08, lean: -1.55, ...crossedArms })], 3, { props: roller(-0.4), yaw: SIDE_VIEW }),
  'roll-lower-back': define([from(supineBent, { y: 0.24, shift: -0.04, lean: -1.35, ...crossedArms }), from(supineBent, { y: 0.24, shift: 0.07, lean: -1.35, ...crossedArms })], 3, { props: roller(-0.16), yaw: SIDE_VIEW }),
  'roll-quads': define([pose({ y: 0.24, shift: -0.08, lean: 1.36, head: 0.16, flare: 0, foot: [0.09, 0.2, -0.92], toe: 1.4, knee: [0, -1, 0], held: [0.17, 0.05, 0.62], elbow: [0.1, -1, -0.8] }), pose({ y: 0.24, shift: 0.08, lean: 1.36, head: 0.16, flare: 0, foot: [0.09, 0.2, -0.76], toe: 1.4, knee: [0, -1, 0], held: [0.17, 0.05, 0.62], elbow: [0.1, -1, -0.8] })], 3, { props: roller(-0.25), yaw: SIDE_VIEW }),

  // Stretches
  'knees-to-chest': define([from(supine, { foot: [0.1, 0.4, 0.42], toe: -0.4, hand: [0.0, -0.3, 0.38], elbow: [1, -0.3, 0] }), from(supine, { y: 0.13, lean: -1.75, foot: [0.1, 0.5, 0.12], toe: -0.4, knee: [0.1, 1, -0.6], hand: [0.0, -0.22, 0.36], elbow: [1, -0.3, 0] })], 5, { yaw: SIDE_VIEW }),
  'knee-to-chest': define([from(supine, { foot: [0.1, 0.4, 0.42], footL: [0.1, 0.07, 0.86], toe: -0.4, toeL: -1.35, hand: [-0.04, -0.3, 0.38], elbow: [1, -0.3, 0] }), from(supine, { foot: [0.08, 0.5, 0.12], footL: [0.1, 0.07, 0.86], toe: -0.4, toeL: -1.35, knee: [0.1, 1, -0.6], kneeL: [0.1, 1, 0], hand: [-0.04, -0.22, 0.36], elbow: [1, -0.3, 0] })], 5, { yaw: -SIDE_VIEW }),
  'lying-hamstring-stretch': define([legUp, from(legUp, { foot: [0.08, 0.95, 0.06], toe: -2.2, knee: [0, 0.3, -1], hand: [0.0, -0.2, 0.44] })], 5, { yaw: -SIDE_VIEW }),
  'figure-four-stretch': define([from(supine, { foot: [-0.16, 0.5, 0.4], footL: [0.12, 0.3, 0.42], toe: -0.4, toeL: -0.4, knee: [1, 0.8, 0], kneeL: [0.1, 1, 0], hand: [0.0, -0.36, 0.3], elbow: [1, -0.3, 0] }), from(supine, { foot: [-0.16, 0.56, 0.26], footL: [0.12, 0.42, 0.24], toe: -0.4, toeL: -0.4, knee: [1, 0.8, -0.2], kneeL: [0.1, 1, -0.3], hand: [0.0, -0.28, 0.34], elbow: [1, -0.3, 0] })], 5, { yaw: 0.9 }),
  'seated-spinal-twist': alternate(from(longSit, { twist: 0.75, hand: [-0.05, -0.32, 0.36], handL: [0.12, -0.46, 0.05], elbowL: [0.3, 0, -1] }), 6, { yaw: 0.7 }),
  'straddle-stretch': define([from(longSit, { foot: [0.66, 0.08, 0.5], knee: [0.3, 1, 0], hand: [0.0, -0.3, 0.4] }), from(longSit, { foot: [0.66, 0.08, 0.5], knee: [0.3, 1, 0], lean: 0.6, curl: 0.5, head: 0.1, hand: [0.0, 0.12, 0.5] })], 5, { yaw: 0.6 }),
  'kneeling-back-bend': define([from(kneeling, hipHands), from(kneeling, { y: 0.49, shift: 0.05, lean: -0.3, curl: -0.4, head: 0, hand: [0.0, -0.43, 0.02], elbow: [0.8, 0, -1] })], 5, { yaw: SIDE_VIEW }),
  'front-leg-swing': define([pose({ footL: [0.1, 0.08, 0], foot: [0.1, 0.24, -0.45], toe: 0.6, toeL: 0, hand: [0.3, -0.35, 0.1], elbow: [0.4, 0, -1] }), pose({ footL: [0.1, 0.08, 0], foot: [0.1, 0.72, 0.8], toe: -0.9, toeL: 0, knee: [0, 1, 0.5], hand: [0.3, -0.35, 0.1], elbow: [0.4, 0, -1] })], 1.8, { yaw: -SIDE_VIEW }),
  'hip-circle': define([pose({ ...hipHands, footL: [0.1, 0.08, 0], foot: [0.1, 0.58, 0.26], toe: 0.3, toeL: 0, knee: [0.1, 0, 1] }), pose({ ...hipHands, footL: [0.1, 0.08, 0], foot: [0.42, 0.58, 0.06], toe: 0.3, toeL: 0, knee: [1, 0, 0.3] }), pose({ ...hipHands, footL: [0.1, 0.08, 0], foot: [0.2, 0.3, -0.3], toe: 0.9, toeL: 0, knee: [0.6, 0, 0.6] })], 3, { yaw: 0.6 }),
  'overhead-reach': define([pose({ hand: [0.05, 0.4, 0.12], elbow: [1, 0, 0.2] }), pose({ heel: 0.4, curl: -0.08, hand: [-0.12, 0.52, 0.0], elbow: [1, 0, 0.2], shrug: 0.04 })], 5, { yaw: 0.5 }),
  'wall-lat-stretch': define([pose({ stance: 0.15, shift: -0.15, lean: 0.75, held: [0.2, 1.22, 0.74], elbow: [1, 0, 0] }), pose({ stance: 0.15, shift: -0.26, lean: 1.3, held: [0.2, 1.12, 0.74], elbow: [1, 0, 0] })], 5, { props: [{ at: [0, 1, 0.86], size: [0.5, 1, 0.03] }], yaw: SIDE_VIEW }),
  'upper-back-stretch': define([pose({ hand: [-0.14, -0.02, 0.48], elbow: [1, -0.2, 0] }), pose({ curl: 0.45, head: 0, hand: [-0.16, 0.0, 0.51], elbow: [1, 0, 0] })], 5, { yaw: 1.0 }),
  'low-lunge': define([lowLunge, from(lowLunge, { y: 0.32, shift: -0.02, lean: 1.1 })], 5, { yaw: SIDE_VIEW }),
  groiner: alternate(lowLunge, 2.4, { yaw: SIDE_VIEW }),
  'lunge-twist': define([pose({ stance: 0.11, hand: [-0.1, -0.05, 0.4], elbow: [1, -0.4, 0] }), pose({ ...lungeDown, hand: [-0.1, -0.05, 0.4], elbow: [1, -0.4, 0] }), pose({ ...lungeDown, twist: -0.8, hand: [-0.1, -0.05, 0.4], elbow: [1, -0.4, 0] })], 4, { yaw: 1.0 }),
  'raised-hamstring-stretch': define([pose({ foot: [0.1, 0.5, 0.66], footL: [0.1, 0.08, 0], toe: -1.2, toeL: 0, knee: [0, 1, 0], hand: [-0.02, -0.36, 0.3], elbow: [0.6, 0, -1] }), pose({ shift: -0.04, lean: 0.8, curl: 0.2, foot: [0.1, 0.5, 0.66], footL: [0.1, 0.08, 0], toe: -1.2, toeL: 0, knee: [0, 1, 0], hand: [-0.02, -0.15, 0.48], elbow: [0.6, 0, -1] })], 5, { props: [box(0.4, 0.72, 0.17)], yaw: SIDE_VIEW }),
  'ankle-circles': define([pose({ ...hipHands, footL: [0.1, 0.08, 0], foot: [0.12, 0.26, 0.28], toe: 0.7, toeL: 0 }), pose({ ...hipHands, footL: [0.1, 0.08, 0], foot: [0.12, 0.26, 0.28], toe: -0.5, toeL: 0 })], 2, { yaw: 0.9 }),
  'knee-circles': define([pose({ stance: 0.07, drop: 0.08, across: 0.05, shift: -0.05, lean: 0.55, hand: [-0.02, -0.38, 0.32], elbow: [0.6, 0, -1] }), pose({ stance: 0.07, drop: 0.14, across: -0.05, shift: -0.1, lean: 0.62, hand: [-0.02, -0.38, 0.32], elbow: [0.6, 0, -1] })], 2.4, { yaw: 0.5 }),
  'wrist-circles': define([pose({ hand: [0.06, -0.24, 0.24], elbow: [0.2, -1, -0.4], wrist: -0.6 }), pose({ hand: [0.06, -0.24, 0.24], elbow: [0.2, -1, -0.4], wrist: 0.8 })], 1.8, { yaw: 0.6 }),
  'elbow-circles': define([pose({ hand: [-0.02, 0.05, 0.08], elbow: [0.6, -1, 0.5] }), pose({ hand: [-0.02, 0.05, 0.08], elbow: [0.8, 0.5, 0.4] }), pose({ hand: [-0.02, 0.05, 0.08], elbow: [1, -0.2, -0.6] })], 2.4, { yaw: 0.4 }),
};

const LIST = { ...BASE, ...MORE };

export type MoveId = keyof typeof LIST;

export const MOVES: Record<MoveId, Move> = LIST;

export const isMove = (id: string): id is MoveId => id in MOVES;

/** Blends every number of two poses. */
export function blendPose(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const result = {} as Record<keyof Pose, number | number[]>;
  for (const key of Object.keys(a) as Array<keyof Pose>) {
    const x = a[key];
    const y = b[key];
    result[key] =
      typeof x === 'number'
        ? x + ((y as number) - x) * t
        : (x as number[]).map((value, i) => value + ((y as number[])[i] - value) * t);
  }
  return result as unknown as Pose;
}

/** Pose of a move at a phase between 0 (start) and 1 (end of the working half). */
export function poseAt(move: MoveId, phase: number): Pose {
  const { keys, arc } = MOVES[move];
  const at = Math.min(1, Math.max(0, phase)) * (keys.length - 1);
  const index = Math.min(keys.length - 2, Math.floor(at));
  const [a, b] = [keys[index], keys[index + 1]];
  const pose = blendPose(a, b, at - index);
  return arc ? swing(pose, a, b, at - index) : pose;
}

/** Keeps each limb as long as its two positions make it, instead of cutting the corner. */
function swing(pose: Pose, a: Pose, b: Pose, t: number): Pose {
  const round = (key: 'hand' | 'handL' | 'foot' | 'footL', centre: (p: Pose) => V3): V3 => {
    const reach = (p: Pose): V3 => p[key].map((value, i) => value - centre(p)[i]) as V3;
    const length = Math.hypot(...reach(a)) * (1 - t) + Math.hypot(...reach(b)) * t;
    const now = reach(pose);
    const size = length / (Math.hypot(...now) || 1);
    return now.map((value, i) => centre(pose)[i] + value * size) as V3;
  };
  const shoulder = (): V3 => [0, 0, 0];
  const hip = (p: Pose): V3 => [HIP_HALF, HIP_HEIGHT - p.drop, p.shift];
  return {
    ...pose,
    hand: round('hand', shoulder),
    handL: round('handL', shoulder),
    foot: a.foot === b.foot ? pose.foot : round('foot', hip),
    footL: a.footL === b.footL ? pose.footL : round('footL', hip),
  };
}

/** Phase of a looping rep after `seconds`, easing at the top and bottom. */
export function loopPhase(move: MoveId, seconds: number): number {
  return 0.5 - 0.5 * Math.cos((seconds / MOVES[move].seconds) * Math.PI * 2);
}
