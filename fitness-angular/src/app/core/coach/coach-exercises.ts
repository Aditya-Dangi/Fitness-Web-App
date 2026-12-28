import { Load, MoveId } from '../body/moves';

/** A body landmark as MediaPipe reports it (world space, metres, y down). */
export interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

/** Landmarks of whichever side of the body faces the camera. */
export interface Side {
  shoulder: Landmark;
  elbow: Landmark;
  wrist: Landmark;
  hip: Landmark;
  knee: Landmark;
  ankle: Landmark;
}

export type CoachGroup = 'Legs' | 'Upper body' | 'Core' | 'Cardio';

export type CoachExerciseId =
  | 'squat'
  | 'lunge'
  | 'romanian-deadlift'
  | 'glute-bridge'
  | 'wall-sit'
  | 'push-up'
  | 'pull-up'
  | 'pulldown'
  | 'row'
  | 'bench-dip'
  | 'press'
  | 'lateral-raise'
  | 'front-raise'
  | 'curl'
  | 'sit-up'
  | 'leg-raise'
  | 'plank'
  | 'mountain-climber'
  | 'jumping-jack'
  | 'high-knees';

export interface CoachExercise {
  id: CoachExerciseId;
  name: string;
  group: CoachGroup;
  /** The figure's movements this one can check; the first is the demonstration. */
  moves: [MoveId, ...MoveId[]];
  load: Load;
  regions: string[];
  setup: string;
  /** Joints that must be in view, as landmark indices for the left side. Their angle drives the rep. */
  joint: [number, number, number];
  /** Another angle to follow, where the camera reads the joint itself poorly. */
  measure?: (body: Side) => number;
  /** Angle at the start of a rep and at full range, in degrees. */
  start: number;
  full: number;
  /** Shown when a rep stops short, or when a hold is not in position. */
  short: string;
  /** Held for time instead of repeated. */
  hold?: boolean;
  /** Each leg works in turn and is counted on its own. */
  alternating?: boolean;
  /** Meant to be quick, so speed is not corrected. */
  fast?: boolean;
  /** What to fix before reps can be counted at all, if anything. */
  blocker?: (body: Side) => string | null;
  fault?: (body: Side, landmarks: Landmark[]) => string | null;
}

export function angle(a: Landmark, b: Landmark, c: Landmark): number {
  const u = [a.x - b.x, a.y - b.y, a.z - b.z];
  const v = [c.x - b.x, c.y - b.y, c.z - b.z];
  const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const size = Math.hypot(...u) * Math.hypot(...v) || 1;
  return (Math.acos(Math.min(1, Math.max(-1, dot / size))) * 180) / Math.PI;
}

const distance = (a: Landmark, b: Landmark): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Degrees between the torso and vertical. */
function torsoLean({ shoulder, hip }: Side): number {
  const across = Math.hypot(shoulder.x - hip.x, shoulder.z - hip.z);
  return (Math.atan2(across, hip.y - shoulder.y) * 180) / Math.PI;
}

const elbowAngle = (body: Side): number => angle(body.shoulder, body.elbow, body.wrist);
const kneeAngle = (body: Side): number => angle(body.hip, body.knee, body.ankle);
/** 0 with the arm by the side, 180 with it overhead. */
const armAngle = (body: Side): number => angle(body.hip, body.shoulder, body.elbow);

/** How far the upper arm is raised from hanging straight down, whatever the torso does. */
function upperArmRaise({ shoulder, elbow }: Side): number {
  const across = Math.hypot(elbow.x - shoulder.x, elbow.z - shoulder.z);
  return (Math.atan2(across, elbow.y - shoulder.y) * 180) / Math.PI;
}

/** Says which way the hips have left the line from shoulders to ankles. */
function hipLine(body: Side): string | null {
  if (angle(body.shoulder, body.hip, body.ankle) >= 152) return null;
  const line = (body.shoulder.y + body.ankle.y) / 2;
  return body.hip.y > line ? 'Lift your hips into line.' : 'Lower your hips into line.';
}

