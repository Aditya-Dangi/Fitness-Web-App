import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { PlanDay, PlannedExercise } from '../models/plan.model';
import { Schedule, Workout } from '../models/schedule.model';
import { DEFAULT_TIME, hasProgress, Place, toWorkout } from '../logic/workouts';
import { Day, daysOfMonth, fromDay, isDay, shortDay, weekdayName, weekdayOf } from '../util/dates';

const STORAGE_KEY = 'fitness_schedule';
const PLACE_KEY = 'fitness_place';

/** The workout calendar, kept in this browser. */
@Injectable({ providedIn: 'root' })
export class ScheduleService {
  readonly schedule$ = new BehaviorSubject<Schedule>(this.restore());
  /** What the last larger change did, while it can still be undone. */
  readonly undo$ = new BehaviorSubject<string | null>(null);
  private before: Schedule | null = null;

  get place(): Place {
    const saved = this.read(PLACE_KEY);
    return saved === 'dumbbells' || saved === 'nothing' ? saved : 'gym';
  }

  set place(place: Place) {
    this.write(PLACE_KEY, place);
  }

  workoutOn(day: Day): Workout | null {
    return this.schedule$.value[day] ?? null;
  }

  /** Stores an edit. Small edits are easy to reverse by hand, so no undo. */
  save(day: Day, workout: Workout): void {
    this.store({ ...this.schedule$.value, [day]: workout });
    this.dismissUndo();
  }

  addExercise(day: Day, exercise: PlannedExercise): void {
    const workout = this.workoutOn(day) ?? { name: 'Workout', time: DEFAULT_TIME, exercises: [], note: '' };
    this.save(day, { ...workout, exercises: [...workout.exercises, exercise] });
  }

  remove(day: Day): void {
    const { [day]: removed, ...rest } = this.schedule$.value;
    if (removed) this.change(rest, `Removed ${removed.name} from ${shortDay(day)}.`);
  }

  /** Moves a workout; one that is already on the other day takes its place. */
  move(from: Day, to: Day): void {
    const workout = this.workoutOn(from);
    if (!workout || from === to) return;
    const { [from]: _, ...rest } = this.schedule$.value;
    const other = this.workoutOn(to);
    this.change(
      { ...rest, [to]: workout, ...(other ? { [from]: other } : {}) },
      other ? `Swapped ${shortDay(from)} and ${shortDay(to)}.` : `Moved ${workout.name} to ${shortDay(to)}.`
    );
  }

  copy(from: Day, to: Day): void {
    const workout = this.workoutOn(from);
    if (!workout || from === to) return;
    this.change({ ...this.schedule$.value, [to]: fresh(workout) }, `Copied ${workout.name} to ${shortDay(to)}.`);
  }

  /** Later days in the month that fall on the same weekday and are not under way. */
  repeatDays(day: Day): Day[] {
    const date = fromDay(day);
    return daysOfMonth(date.getFullYear(), date.getMonth()).filter(
      other => other > day && weekdayOf(other) === weekdayOf(day) && !this.started(other)
    );
  }

  repeatWeekly(day: Day): void {
    const workout = this.workoutOn(day);
    if (!workout) return;
    const next = { ...this.schedule$.value };
    this.repeatDays(day).forEach(other => (next[other] = fresh(workout)));
    this.change(next, `${workout.name} is now on every ${weekdayName(day)} this month.`);
  }

  /** Puts a routine on the given days in turn. Workouts under way are kept. */
  fill(days: Day[], routine: PlanDay[], time: string): number {
    const free = days.filter(day => !this.started(day));
    if (!free.length || !routine.length) return 0;
    const next = { ...this.schedule$.value };
    free.forEach((day, i) => (next[day] = toWorkout(routine[i % routine.length], time)));
    this.change(next, `Added ${free.length} ${free.length === 1 ? 'workout' : 'workouts'}.`);
    return free.length;
  }

  clear(days: Day[]): void {
    const next = { ...this.schedule$.value };
    const gone = days.filter(day => next[day] && !this.started(day));
    if (!gone.length) return;
    gone.forEach(day => delete next[day]);
    this.change(next, `Removed ${gone.length} ${gone.length === 1 ? 'workout' : 'workouts'}.`);
  }

  undo(): void {
    if (this.before) this.store(this.before);
    this.dismissUndo();
  }

  dismissUndo(): void {
    this.before = null;
    if (this.undo$.value) this.undo$.next(null);
  }

  private started(day: Day): boolean {
    const workout = this.workoutOn(day);
    return !!workout && hasProgress(workout);
  }

  private change(next: Schedule, message: string): void {
    this.before = this.schedule$.value;
    this.store(next);
    this.undo$.next(message);
  }

  private store(schedule: Schedule): void {
    this.schedule$.next(schedule);
    this.write(STORAGE_KEY, JSON.stringify(schedule));
  }

  private restore(): Schedule {
    try {
      const saved = JSON.parse(this.read(STORAGE_KEY) ?? '{}') as Record<string, Workout>;
      return Object.fromEntries(
        Object.entries(saved).filter(
          ([day, workout]) =>
            isDay(day) &&
            typeof workout?.name === 'string' &&
            /^\d{2}:\d{2}$/.test(workout.time) &&
            Array.isArray(workout.exercises)
        )
      );
    } catch {
      return {};
    }
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // the schedule still works for this visit
    }
  }
}

const fresh = (workout: Workout): Workout => ({
  ...workout,
  exercises: workout.exercises.map(exercise => ({ ...exercise, done: false })),
});
