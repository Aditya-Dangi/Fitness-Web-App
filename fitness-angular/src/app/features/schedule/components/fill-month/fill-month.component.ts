import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { DEFAULT_TIME, PLACES, Place, SPLITS, SplitId, splitDays } from '../../../../core/logic/workouts';
import { PlanDay } from '../../../../core/models/plan.model';
import { PlanService } from '../../../../core/services/plan.service';
import { ScheduleService } from '../../../../core/services/schedule.service';
import { Day, daysOfMonth, fromDay, monthName, today, weekdayOf } from '../../../../core/util/dates';
import { IconComponent } from '../../../../shared/components/icon/icon.component';

type Routine = SplitId | 'plan';

/** With fewer days than this left, a new routine starts next month. */
const TOO_LATE = 7;

const GOALS = [
  { label: 'Build muscle', text: 'build muscle' },
  { label: 'Get stronger', text: 'get stronger' },
  { label: 'Lose fat', text: 'lose fat' },
  { label: 'Stay fit', text: '' },
];

/** Suggested weekdays for a plan with this many sessions. */
const SPREAD: Record<number, number[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
  6: [0, 1, 2, 3, 4, 5],
};

/** Puts a routine on chosen weekdays of a month. */
@Component({
  selector: 'app-fill-month',
  standalone: true,
  imports: [NgFor, NgIf, IconComponent],
  templateUrl: './fill-month.component.html',
  styleUrls: ['./fill-month.component.scss'],
})
export class FillMonthComponent {
  /** Any day of the month on show. */
  @Input() month!: Day;
  /** The first day that got a workout. */
  @Output() filled = new EventEmitter<Day>();
  @ViewChild('dialog') private dialog!: ElementRef<HTMLDialogElement>;

  readonly goals = GOALS;
  readonly places = PLACES;
  readonly weekdayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  routines: Array<{ id: Routine; label: string }> = [];
  routine: Routine = 'full';
  goal = GOALS[0];
  place: Place = 'gym';
  weekdays = new Set<number>(SPREAD[3]);
  time = DEFAULT_TIME;
  /** The routine used last, offered again next time. */
  private last: Routine | null = null;
  replace = false;

  periods: Array<{ label: string; days: Day[] }> = [];
  period = 0;
  days: Day[] = [];
  /** Days that already have a workout. */
  taken = 0;

  constructor(private scheduleService: ScheduleService, private planService: PlanService) {}

  open(routine?: Routine): void {
    const plan = this.planService.plan$.value;
    this.routines = [...(plan ? [{ id: 'plan' as const, label: 'My week plan' }] : []), ...SPLITS];
    this.place = this.scheduleService.place;
    this.replace = false;
    this.periods = this.findPeriods();
    this.period = this.periods.length > 1 && this.periods[0].days.length < TOO_LATE ? 1 : 0;
    const wanted = routine ?? this.last ?? 'plan';
    this.chooseRoutine(wanted === 'plan' && !plan ? 'full' : wanted);
    this.dialog.nativeElement.showModal();
  }

  close(): void {
    this.dialog.nativeElement.close();
  }

  /** A click on the dialog element itself is a click on its backdrop. */
  onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog.nativeElement) this.close();
  }

  chooseRoutine(routine: Routine): void {
    this.routine = routine;
    const planned = this.planService.plan$.value?.days.length ?? 3;
    const weekdays = SPLITS.find(split => split.id === routine)?.weekdays ?? SPREAD[Math.min(6, planned)];
    this.weekdays = new Set(weekdays);
    this.count();
  }

  toggleWeekday(index: number): void {
    if (!this.weekdays.delete(index)) this.weekdays.add(index);
    this.count();
  }

  choosePeriod(index: number): void {
    this.period = index;
    this.count();
  }

  count(): void {
    const schedule = this.scheduleService.schedule$.value;
    const wanted = this.periods[this.period].days.filter(day => this.weekdays.has(weekdayOf(day)));
    this.taken = wanted.filter(day => schedule[day]).length;
    this.days = this.replace ? wanted : wanted.filter(day => !schedule[day]);
  }

  fill(): void {
    const routine: PlanDay[] =
      this.routine === 'plan'
        ? this.planService.plan$.value?.days ?? []
        : splitDays(this.routine, this.place, this.goal.text);
    this.last = this.routine;
    this.scheduleService.place = this.place;
    if (this.scheduleService.fill(this.days, routine, this.time)) this.filled.emit(this.days[0]);
    this.close();
  }

  /** What is left of the month on show, and the month after it. */
  private findPeriods(): Array<{ label: string; days: Day[] }> {
    const now = today();
    const shown = fromDay(this.month > now ? this.month : now);
    return [0, 1].map(offset => {
      const all = daysOfMonth(shown.getFullYear(), shown.getMonth() + offset);
      const days = all.filter(day => day >= now);
      return { label: days.length < all.length ? `Rest of ${monthName(all[0])}` : monthName(all[0]), days };
    });
  }
}
