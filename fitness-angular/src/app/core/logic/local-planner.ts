import { FULL_GYM, Gear, Joint, LIBRARY, LibraryExercise, Pattern } from '../data/exercise-library';
import { Plan, PlanDay, PlanRequest } from '../models/plan.model';

/**
 * The built-in planner: reads the goal text for intent, picks a weekly split
 * for the number of days, and fills it from the exercise library.
 */
interface Scheme {
  title: string;
  sets: number;
  reps: string;
  rest: number;
  /** Extra patterns this goal ends each day with. */
  finish: Pattern[];
}

const SCHEMES: Array<[RegExp, Scheme]> = [
  [/strong|strength|power|heavy|1rm|max/, { title: 'Strength', sets: 4, reps: '5', rest: 150, finish: [] }],
  [/\bfat\b|weight loss|\blose\b|\blean|\bcut|slim|burn/, { title: 'Fat loss', sets: 3, reps: '12–15', rest: 45, finish: ['cardio'] }],
  [/endur|stamina|\brun|cardio|fitter|heart/, { title: 'Endurance', sets: 3, reps: '15–20', rest: 40, finish: ['cardio'] }],
  [/muscle|bulk|size|mass|grow|bigger|hypertrophy|tone/, { title: 'Muscle', sets: 3, reps: '8–12', rest: 90, finish: [] }],
];

const GENERAL: Scheme = { title: 'All-round fitness', sets: 3, reps: '10', rest: 75, finish: [] };

const FOCUS: Array<[RegExp, Pattern[]]> = [
  [/chest|pecs?/, ['push']],
  [/back|posture|lats?/, ['row', 'pull']],
  [/shoulders?|delts?/, ['press', 'side delts']],
  [/arms?|biceps?|triceps?/, ['biceps', 'triceps']],
  [/legs?|quads?|thighs?/, ['squat', 'lunge']],
  [/glutes?|butt|hips?/, ['hinge', 'lunge']],
  [/abs|core|belly|stomach/, ['core']],
  [/calves|calf/, ['calves']],
];

const JOINTS: Array<[RegExp, Joint]> = [
  [/knees?/, 'knee'],
  [/(lower )?back|spine|disc/, 'back'],
  [/shoulders?|rotator/, 'shoulder'],
  [/wrists?/, 'wrist'],
];

type Template = [string, Pattern[]];

const FULL_A: Template = ['Full body A', ['squat', 'push', 'row', 'core', 'side delts', 'biceps', 'calves', 'triceps']];
const FULL_B: Template = ['Full body B', ['hinge', 'press', 'pull', 'lunge', 'core', 'triceps', 'biceps', 'calves']];
const FULL_C: Template = ['Full body C', ['lunge', 'row', 'push', 'hinge', 'core', 'side delts', 'calves', 'biceps']];
const UPPER: Template = ['Upper body', ['push', 'row', 'press', 'pull', 'biceps', 'triceps', 'side delts', 'core']];
const LOWER: Template = ['Lower body', ['squat', 'hinge', 'lunge', 'calves', 'core', 'squat', 'hinge', 'core']];
const PUSH: Template = ['Push', ['push', 'press', 'triceps', 'side delts', 'push', 'triceps', 'core', 'press']];
const PULL: Template = ['Pull', ['row', 'pull', 'biceps', 'hinge', 'row', 'biceps', 'core', 'pull']];
const LEGS: Template = ['Legs', ['squat', 'hinge', 'lunge', 'calves', 'core', 'squat', 'hinge', 'calves']];

const WEEKS: Record<number, Template[]> = {
  1: [FULL_A],
  2: [FULL_A, FULL_B],
  3: [FULL_A, FULL_B, FULL_C],
  4: [UPPER, LOWER, UPPER, LOWER],
  5: [PUSH, PULL, LEGS, UPPER, LOWER],
  6: [PUSH, PULL, LEGS, PUSH, PULL, LEGS],
};

/** Movements where body weight is as good as any equipment. */
const BODY_WEIGHT_MAINS: Pattern[] = ['pull', 'core'];

const FILLERS: Pattern[] = ['core', 'hinge', 'calves', 'row', 'squat'];

/** Joints mentioned next to a word that signals pain or injury. */
export function readLimits(text: string): Joint[] {
  if (!/bad|hurt|pain|injur|sore|ache|aching|weak|careful|sensitive|surgery|avoid|protect/.test(text)) return [];
  const clause =
    /(?:[a-z]+\s){0,4}(?:bad|hurts?|hurting|pain\w*|injur\w*|sore|ache\w*|aching|weak|careful|sensitive|surgery|avoid\w*|protect\w*)(?:\s[a-z]+){0,4}/g;
  const nearby = (text.match(clause) ?? []).join(' ');
  return JOINTS.filter(([pattern]) => pattern.test(nearby)).map(([, joint]) => joint);
}

