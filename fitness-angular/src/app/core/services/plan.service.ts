import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map, tap, timeout } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { findLibraryExercise } from '../data/exercise-library';
import { buildPlan } from '../logic/local-planner';
import { Plan, PlanDay, PlanRequest, PlannedExercise } from '../models/plan.model';

type ClaudePlan = Pick<Plan, 'title' | 'note' | 'days'>;

/**
 * Creates training plans. Claude writes the plan when the Netlify function is
 * switched on; otherwise, or if it fails, the built-in planner does.
 */
@Injectable({ providedIn: 'root' })
export class PlanService {
  private readonly STORAGE_KEY = 'fitness_plan';
  readonly plan$ = new BehaviorSubject<Plan | null>(this.restore());

  constructor(private http: HttpClient) {}

  create(request: PlanRequest): Observable<Plan> {
    const local = (): Plan => buildPlan(request);
    const source = environment.planUrl
      ? this.http.post<ClaudePlan>(environment.planUrl, request).pipe(
          timeout(45000),
          map(reply => this.accept(reply, request) ?? local()),
          catchError(() => of(local()))
        )
      : of(local());
    return source.pipe(tap(plan => this.save(plan)));
  }

  toggleDone(day: number, exercise: number): void {
    this.edit(day, list => list.map((e, i) => (i === exercise ? { ...e, done: !e.done } : e)));
  }

  /** Puts another exercise in the place of one, or at the end of the day. */
  put(day: number, planned: PlannedExercise, at?: number): void {
    this.edit(day, list => (at === undefined ? [...list, planned] : list.map((e, i) => (i === at ? planned : e))));
  }

  remove(day: number, exercise: number): void {
    this.edit(day, list => list.filter((_, i) => i !== exercise));
  }

  clear(): void {
    this.plan$.next(null);
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch {
      // nothing was stored
    }
  }

  private edit(day: number, change: (exercises: PlannedExercise[]) => PlannedExercise[]): void {
    const plan = this.plan$.value;
    if (!plan) return;
    const days = plan.days.map((d, i) => (i === day ? { ...d, exercises: change(d.exercises) } : d));
    this.save({ ...plan, days });
  }

  /**
   * Keeps only exercises the app knows, so no link in a plan leads nowhere.
   * A plan with the wrong number of days is turned down.
   */
  private accept(reply: ClaudePlan, request: PlanRequest): Plan | null {
    if (!Array.isArray(reply?.days)) return null;
    const days: PlanDay[] = reply.days
      .map(day => ({
        name: String(day.name),
        exercises: (day.exercises ?? []).filter(exercise => !!findLibraryExercise(exercise.id)),
      }))
      .filter(day => day.exercises.length > 0);
    if (days.length !== request.days) return null;
    return { title: String(reply.title), note: String(reply.note), days, source: 'claude', request };
  }

  private save(plan: Plan): void {
    this.plan$.next(plan);
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(plan));
    } catch {
      // the plan still works for this visit
    }
  }

  private restore(): Plan | null {
    try {
      const plan = JSON.parse(localStorage.getItem(this.STORAGE_KEY) ?? 'null') as Plan | null;
      const valid = !!plan?.days?.every(day => day.exercises.every(e => typeof e.id === 'string'));
      return valid ? plan : null;
    } catch {
      return null;
    }
  }
}
