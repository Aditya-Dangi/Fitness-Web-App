import { FULL_GYM, Gear } from '../data/exercise-library';
import { Exercise } from '../models/exercise.model';
import { Plan, PlanDay, PlannedExercise } from '../models/plan.model';
import { Workout } from '../models/schedule.model';
import { buildPlan } from './local-planner';

/** Where someone trains, which decides the equipment. */
export type Place = 'gym' | 'dumbbells' | 'nothing';

export const PLACES: Array<{ id: Place; label: string; gear: Gear[] }> = [
  { id: 'gym', label: 'Gym', gear: FULL_GYM },
  { id: 'dumbbells', label: 'Home with dumbbells', gear: ['dumbbell'] },
  { id: 'nothing', label: 'No equipment', gear: [] },
];

export type SplitId = 'full' | 'halves' | 'ppl';

/** Weekly splits; `days` is what the planner builds before it repeats. */
export const SPLITS: Array<{ id: SplitId; label: string; days: number; weekdays: number[] }> = [
  { id: 'full', label: 'Full body', days: 3, weekdays: [0, 2, 4] },
  { id: 'halves', label: 'Upper and lower', days: 4, weekdays: [0, 1, 3, 4] },
  { id: 'ppl', label: 'Push, pull, legs', days: 6, weekdays: [0, 1, 2, 3, 4, 5] },
];

const MINUTES = 45;
export const DEFAULT_TIME = '18:00';

/** "Day 2: Push" → "Push". */
const plainName = (name: string): string => name.replace(/^day \d+:?\s*/i, '') || name;

export const toWorkout = (day: PlanDay, time = DEFAULT_TIME): Workout => ({
  name: plainName(day.name),
  time,
  exercises: day.exercises.map(exercise => ({ ...exercise, done: false })),
  note: '',
});

const gearOf = (place: Place): Gear[] => PLACES.find(item => item.id === place)?.gear ?? [];

export function splitDays(id: SplitId, place: Place, goal: string): PlanDay[] {
  const days = SPLITS.find(split => split.id === id)?.days ?? 3;
  return buildPlan({ goal, days, minutes: MINUTES, gear: gearOf(place) }).days;
}

const timed = (id: string, seconds: number): PlannedExercise => ({
  id,
  sets: seconds > 30 ? 3 : 2,
  reps: `${seconds} seconds`,
  restSeconds: seconds > 30 ? 30 : 15,
  cue: '',
});

/** Ready-made workouts for a single empty day. */
export function starters(place: Place, plan: Plan | null): Workout[] {
  const [push, pull, legs, upper, lower] = buildPlan({
    goal: 'build muscle',
    days: 5,
    minutes: MINUTES,
    gear: gearOf(place),
  }).days.map(day => toWorkout(day));
  const full = toWorkout(splitDays('full', place, 'build muscle')[0]);
  return [
    ...(plan?.days ?? []).map((day, i) => ({ ...toWorkout(day), name: `My plan, day ${i + 1}: ${plainName(day.name)}` })),
    { ...full, name: 'Full body' },
    upper,
    lower,
    push,
    pull,
    legs,
    {
      name: 'Cardio and core',
      time: DEFAULT_TIME,
      note: '',
      exercises: ['jumping-jack', 'high-knees', 'mountain-climber', 'burpee', 'plank', 'russian-twist'].map(id => timed(id, 40)),
    },
    {
      name: 'Stretch and recover',
      time: DEFAULT_TIME,
      note: '',
      exercises: ['cat-cow', 'childs-pose', 'hip-flexor-stretch', 'quad-stretch', 'chest-stretch', 'neck-tilt'].map(id => timed(id, 30)),
    },
  ];
}

const HELD = /stretch|pose|cat-cow|fold|neck-tilt|toe-touch|chin-to-chest|plank|wall-sit|hold|hang$|carry|foam-roll|circles|vacuum|(^|-)walk(-|$)/;

/** Sensible sets and reps for an exercise added by hand; all can be edited. */
export function planExercise(exercise: Pick<Exercise, 'id' | 'target'>): PlannedExercise {
  if (HELD.test(exercise.id)) return timed(exercise.id, 30);
  if (exercise.target === 'cardiovascular system') return timed(exercise.id, 40);
  const abs = exercise.target === 'abs';
  return { id: exercise.id, sets: 3, reps: abs ? '12' : '10', restSeconds: abs ? 45 : 75, cue: '' };
}

/** Estimated length, with 40 seconds for each set. */
export const minutesOf = (workout: Workout): number =>
  Math.max(5, Math.round(workout.exercises.reduce((sum, e) => sum + e.sets * (40 + e.restSeconds), 0) / 300) * 5);

export const isDone = (workout: Workout): boolean =>
  workout.exercises.length > 0 && workout.exercises.every(exercise => exercise.done);

export const hasProgress = (workout: Workout): boolean => workout.exercises.some(exercise => exercise.done);
