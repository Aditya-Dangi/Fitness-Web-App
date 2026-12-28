import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { AsyncPipe, Location, NgFor, NgIf } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, of } from 'rxjs';
import { catchError, debounceTime, take, takeUntil } from 'rxjs/operators';
import { calendarFile } from '../../core/logic/calendar-file';
import { hasProgress, isDone, planExercise } from '../../core/logic/workouts';
import { Exercise } from '../../core/models/exercise.model';
import { Schedule, Workout } from '../../core/models/schedule.model';
import { ExerciseService } from '../../core/services/exercise.service';
import { ScheduleService } from '../../core/services/schedule.service';
import { Day, clockTime, daysOfMonth, fromDay, longDay, monthName, today, toDay, weekdayOf } from '../../core/util/dates';
import { scrollBehavior } from '../../core/util/motion';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { DayEditorComponent } from './components/day-editor/day-editor.component';
import { FillMonthComponent } from './components/fill-month/fill-month.component';

interface Cell {
  day: Day;
  date: number;
  workout: Workout | null;
  time: string;
  done: boolean;
  label: string;
}

const UNDO_MS = 9000;

@Component({
  selector: 'app-schedule',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, RouterLink, IconComponent, DayEditorComponent, FillMonthComponent],
  templateUrl: './schedule.component.html',
  styleUrls: ['./schedule.component.scss'],
})
export class ScheduleComponent implements OnInit, OnDestroy {
  @ViewChild(FillMonthComponent) private filler!: FillMonthComponent;

  readonly weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  readonly today = today();
  selected: Day = this.today;

  month = '';
  /** Empty cells before the 1st. */
  blanks: number[] = [];
  cells: Cell[] = [];
  planned = 0;
  finished = 0;
  upcoming: Day[] = [];
  /** The next workout to do, in whichever month it is. */
  next: Day | null = null;

  /** An exercise from its own page, waiting for a day. */
  adding: Exercise | null = null;

  dragged: Day | null = null;
  over: Day | null = null;

  private first = new Date();
  private readonly destroy$ = new Subject<void>();

  constructor(
    readonly scheduleService: ScheduleService,
    private exerciseService: ExerciseService,
    private route: ActivatedRoute,
    private location: Location
  ) {}

  ngOnInit(): void {
    this.showMonthOf(this.today);
    this.scheduleService.schedule$.pipe(takeUntil(this.destroy$)).subscribe(() => this.refresh());
    this.scheduleService.undo$
      .pipe(debounceTime(UNDO_MS), takeUntil(this.destroy$))
      .subscribe(message => message && this.scheduleService.dismissUndo());

    const params = this.route.snapshot.queryParamMap;
    const add = params.get('add');
    if (add) {
      this.exerciseService
        .getExerciseById(add)
        .pipe(catchError(() => of(undefined)), takeUntil(this.destroy$))
        .subscribe(exercise => (this.adding = exercise ?? null));
    }
    if (params.get('fill') === 'plan') setTimeout(() => this.filler.open('plan'));
    // Drop the request from the address, so a refresh does not repeat it.
    if (add || params.has('fill')) this.location.replaceState('/schedule');
  }

  ngOnDestroy(): void {
    this.scheduleService.dismissUndo();
    this.destroy$.next();
    this.destroy$.complete();
  }

  step(months: number): void {
    this.first = new Date(this.first.getFullYear(), this.first.getMonth() + months, 1);
    this.refresh();
  }

  showMonthOf(day: Day): void {
    const date = fromDay(day);
    this.first = new Date(date.getFullYear(), date.getMonth(), 1);
    this.refresh();
  }

  choose(day: Day): void {
    if (this.adding) {
      this.scheduleService.addExercise(day, planExercise(this.adding));
      this.adding = null;
    }
    this.go(day);
    // On a phone the editor is below the month.
    if (window.matchMedia('(max-width: 1020px)').matches) {
      setTimeout(() => document.getElementById('day')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }));
    }
  }

  /** Selects a day, turning to its month when needed. */
  go(day: Day): void {
    this.selected = day;
    if (toDay(this.first).slice(0, 7) !== day.slice(0, 7)) this.showMonthOf(day);
  }

  openFill(): void {
    this.filler.open();
  }

  clearRest(): void {
    this.scheduleService.clear(this.upcoming);
  }

  download(): void {
    const nameOf = (id: string): string => this.exerciseService.find(id)?.name ?? id;
    const { schedule$ } = this.scheduleService;
    // The names come from the catalogue; without it the file still has the ids.
    this.exerciseService.catalogue$
      .pipe(catchError(() => of(null)), take(1), takeUntil(this.destroy$))
      .subscribe(() => {
        const text = calendarFile(schedule$.value, this.upcoming, nameOf);
        const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `workouts-${toDay(this.first).slice(0, 7)}.ics`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url));
      });
  }

  startDrag(event: DragEvent, day: Day): void {
    this.dragged = day;
    if (!event.dataTransfer) return;
    event.dataTransfer.effectAllowed = 'copyMove';
    event.dataTransfer.setData('text/plain', day);
  }

  dragOver(event: DragEvent, day: Day): void {
    if (!this.dragged) return;
    event.preventDefault();
    this.over = day;
    if (event.dataTransfer) event.dataTransfer.dropEffect = event.ctrlKey || event.altKey ? 'copy' : 'move';
  }

  drop(event: DragEvent, day: Day): void {
    event.preventDefault();
    if (this.dragged && this.dragged !== day) {
      if (event.ctrlKey || event.altKey) this.scheduleService.copy(this.dragged, day);
      else this.scheduleService.move(this.dragged, day);
      this.selected = day;
    }
    this.endDrag();
  }

  endDrag(): void {
    this.dragged = null;
    this.over = null;
  }

  trackByDay(_: number, cell: Cell): Day {
    return cell.day;
  }

  private refresh(): void {
    const schedule: Schedule = this.scheduleService.schedule$.value;
    const days = daysOfMonth(this.first.getFullYear(), this.first.getMonth());
    this.next = Object.keys(schedule).filter(day => day >= this.today && !isDone(schedule[day])).sort()[0] ?? null;
    this.month = monthName(days[0]);
    this.blanks = Array.from({ length: weekdayOf(days[0]) }, (_, i) => i);
    this.cells = days.map((day, i) => {
      const workout = schedule[day] ?? null;
      const done = !!workout && isDone(workout);
      const time = workout ? clockTime(workout.time) : '';
      const what = workout ? `${workout.name} at ${time}${done ? ', done' : ''}` : 'nothing planned';
      return { day, date: i + 1, workout, time, done, label: `${longDay(day)}, ${what}` };
    });
    const workouts = this.cells.filter(cell => cell.workout);
    this.planned = workouts.length;
    this.finished = workouts.filter(cell => cell.done).length;
    this.upcoming = workouts
      .filter(({ day, workout }) => day >= this.today && workout && !hasProgress(workout))
      .map(cell => cell.day);
  }
}
