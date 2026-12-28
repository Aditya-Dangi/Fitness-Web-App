import { Load, MoveId } from '../body/moves';
import { Exercise, ExerciseQuery } from '../models/exercise.model';

export interface Muscle {
  /** Region name on the figure, also the target of an exercise. */
  target: string;
  label: string;
  /** A standing movement that shows the muscle at work. */
  move: MoveId;
  load: Load;
  /** Camera angle that shows the muscle best, in radians. */
  yaw: number;
}

const FRONT = 0.4;
const SIDE = 1.05;
const BACK = 3.5;

export const MUSCLES: Muscle[] = [
  { target: 'pectorals', label: 'Chest', move: 'push', load: 'cable', yaw: FRONT },
  { target: 'delts', label: 'Shoulders', move: 'press', load: 'dumbbell', yaw: FRONT },
  { target: 'biceps', label: 'Biceps', move: 'curl', load: 'dumbbell', yaw: 0.6 },
  { target: 'triceps', label: 'Triceps', move: 'overhead-extension', load: 'dumbbell', yaw: 2.6 },
  { target: 'forearms', label: 'Forearms', move: 'curl', load: 'barbell', yaw: 0.6 },
  { target: 'abs', label: 'Abs', move: 'woodchop', load: 'cable', yaw: FRONT },
  { target: 'serratus anterior', label: 'Serratus', move: 'push', load: 'cable', yaw: SIDE },
  { target: 'quads', label: 'Quads', move: 'squat', load: 'barbell', yaw: 0.7 },
  { target: 'adductors', label: 'Inner thighs', move: 'sumo-squat', load: 'dumbbell', yaw: 0.2 },
  { target: 'abductors', label: 'Outer hips', move: 'leg-abduction', load: 'none', yaw: SIDE },
  { target: 'glutes', label: 'Glutes', move: 'deadlift', load: 'barbell', yaw: 2.5 },
  { target: 'hamstrings', label: 'Hamstrings', move: 'hinge', load: 'barbell', yaw: 2.3 },
  { target: 'calves', label: 'Calves', move: 'calf', load: 'none', yaw: 2.7 },
  { target: 'lats', label: 'Lats', move: 'pull-up', load: 'none', yaw: BACK },
  { target: 'upper back', label: 'Upper back', move: 'row', load: 'barbell', yaw: BACK },
  { target: 'traps', label: 'Traps', move: 'shrug', load: 'dumbbell', yaw: BACK },
  { target: 'spine', label: 'Lower back', move: 'good-morning', load: 'barbell', yaw: 2.3 },
  { target: 'levator scapulae', label: 'Neck', move: 'neck-tilt', load: 'none', yaw: 2.9 },
  { target: 'cardiovascular system', label: 'Heart and lungs', move: 'run', load: 'none', yaw: SIDE },
];

export interface BodyPart {
  id: string;
  label: string;
  targets: string[];
}

export const BODY_PARTS: BodyPart[] = [
  { id: 'chest', label: 'Chest', targets: ['pectorals', 'serratus anterior'] },
  { id: 'back', label: 'Back', targets: ['lats', 'upper back', 'traps', 'spine'] },
  { id: 'shoulders', label: 'Shoulders', targets: ['delts'] },
  { id: 'upper arms', label: 'Upper arms', targets: ['biceps', 'triceps'] },
  { id: 'lower arms', label: 'Forearms', targets: ['forearms'] },
  { id: 'waist', label: 'Core', targets: ['abs'] },
  {
    id: 'upper legs',
    label: 'Upper legs',
    targets: ['quads', 'hamstrings', 'glutes', 'adductors', 'abductors'],
  },
  { id: 'lower legs', label: 'Calves', targets: ['calves'] },
  { id: 'neck', label: 'Neck', targets: ['levator scapulae'] },
  { id: 'cardio', label: 'Cardio', targets: ['cardiovascular system'] },
];

export const EQUIPMENT: Array<{ id: string; label: string }> = [
  { id: 'body weight', label: 'No equipment' },
  { id: 'dumbbell', label: 'Dumbbells' },
  { id: 'barbell', label: 'Barbell' },
  { id: 'machine', label: 'Machines' },
  { id: 'cable', label: 'Cable' },
  { id: 'smith machine', label: 'Smith machine' },
  { id: 'ez bar', label: 'EZ bar' },
  { id: 'kettlebell', label: 'Kettlebell' },
  { id: 'band', label: 'Band' },
  { id: 'exercise ball', label: 'Exercise ball' },
  { id: 'medicine ball', label: 'Medicine ball' },
  { id: 'weight plate', label: 'Weight plate' },
  { id: 'suspension trainer', label: 'Suspension trainer' },
  { id: 'foam roller', label: 'Foam roller' },
  { id: 'box and hurdles', label: 'Box and hurdles' },
  { id: 'sled', label: 'Sled' },
  { id: 'strongman', label: 'Strongman' },
  { id: 'other', label: 'Other' },
];

const CARDIO_REGIONS = ['quads', 'calves', 'glutes', 'hamstrings'];

export const findMuscle = (target: string | undefined): Muscle | undefined =>
  MUSCLES.find(m => m.target === target);

export const muscleLabel = (target: string): string => findMuscle(target)?.label ?? target;

export function regionsFor(target: string): string[] {
  return target === 'cardiovascular system' ? CARDIO_REGIONS : [target];
}

export function secondaryRegions(exercise: Exercise): string[] {
  const primary = regionsFor(exercise.target);
  return exercise.secondary.filter(region => !primary.includes(region));
}

/** Everything the figure needs to show for a search. */
export function queryRegions(query: ExerciseQuery): string[] {
  if (query.target) return regionsFor(query.target);
  const part = BODY_PARTS.find(p => p.id === query.bodyPart);
  return part ? part.targets.flatMap(regionsFor) : [];
}

export function queryMuscle(query: ExerciseQuery): Muscle | undefined {
  return findMuscle(query.target ?? BODY_PARTS.find(p => p.id === query.bodyPart)?.targets[0]);
}

/** "Quads, dumbbells" — a readable summary of a search. */
export function describeQuery(query: ExerciseQuery): string {
  if (query.meaning) return `“${query.text}”`;
  const equipment = query.equipment
    ? EQUIPMENT.find(e => e.id === query.equipment)?.label ?? query.equipment
    : '';
  const area = query.target
    ? muscleLabel(query.target)
    : BODY_PARTS.find(p => p.id === query.bodyPart)?.label ?? '';
  const parts = [query.name ? `“${query.name}”` : '', area, equipment].filter(Boolean);
  return parts.length ? parts.join(', ') : 'All exercises';
}