export function buildPlan(request: PlanRequest): Plan {
  const text = request.goal.toLowerCase();
  const scheme = SCHEMES.find(([pattern]) => pattern.test(text))?.[1] ?? GENERAL;
  const limits = readLimits(text);
  // "My back hurts" is a limit, not a wish to train the back.
  const focus = FOCUS.filter(
    ([pattern]) => pattern.test(text) && !limits.some(joint => pattern.test(joint))
  ).flatMap(([, patterns]) => patterns);

  const available = (exercise: LibraryExercise): boolean =>
    (exercise.gear === 'body weight' || request.gear.includes(exercise.gear)) &&
    !exercise.stresses.some(joint => limits.includes(joint));

  // Roughly how long one exercise takes with this scheme, in minutes.
  const perExercise = (scheme.sets * (40 + scheme.rest)) / 60;
  const count = Math.min(8, Math.max(3, Math.round(request.minutes / perExercise)));

  const used = new Map<string, number>();
  const pick = (pattern: Pattern, today: LibraryExercise[]): LibraryExercise | undefined => {
    const options = LIBRARY.filter(e => e.pattern === pattern && available(e) && !today.includes(e));
    const plain = (e: LibraryExercise): number =>
      Number(e.gear === 'body weight' && !BODY_WEIGHT_MAINS.includes(pattern));
    // Strength days start with barbells; otherwise a day moves around the gym.
    const mixed = scheme.reps !== '5' || today.length > 2;
    const repeats = (e: LibraryExercise): number => (mixed ? today.filter(({ gear }) => gear === e.gear).length : 0);
    // Least used first, then the visitor's equipment, then variety. The sort
    // is stable, so the main lifts at the top of the library win a tie.
    return options.sort(
      (a, b) =>
        (used.get(a.id) ?? 0) - (used.get(b.id) ?? 0) || plain(a) - plain(b) || repeats(a) - repeats(b)
    )[0];
  };

  // Sets of five suit big loaded lifts, so everything else gets more reps.
  const lightEnough = (exercise: LibraryExercise): boolean =>
    scheme.reps === '5' &&
    (exercise.gear === 'body weight' ||
      exercise.gear === 'band' ||
      ['side delts', 'biceps', 'triceps', 'calves'].includes(exercise.pattern));

  const week = WEEKS[Math.min(6, Math.max(1, request.days))];
  const days: PlanDay[] = week.map(([name, patterns], index) => {
    const wanted = [...patterns.slice(0, 2), ...focus, ...patterns.slice(2)];
    const chosen: LibraryExercise[] = [];
    const add = (pattern: Pattern): void => {
      const exercise = pick(pattern, chosen);
      if (!exercise) return;
      used.set(exercise.id, (used.get(exercise.id) ?? 0) + 1);
      chosen.push(exercise);
    };
    for (const pattern of wanted) {
      if (chosen.length >= count - scheme.finish.length) break;
      add(pattern);
    }
    scheme.finish.forEach(add);
    // Limits and little equipment can empty a day, so top it up with what is left.
    for (const pattern of FILLERS) {
      if (chosen.length >= 3) break;
      add(pattern);
    }

    return {
      name: `Day ${index + 1}: ${name}`,
      exercises: chosen.map(exercise => {
        const timed = exercise.pattern === 'cardio' || exercise.id === 'plank';
        return {
          id: exercise.id,
          sets: scheme.sets,
          reps: timed ? '40 seconds' : exercise.pattern === 'core' ? '10–12' : lightEnough(exercise) ? '8–15' : scheme.reps,
          restSeconds: exercise.pattern === 'core' ? Math.min(60, scheme.rest) : scheme.rest,
          cue: exercise.cue,
        };
      }),
    };
  });

  return {
    title: `${scheme.title}, ${request.days} ${request.days === 1 ? 'day' : 'days'} a week`,
    note: describe(scheme, limits),
    days,
    source: 'built-in',
    request,
  };
}

function describe(scheme: Scheme, limits: Joint[]): string {
  const effort =
    scheme.reps === '5'
      ? 'Use a weight that makes the last rep of each set hard but clean.'
      : 'Stop each set with one or two good reps left.';
  const care = limits.length
    ? ` Exercises that load your ${limits.join(' and ')} are left out. If it hurts, see a professional before training.`
    : '';
  return `${effort} When every set feels comfortable, add a little weight or a rep.${care}`;
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];

const GEAR_WORDS: Array<[RegExp, Gear]> = [
  [/dumb+ells?/, 'dumbbell'],
  [/barbells?/, 'barbell'],
  [/kettlebells?/, 'kettlebell'],
  [/bands?\b/, 'band'],
  [/cables?/, 'cable'],
  [/machines?|smith/, 'machine'],
];

/** Days, minutes and equipment stated in the goal itself. */
export function readPlanDetails(goal: string): Partial<Pick<PlanRequest, 'days' | 'minutes' | 'gear'>> {
  const text = goal.toLowerCase();
  const details: Partial<Pick<PlanRequest, 'days' | 'minutes' | 'gear'>> = {};

  const days = /\b([1-7]|one|two|three|four|five|six|seven)[\s-]*(?:(?:x|×)(?!\s*\d)|times|days?|sessions?|workouts?)(?![a-z])/.exec(text);
  if (days) {
    const value = Number(days[1]) || NUMBER_WORDS.indexOf(days[1]);
    details.days = Math.min(6, Math.max(1, value));
  }

  const minutes = /\b(\d{2,3})\s*-?\s*min/.exec(text);
  if (minutes) details.minutes = Math.min(120, Math.max(10, Number(minutes[1])));
  else if (/\b(an|one|1) hour\b/.test(text)) details.minutes = 60;

  // "No barbell" does not mean a barbell is there.
  const missing = (text.match(/\b(?:no|without|don'?t have)\s+(?:an?\s+|any\s+)?[a-z]+/g) ?? []).join(' ');
  const named = GEAR_WORDS.filter(([pattern]) => pattern.test(text) && !pattern.test(missing)).map(([, item]) => item);
  if (named.length) details.gear = named;
  else if (/no gym|no equipment|without equipment|body\s?weight|at home/.test(text)) details.gear = [];
  else if (/\bgym\b/.test(text)) {
    details.gear = FULL_GYM.filter(item => !GEAR_WORDS.some(([pattern, word]) => word === item && pattern.test(missing)));
  }
  return details;
}