const PLANK = 'Get into a plank to start.';

/** On the hands or forearms, so the shoulders are well above the elbows. */
const inPlank = (body: Side): boolean => torsoLean(body) >= 45 && body.elbow.y - body.shoulder.y > 0.1;

const ELBOW: [number, number, number] = [11, 13, 15];
const KNEE: [number, number, number] = [23, 25, 27];
const HIP: [number, number, number] = [11, 23, 25];
const ARM: [number, number, number] = [23, 11, 13];

export const COACH_GROUPS: CoachGroup[] = ['Legs', 'Upper body', 'Core', 'Cardio'];

export const COACH_EXERCISES: CoachExercise[] = [
  {
    id: 'squat',
    name: 'Squat',
    group: 'Legs',
    moves: ['air-squat', 'squat', 'front-squat', 'goblet-squat', 'dumbbell-squat'],
    load: 'none',
    regions: ['quads', 'glutes'],
    setup: 'Stand side-on, with your whole body in view.',
    joint: KNEE,
    start: 165,
    full: 98,
    short: 'Go lower, until your thighs are level.',
    fault: body => (torsoLean(body) > 52 ? 'Lift your chest.' : null),
  },
  {
    id: 'lunge',
    name: 'Lunge',
    group: 'Legs',
    moves: ['lunge', 'barbell-lunge'],
    load: 'none',
    regions: ['quads', 'glutes'],
    setup: 'Stand side-on, with your whole body in view.',
    joint: KNEE,
    start: 158,
    full: 102,
    short: 'Go lower, until your front thigh is level.',
    fault: body => (torsoLean(body) > 35 ? 'Keep your chest up.' : null),
  },
  {
    id: 'romanian-deadlift',
    name: 'Romanian deadlift',
    group: 'Legs',
    moves: ['hinge', 'good-morning'],
    load: 'dumbbell',
    regions: ['hamstrings', 'glutes'],
    setup: 'Stand side-on, with your whole body in view.',
    joint: HIP,
    start: 158,
    full: 105,
    short: 'Push your hips further back.',
    fault: body => (kneeAngle(body) < 112 ? 'Bend at your hips, not your knees.' : null),
  },
  {
    id: 'glute-bridge',
    name: 'Glute bridge',
    group: 'Legs',
    moves: ['bridge'],
    load: 'none',
    regions: ['glutes', 'hamstrings'],
    setup: 'Lie side-on to the camera, with your knees bent.',
    joint: HIP,
    start: 138,
    full: 155,
    short: 'Lift your hips higher.',
    blocker: body => (torsoLean(body) < 45 ? 'Lie on your back to start.' : null),
    fault: body => (kneeAngle(body) > 118 ? 'Move your feet closer to your hips.' : null),
  },
  {
    id: 'wall-sit',
    name: 'Wall sit',
    group: 'Legs',
    moves: ['wall-sit'],
    load: 'none',
    regions: ['quads', 'glutes'],
    setup: 'Sit against a wall, side-on, with your whole body in view.',
    joint: KNEE,
    start: 160,
    full: 100,
    hold: true,
    short: 'Slide down until your thighs are level.',
    fault: body => (torsoLean(body) > 24 ? 'Keep your back flat on the wall.' : null),
  },
  {
    id: 'push-up',
    name: 'Push-up',
    group: 'Upper body',
    moves: ['push-up', 'wide-push-up', 'close-push-up'],
    load: 'none',
    regions: ['pectorals', 'triceps'],
    setup: 'Put the camera low and to your side.',
    joint: ELBOW,
    start: 155,
    full: 95,
    short: 'Bring your chest closer to the floor.',
    blocker: body => (torsoLean(body) < 45 ? PLANK : null),
    fault: hipLine,
  },
  {
    id: 'pull-up',
    name: 'Pull-up',
    group: 'Upper body',
    moves: ['pull-up', 'chin-up'],
    load: 'none',
    regions: ['lats', 'biceps'],
    setup: 'Face the camera, with the bar and your hips in view.',
    joint: ELBOW,
    start: 132,
    full: 76,
    short: 'Pull until your chin passes the bar.',
    blocker: body => (body.wrist.y > body.shoulder.y ? 'Hang from the bar to start.' : null),
    fault: body => (torsoLean(body) > 32 ? 'Keep your body still, without swinging.' : null),
  },
  {
    id: 'pulldown',
    name: 'Lat pulldown',
    group: 'Upper body',
    moves: ['pull'],
    load: 'cable',
    regions: ['lats', 'biceps'],
    setup: 'Face the camera, with your hands and hips in view.',
    joint: ELBOW,
    measure: upperArmRaise,
    start: 115,
    full: 90,
    short: 'Pull the bar down to your upper chest.',
    blocker: body => (body.wrist.y > body.shoulder.y + 0.12 ? 'Reach up for the bar to start.' : null),
    fault: body => (torsoLean(body) > 35 ? 'Stop leaning back; pull with your elbows.' : null),
  },
  {
    id: 'row',
    name: 'Bent-over row',
    group: 'Upper body',
    moves: ['row'],
    load: 'dumbbell',
    regions: ['upper back', 'lats'],
    setup: 'Stand side-on and hinge forward, with your whole body in view.',
    joint: ELBOW,
    measure: upperArmRaise,
    start: 40,
    full: 72,
    short: 'Pull your elbows further back.',
    blocker: body => (torsoLean(body) < 28 ? 'Hinge forward at your hips.' : null),
    fault: body => (torsoLean(body) < 38 ? 'Stay bent over as you pull.' : null),
  },
  {
    id: 'bench-dip',
    name: 'Bench dip',
    group: 'Upper body',
    moves: ['bench-dip'],
    load: 'none',
    regions: ['triceps', 'delts'],
    setup: 'Sit side-on, with your hands on the edge of a bench.',
    joint: ELBOW,
    start: 155,
    full: 112,
    short: 'Bend your elbows to a right angle.',
    // Standing with straight legs is not a dip, whatever the arms do.
    blocker: body =>
      angle(body.shoulder, body.hip, body.knee) > 155 ? 'Sit on the edge, with your legs out in front.' : null,
    fault: body => (torsoLean(body) > 32 ? 'Keep your back close to the bench.' : null),
  },
  {
    id: 'press',
    name: 'Shoulder press',
    group: 'Upper body',
    moves: ['press', 'seated-press', 'arnold-press'],
    load: 'dumbbell',
    regions: ['delts', 'triceps'],
    setup: 'Face the camera, with room above your head.',
    joint: ELBOW,
    start: 85,
    full: 142,
    short: 'Press until your arms are straight.',
    // Straight arms hanging down look like a finished press, so rule them out.
    blocker: body =>
      body.wrist.y > body.shoulder.y + 0.06 ? 'Bring your hands up to your shoulders.' : null,
    fault: body => (torsoLean(body) > 20 ? 'Stand tall, without leaning back.' : null),
  },
  {
    id: 'lateral-raise',
    name: 'Lateral raise',
    group: 'Upper body',
    moves: ['lateral-raise', 'seated-lateral-raise'],
    load: 'dumbbell',
    regions: ['delts'],
    setup: 'Face the camera, with your hips and arms in view.',
    joint: ARM,
    start: 30,
    full: 78,
    short: 'Lift until your arms are level with your shoulders.',
    fault: body =>
      armAngle(body) > 115
        ? 'Stop at shoulder height.'
        : armAngle(body) > 60 && elbowAngle(body) < 90
          ? 'Straighten your arms a little.'
          : null,
  },
  {
    id: 'front-raise',
    name: 'Front raise',
    group: 'Upper body',
    moves: ['front-raise'],
    load: 'dumbbell',
    regions: ['delts'],
    setup: 'Stand side-on, with your hips and arms in view.',
    joint: ARM,
    start: 30,
    full: 74,
    short: 'Lift until your arms are level with your shoulders.',
    fault: body =>
      armAngle(body) > 115 ? 'Stop at shoulder height.' : torsoLean(body) > 20 ? 'Stand tall, without leaning back.' : null,
  },
  {
    id: 'curl',
    name: 'Biceps curl',
    group: 'Upper body',
    moves: ['curl', 'hammer-curl'],
    load: 'dumbbell',
    regions: ['biceps', 'forearms'],
    setup: 'Stand side-on or facing the camera, waist up in view.',
    joint: ELBOW,
    start: 150,
    full: 80,
    short: 'Curl all the way up.',
    fault: body => (armAngle(body) > 38 ? 'Keep your elbow by your side.' : null),
  },
  {
    id: 'sit-up',
    name: 'Sit-up',
    group: 'Core',
    moves: ['sit-up'],
    load: 'none',
    regions: ['abs'],
    setup: 'Lie side-on to the camera, with your knees bent.',
    joint: HIP,
    start: 112,
    full: 65,
    short: 'Come up until your chest is near your thighs.',
    blocker: body => (kneeAngle(body) > 138 ? 'Lie down with your knees bent.' : null),
  },
  {
    id: 'leg-raise',
    name: 'Leg raise',
    group: 'Core',
    moves: ['leg-raise'],
    load: 'none',
    regions: ['abs'],
    setup: 'Lie side-on to the camera, with your legs straight.',
    joint: HIP,
    start: 155,
    full: 105,
    short: 'Lift your legs until they point up.',
    blocker: body => (torsoLean(body) < 45 ? 'Lie on your back to start.' : null),
    fault: body => (kneeAngle(body) < 130 ? 'Keep your legs straighter.' : null),
  },
  {
    id: 'plank',
    name: 'Plank',
    group: 'Core',
    moves: ['plank'],
    load: 'none',
    regions: ['abs', 'obliques'],
    setup: 'Put the camera low and to your side.',
    joint: [11, 23, 27],
    start: 110,
    full: 160,
    hold: true,
    short: 'Bring your body into one straight line.',
    blocker: body => (inPlank(body) ? null : PLANK),
    fault: hipLine,
  },
  {
    id: 'mountain-climber',
    name: 'Mountain climber',
    group: 'Cardio',
    moves: ['mountain-climber'],
    load: 'none',
    regions: ['abs', 'quads'],
    setup: 'Put the camera low and to your side.',
    joint: HIP,
    start: 145,
    full: 105,
    alternating: true,
    fast: true,
    short: 'Drive your knee closer to your chest.',
    blocker: body => (inPlank(body) ? null : PLANK),
  },
  {
    id: 'jumping-jack',
    name: 'Jumping jack',
    group: 'Cardio',
    moves: ['jumping-jack'],
    load: 'none',
    regions: ['delts', 'calves', 'quads'],
    setup: 'Face the camera, with your whole body and raised arms in view.',
    joint: ARM,
    start: 42,
    full: 130,
    fast: true,
    short: 'Swing your arms all the way up.',
    fault: (body, points) => {
      const feet = [points[27], points[28]];
      if (armAngle(body) < 130 || feet.some(foot => (foot?.visibility ?? 0) < 0.5)) return null;
      return distance(feet[0], feet[1]) < distance(points[11], points[12]) ? 'Jump your feet wider.' : null;
    },
  },
  {
    id: 'high-knees',
    name: 'High knees',
    group: 'Cardio',
    moves: ['high-knees'],
    load: 'none',
    regions: ['quads', 'abs'],
    setup: 'Stand side-on, with your whole body in view.',
    joint: HIP,
    start: 150,
    full: 118,
    alternating: true,
    fast: true,
    short: 'Lift your knees to hip height.',
    blocker: body => (torsoLean(body) > 45 ? 'Stand up to start.' : null),
    fault: body => (torsoLean(body) > 25 ? 'Stand tall.' : null),
  },
];

/** The exercise the coach can check for a movement of the figure, if any. */
export const coachFor = (move: MoveId): CoachExercise | null =>
  COACH_EXERCISES.find(({ moves }) => moves.includes(move)) ?? null;
