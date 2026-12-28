import { Component, OnDestroy, OnInit } from '@angular/core';
import { AsyncPipe, Location, NgFor, NgIf } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { Load, MoveId } from '../../core/body/moves';
import { FULL_GYM, Gear, findLibraryExercise, gearFor } from '../../core/data/exercise-library';
import { regionsFor } from '../../core/data/muscles';
import { readPlanDetails } from '../../core/logic/local-planner';
import { planExercise } from '../../core/logic/workouts';
import { Exercise } from '../../core/models/exercise.model';
import { Plan, PlanDay, PlannedExercise } from '../../core/models/plan.model';
import { ExerciseService } from '../../core/services/exercise.service';
import { PlanService } from '../../core/services/plan.service';
import { BodyCanvasComponent } from '../../shared/components/body-canvas/body-canvas.component';
import { ExercisePickerComponent } from '../../shared/components/exercise-picker/exercise-picker.component';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-plan',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, ReactiveFormsModule, RouterLink, BodyCanvasComponent, ExercisePickerComponent, IconComponent],
  templateUrl: './plan.component.html',
  styleUrls: ['./plan.component.scss'],
})
export class PlanComponent implements OnInit, OnDestroy {
  readonly goal = new FormControl('', { nonNullable: true });
  readonly dayOptions = [1, 2, 3, 4, 5, 6];
  readonly minuteOptions = [20, 30, 45, 60];
  readonly gearOptions: Array<{ id: Gear; label: string }> = [
    { id: 'barbell', label: 'Barbell' },
    { id: 'dumbbell', label: 'Dumbbells' },
    { id: 'machine', label: 'Machines' },
    { id: 'cable', label: 'Cables' },
    { id: 'kettlebell', label: 'Kettlebells' },
    { id: 'band', label: 'Bands' },
  ];

  days = 3;
  minutes = 45;
  gear = new Set<Gear>(FULL_GYM);

  working = false;
  selectedDay = 0;

  /** Row being swapped, or 'new' while adding; null when neither. */
  picking: number | 'new' | null = null;
  suggestions: Exercise[] = [];

  // What the figure shows: the whole day, or the exercise being pointed at.
  regions: string[] = [];
  move: MoveId = 'idle';
  load: Load = 'none';
  yaw: number | null = 0.4;

  restLeft = 0;
  restTotal = 1;
  private restTimer = 0;
  private request?: Subscription;
  private typing?: Subscription;
  /** What the goal text said when it was last read. */
  private stated: ReturnType<typeof readPlanDetails> = {};

  constructor(
    readonly planService: PlanService,
    private exerciseService: ExerciseService,
    private route: ActivatedRoute,
    private location: Location
  ) {}

  ngOnInit(): void {
    // Loaded ahead, so the figure can perform an exercise as soon as it is pointed at.
    this.exerciseService.catalogue$.subscribe({ error: () => undefined });
    const saved = this.planService.plan$.value;
    if (saved) this.fill(saved);
    this.typing = this.goal.valueChanges.subscribe(text => this.readGoal(text));

    const goal = this.route.snapshot.queryParamMap.get('goal');
    if (goal) {
      // A new goal, so everything it says counts.
      this.stated = {};
      this.goal.setValue(goal.slice(0, 400));
      this.create();
      // Drop the goal from the address, so a refresh keeps the finished plan.
      this.location.replaceState('/plan');
    }
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
    this.typing?.unsubscribe();
    this.skipRest();
  }

  create(): void {
    if (this.working) return;
    this.working = true;
    this.request = this.planService
      .create({
        goal: this.goal.value.trim(),
        days: this.days,
        minutes: this.minutes,
        gear: [...this.gear],
      })
      .subscribe(plan => {
        this.working = false;
        this.selectDay(0, plan);
        setTimeout(() => document.getElementById('plan')?.focus());
      });
  }

  /**
   * Sets the buttons from the goal as it is typed. Only what the text newly
   * says counts, so a button pressed afterwards keeps its value.
   */
  private readGoal(text: string): void {
    const { days, minutes, gear } = readPlanDetails(text);
    if (days && days !== this.stated.days) this.days = days;
    if (minutes && minutes !== this.stated.minutes) this.minutes = minutes;
    if (gear && gear.join() !== this.stated.gear?.join()) this.gear = new Set(gear);
    this.stated = { days, minutes, gear };
  }

  toggleGear(id: Gear): void {
    if (!this.gear.delete(id)) this.gear.add(id);
  }

  get fullGym(): boolean {
    return FULL_GYM.every(item => this.gear.has(item));
  }

