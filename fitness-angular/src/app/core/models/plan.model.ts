import { Gear } from '../data/exercise-library';

export interface PlanRequest {
  goal: string;
  days: number;
  minutes: number;
  /** Equipment on hand; body weight is always available. */
  gear: Gear[];
}

export interface PlannedExercise {
  /** Id in the exercise library. */
  id: string;
  sets: number;
  reps: string;
  restSeconds: number;
  cue: string;
  done?: boolean;
}

export interface PlanDay {
  name: string;
  exercises: PlannedExercise[];
}

export interface Plan {
  title: string;
  note: string;
  days: PlanDay[];
  source: 'claude' | 'built-in';
  request: PlanRequest;
}
