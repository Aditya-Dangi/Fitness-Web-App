import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  DEFAULT_TIME,
  PLACES,
  Place,
  hasProgress,
  isDone,
  minutesOf,
  planExercise,
  starters,
} from '../../../../core/logic/workouts';
import { Exercise } from '../../../../core/models/exercise.model';
import { PlannedExercise } from '../../../../core/models/plan.model';
import { Workout } from '../../../../core/models/schedule.model';
import { ExerciseService } from '../../../../core/services/exercise.service';
import { PlanService } from '../../../../core/services/plan.service';
import { ScheduleService } from '../../../../core/services/schedule.service';
import { Day, isDay, longDay, weekdayName } from '../../../../core/util/dates';
import { ExerciseFigureComponent } from '../../../../shared/components/exercise-figure/exercise-figure.component';
import { ExercisePickerComponent } from '../../../../shared/components/exercise-picker/exercise-picker.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';

/** Everything about one day: its workout, or ways to start one. */
@Component({
  selector: 'app-day-editor',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink, ExerciseFigureComponent, ExercisePickerComponent, IconComponent],
  templateUrl: './day-editor.component.html',
  styleUrls: ['./day-editor.component.scss'],
})
export class DayEditorComponent implements OnInit, OnChanges {
  @Input() day!: Day;
  @Input() workout: Workout | null = null;
  /** Asks the page to show another day. */
  @Output() go = new EventEmitter<Day>();
  @ViewChild(ExercisePickerComponent) private picker?: ExercisePickerComponent;

  readonly places = PLACES;
  readonly rests = [15, 30, 45, 60, 75, 90, 120, 150, 180];
  readonly isDone = isDone;
  readonly minutesOf = minutesOf;

  place: Place = this.scheduleService.place;
  starters: Workout[] = [];
  target = '';

  constructor(
    readonly scheduleService: ScheduleService,
    private exerciseService: ExerciseService,
    private planService: PlanService
  ) {}

  get title(): string {
    return longDay(this.day);
  }

  get weekday(): string {
    return weekdayName(this.day);
  }

  get canRepeat(): boolean {
    return this.scheduleService.repeatDays(this.day).length > 0;
  }

  ngOnInit(): void {
    this.setPlace(this.place);
    this.exerciseService.catalogue$.subscribe({ error: () => undefined });
  }

  ngOnChanges({ day }: SimpleChanges): void {
    if (!day) return;
    this.picker?.clear();
    this.target = '';
  }

  find(planned: PlannedExercise): Exercise | undefined {
    return this.exerciseService.find(planned.id);
  }

  setPlace(place: Place): void {
    this.place = place;
    this.scheduleService.place = place;
    this.starters = starters(place, this.planService.plan$.value);
  }

  start(workout: Workout): void {
    this.scheduleService.save(this.day, workout);
  }

  startEmpty(): void {
    this.start({ name: 'My workout', time: DEFAULT_TIME, exercises: [], note: '' });
    setTimeout(() => document.getElementById('add-exercise')?.focus());
  }

  edit(change: Partial<Workout>): void {
    if (this.workout) this.scheduleService.save(this.day, { ...this.workout, ...change });
  }

  editExercise(index: number, change: Partial<PlannedExercise>): void {
    this.edit({
      exercises: this.workout?.exercises.map((e, i) => (i === index ? { ...e, ...change } : e)) ?? [],
    });
  }

  setSets(index: number, input: HTMLInputElement): void {
    const sets = Math.min(20, Math.max(1, Math.round(Number(input.value)) || 1));
    input.value = String(sets);
    this.editExercise(index, { sets });
  }

  setReps(index: number, input: HTMLInputElement): void {
    const reps = input.value.trim() || this.workout?.exercises[index].reps || '10';
    input.value = reps;
    this.editExercise(index, { reps });
  }

  shift(index: number, by: number): void {
    const exercises = [...(this.workout?.exercises ?? [])];
    const [moved] = exercises.splice(index, 1);
    exercises.splice(index + by, 0, moved);
    this.edit({ exercises });
  }

  removeExercise(index: number): void {
    this.edit({ exercises: this.workout?.exercises.filter((_, i) => i !== index) ?? [] });
  }

  finishAll(): void {
    if (!this.workout) return;
    const done = !isDone(this.workout);
    this.edit({ exercises: this.workout.exercises.map(e => ({ ...e, done })) });
  }

  add(exercise: Exercise): void {
    this.scheduleService.addExercise(this.day, planExercise(exercise));
  }

  send(how: 'move' | 'copy'): void {
    if (!isDay(this.target) || this.target === this.day) return;
    this.scheduleService[how](this.day, this.target);
    this.go.emit(this.target);
  }

  get started(): boolean {
    return !!this.workout && hasProgress(this.workout);
  }

  trackByIndex(index: number): number {
    return index;
  }
}