  toggleGym(): void {
    const all = this.fullGym;
    FULL_GYM.forEach(item => (all ? this.gear.delete(item) : this.gear.add(item)));
  }

  /** Opens the search for a row, starting with others for the same muscle. */
  startSwap(index: number, day: PlanDay, plan: Plan): void {
    this.picking = this.picking === index ? null : index;
    if (this.picking === null) return;
    const planned = day.exercises[index];
    const target = this.targetOf(planned);
    const pattern = findLibraryExercise(planned.id)?.pattern;
    const used = new Set(day.exercises.map(({ id }) => id));
    const rank = ({ id }: Exercise): number => {
      const known = findLibraryExercise(id);
      return known ? (known.pattern === pattern ? 0 : 1) : 2;
    };
    this.exerciseService.catalogue$
      .subscribe({
        next: list =>
          (this.suggestions = list
            .filter(e => e.target === target && !used.has(e.id) && this.canUse(e, plan.request.gear))
            .sort((a, b) => rank(a) - rank(b))),
        error: () => (this.suggestions = []),
      });
    this.focusPicker();
  }

  startAdding(): void {
    this.picking = 'new';
    this.suggestions = [];
    this.focusPicker();
  }

  pick(exercise: Exercise, day: PlanDay): void {
    const at = this.picking;
    const planned = { ...planExercise(exercise), cue: findLibraryExercise(exercise.id)?.cue ?? '' };
    if (typeof at === 'number') {
      // Keep the plan's dose, unless one is timed and the other is not.
      const { sets, reps, restSeconds } = day.exercises[at];
      const same = /second/.test(reps) === /second/.test(planned.reps);
      this.planService.put(this.selectedDay, same ? { ...planned, sets, reps, restSeconds } : planned, at);
    } else {
      this.planService.put(this.selectedDay, planned);
    }
    this.picking = null;
    this.showExercise(planned);
  }

  remove(index: number): void {
    this.picking = null;
    this.planService.remove(this.selectedDay, index);
  }

  selectDay(index: number, plan: Plan): void {
    this.picking = null;
    this.selectedDay = Math.min(index, plan.days.length - 1);
    this.showDay(plan.days[this.selectedDay]);
  }

  showDay(day: PlanDay): void {
    const targets = day.exercises.map(exercise => this.targetOf(exercise));
    this.regions = [...new Set(targets.filter(Boolean).flatMap(regionsFor))];
    this.move = 'idle';
    this.load = 'none';
    this.yaw = 0.4;
  }

  showExercise(planned: PlannedExercise): void {
    this.regions = regionsFor(this.targetOf(planned));
    const shown = this.exerciseService.find(planned.id);
    this.move = shown?.move ?? 'idle';
    this.load = shown?.load ?? 'none';
    this.yaw = null;
  }

  nameOf(planned: PlannedExercise): string {
    return findLibraryExercise(planned.id)?.name ?? this.exerciseService.find(planned.id)?.name ?? planned.id;
  }

  doneCount(day: PlanDay): number {
    return day.exercises.filter(exercise => exercise.done).length;
  }

  startRest(seconds: number): void {
    this.skipRest();
    this.restTotal = Math.max(1, seconds);
    this.restLeft = seconds;
    const endsAt = Date.now() + seconds * 1000;
    // Measured against the clock, so a throttled background tab stays accurate.
    this.restTimer = window.setInterval(() => {
      this.restLeft = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (this.restLeft > 0) return;
      this.skipRest();
      navigator.vibrate?.([180, 90, 180]);
    }, 250);
  }

  skipRest(): void {
    window.clearInterval(this.restTimer);
    this.restLeft = 0;
  }

  clock(seconds: number): string {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  trackByIndex(index: number): number {
    return index;
  }

  private targetOf(planned: PlannedExercise): string {
    return findLibraryExercise(planned.id)?.target ?? this.exerciseService.find(planned.id)?.target ?? '';
  }

  private canUse(exercise: Exercise, gear: Gear[]): boolean {
    const needed = gearFor(exercise.equipment);
    if (needed) return needed === 'body weight' || gear.includes(needed);
    return FULL_GYM.every(item => gear.includes(item));
  }

  private focusPicker(): void {
    setTimeout(() => document.getElementById('plan-pick')?.focus());
  }

  private fill(plan: Plan): void {
    this.goal.setValue(plan.request.goal);
    this.stated = readPlanDetails(plan.request.goal);
    this.days = plan.request.days;
    this.minutes = plan.request.minutes;
    this.gear = new Set(plan.request.gear);
    // Open the first day that still has something left to do.
    const next = plan.days.findIndex(day => this.doneCount(day) < day.exercises.length);
    this.selectDay(Math.max(0, next), plan);
  }
}
