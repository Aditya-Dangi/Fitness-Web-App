import { ExerciseQuery } from '../models/exercise.model';

/**
 * Turns a plain sentence ("quads at home with dumbbells") into a query.
 * Phrases are matched longest first; whatever is left is treated as part of
 * an exercise name.
 */
type Meaning = Pick<ExerciseQuery, 'target' | 'bodyPart' | 'equipment'>;

const PHRASES: Array<[string, Meaning]> = (
  [
    // Equipment
    ['without any equipment', { equipment: 'body weight' }],
    ['without equipment', { equipment: 'body weight' }],
    ['without weights', { equipment: 'body weight' }],
    ['no equipment', { equipment: 'body weight' }],
    ['no weights', { equipment: 'body weight' }],
    ['no gym', { equipment: 'body weight' }],
    ['at home', { equipment: 'body weight' }],
    ['body weight', { equipment: 'body weight' }],
    ['bodyweight', { equipment: 'body weight' }],
    ['calisthenics', { equipment: 'body weight' }],
    ['dumbbells', { equipment: 'dumbbell' }],
    ['dumbbell', { equipment: 'dumbbell' }],
    ['dumbells', { equipment: 'dumbbell' }],
    ['dumbell', { equipment: 'dumbbell' }],
    ['ez barbell', { equipment: 'ez bar' }],
    ['ez-bar', { equipment: 'ez bar' }],
    ['ez bar', { equipment: 'ez bar' }],
    ['barbells', { equipment: 'barbell' }],
    ['barbell', { equipment: 'barbell' }],
    ['kettlebells', { equipment: 'kettlebell' }],
    ['kettlebell', { equipment: 'kettlebell' }],
    ['resistance bands', { equipment: 'band' }],
    ['resistance band', { equipment: 'band' }],
    ['bands', { equipment: 'band' }],
    ['band', { equipment: 'band' }],
    ['cables', { equipment: 'cable' }],
    ['cable', { equipment: 'cable' }],
    ['smith machine', { equipment: 'smith machine' }],
    ['smith', { equipment: 'smith machine' }],
    ['exercise ball', { equipment: 'exercise ball' }],
    ['stability ball', { equipment: 'exercise ball' }],
    ['swiss ball', { equipment: 'exercise ball' }],
    ['medicine ball', { equipment: 'medicine ball' }],
    ['med ball', { equipment: 'medicine ball' }],
    ['weight plate', { equipment: 'weight plate' }],
    ['foam rolling', { equipment: 'foam roller' }],
    ['foam roller', { equipment: 'foam roller' }],
    ['foam roll', { equipment: 'foam roller' }],
    ['suspension trainer', { equipment: 'suspension trainer' }],
    ['trx', { equipment: 'suspension trainer' }],
    ['sled', { equipment: 'sled' }],
    ['strongman', { equipment: 'strongman' }],
    ['machines', { equipment: 'machine' }],
    ['machine', { equipment: 'machine' }],
    // Muscles
    ['serratus', { target: 'serratus anterior' }],
    ['pectorals', { target: 'pectorals' }],
    ['pecs', { target: 'pectorals' }],
    ['chest', { target: 'pectorals' }],
    ['biceps', { target: 'biceps' }],
    ['bicep', { target: 'biceps' }],
    ['triceps', { target: 'triceps' }],
    ['tricep', { target: 'triceps' }],
    ['forearms', { target: 'forearms' }],
    ['forearm', { target: 'forearms' }],
    ['grip', { target: 'forearms' }],
    ['shoulders', { target: 'delts' }],
    ['shoulder', { target: 'delts' }],
    ['delts', { target: 'delts' }],
    ['six pack', { target: 'abs' }],
    ['belly', { target: 'abs' }],
    ['stomach', { target: 'abs' }],
    ['obliques', { target: 'abs' }],
    ['core', { target: 'abs' }],
    ['abs', { target: 'abs' }],
    ['waist', { target: 'abs' }],
    ['quadriceps', { target: 'quads' }],
    ['quads', { target: 'quads' }],
    ['quad', { target: 'quads' }],
    ['inner thighs', { target: 'adductors' }],
    ['inner thigh', { target: 'adductors' }],
    ['adductors', { target: 'adductors' }],
    ['outer thighs', { target: 'abductors' }],
    ['outer hips', { target: 'abductors' }],
    ['abductors', { target: 'abductors' }],
    ['hamstrings', { target: 'hamstrings' }],
    ['hamstring', { target: 'hamstrings' }],
    ['glutes', { target: 'glutes' }],
    ['glute', { target: 'glutes' }],
    ['butt', { target: 'glutes' }],
    ['booty', { target: 'glutes' }],
    ['calves', { target: 'calves' }],
    ['lats', { target: 'lats' }],
    ['traps', { target: 'traps' }],
    ['upper back', { target: 'upper back' }],
    ['lower back', { target: 'spine' }],
    ['spine', { target: 'spine' }],
    // Areas
    ['legs', { bodyPart: 'upper legs' }],
    ['thighs', { bodyPart: 'upper legs' }],
    ['arms', { bodyPart: 'upper arms' }],
    ['back', { bodyPart: 'back' }],
    ['neck', { bodyPart: 'neck' }],
    ['cardio', { bodyPart: 'cardio' }],
    ['stamina', { bodyPart: 'cardio' }],
    ['endurance', { bodyPart: 'cardio' }],
  ] as Array<[string, Meaning]>
).sort((a, b) => b[0].length - a[0].length);

