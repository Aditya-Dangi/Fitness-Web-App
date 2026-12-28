import { Load, MoveId } from '../body/moves';

export interface Exercise {
  id: string;
  name: string;
  /** The figure's movement and what it holds. */
  move: MoveId;
  load: Load;
  /** Region names on the figure. */
  target: string;
  secondary: string[];
  equipment: string;
  level: string;
  steps: string[];
  videos: ExerciseVideo[];
}

/** A YouTube video, chosen when the catalogue was built. */
export interface ExerciseVideo {
  id: string;
  title: string;
  channel: string;
  length: string;
}

/** What the visitor is looking for. Every field that is set must match. */
export interface ExerciseQuery {
  name?: string;
  target?: string;
  bodyPart?: string;
  equipment?: string;
  /** The words as typed, for searching by meaning. */
  text?: string;
  /** Results come from the meaning of `text`; the other fields are ignored. */
  meaning?: boolean;
}
