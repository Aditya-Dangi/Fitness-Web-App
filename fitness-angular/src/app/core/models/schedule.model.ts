import { Day } from '../util/dates';
import { PlannedExercise } from './plan.model';

export interface Workout {
  name: string;
  /** Start time as 'HH:MM'. */
  time: string;
  exercises: PlannedExercise[];
  note: string;
}

/** One workout a day at most, by date. */
export type Schedule = Readonly<Record<Day, Workout>>;