/** Common spellings mapped to the way the catalogue writes the name. */
const NAMES: Array<[RegExp, string]> = [
  [/\bpush[\s-]?ups?\b/g, 'push-up'],
  [/\bpull[\s-]?ups?\b/g, 'pull-up'],
  [/\bchin[\s-]?ups?\b/g, 'chin-up'],
  [/\bsit[\s-]?ups?\b/g, 'sit-up'],
  [/\bstep[\s-]?ups?\b/g, 'step-up'],
  [/\bdead\s?lifts?\b/g, 'deadlift'],
  [/\bflye?s\b/g, 'fly'],
];

/** Names that contain a muscle or area word and must not be split apart. */
const WHOLE_NAMES = /\b(back squat|back extension|bench press|glute bridge|chest dip|triceps dip|wall calf stretch|neck stretch|chest stretch|shoulder stretch|triceps stretch|chest supported row|calf raise|quad stretch|band pull apart|shoulder press|chest press|leg press)\b/;

const NOISE = new Set(
  (
    'a an and any are best can do exercise exercises find for from get give good great have help i im in is it ' +
    'just like me move moves movement my need of on only or please show some something strengthen strong ' +
    'stronger that the to train training try using want what which with workout workouts work build bigger grow ' +
    'without home gym muscle muscles easy beginner'
  ).split(' ')
);

export function readIntent(text: string): ExerciseQuery {
  let rest = ` ${text.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim()} `;
  for (const [pattern, name] of NAMES) rest = rest.replace(pattern, name);

  const query: ExerciseQuery = { text: text.trim() };
  const whole = WHOLE_NAMES.exec(rest);
  if (whole) rest = rest.replace(whole[0], ' ');

  for (const [phrase, meaning] of PHRASES) {
    const at = rest.indexOf(` ${phrase} `);
    if (at === -1) continue;
    if (meaning.equipment && !query.equipment) query.equipment = meaning.equipment;
    if (meaning.target && !query.target) query.target = meaning.target;
    if (meaning.bodyPart && !query.target && !query.bodyPart) query.bodyPart = meaning.bodyPart;
    rest = `${rest.slice(0, at)} ${rest.slice(at + phrase.length + 1)}`;
  }
  if (query.target) delete query.bodyPart;

  const words = rest
    .split(' ')
    .filter(word => word && !NOISE.has(word))
    .map(word => (word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word));
  const name = [whole?.[0] ?? '', ...words].filter(Boolean).join(' ');
  if (name) query.name = name;
  return query;
}

export const isEmptyQuery = (query: ExerciseQuery): boolean =>
  !query.name && !query.target && !query.bodyPart && !query.equipment && !query.text;
