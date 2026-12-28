import { Component, OnDestroy, OnInit } from '@angular/core';
import { AsyncPipe, NgIf, ViewportScroller } from '@angular/common';
import { ActivatedRoute, ParamMap } from '@angular/router';
import { BehaviorSubject, Observable, Subject, combineLatest } from 'rxjs';
import { distinctUntilChanged, map, takeUntil } from 'rxjs/operators';
import { Load, MoveId } from '../../core/body/moves';
import {
  BODY_PARTS,
  EQUIPMENT,
  describeQuery,
  findMuscle,
  queryMuscle,
  queryRegions,
  regionsFor,
  secondaryRegions,
} from '../../core/data/muscles';
import { readIntent } from '../../core/logic/search-intent';
import { Exercise, ExerciseQuery } from '../../core/models/exercise.model';
import { ExerciseService } from '../../core/services/exercise.service';
import { scrollBehavior } from '../../core/util/motion';
import { BodyCanvasComponent } from '../../shared/components/body-canvas/body-canvas.component';
import { HeroBannerComponent } from './components/hero-banner/hero-banner.component';
import { SearchExercisesComponent } from './components/search-exercises/search-exercises.component';
import { ExercisesListComponent } from './components/exercises-list/exercises-list.component';
import { RepScrollComponent } from './components/rep-scroll/rep-scroll.component';
import { PlanPromptComponent } from './components/plan-prompt/plan-prompt.component';

interface FigureState {
  primary: string[];
  secondary: string[];
  move: MoveId;
  load: Load;
  yaw: number | null;
  caption: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    AsyncPipe,
    NgIf,
    BodyCanvasComponent,
    HeroBannerComponent,
    SearchExercisesComponent,
    ExercisesListComponent,
    RepScrollComponent,
    PlanPromptComponent,
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent implements OnInit, OnDestroy {
  /** The exercise card under the pointer, previewed on the figure. */
  readonly preview$ = new BehaviorSubject<Exercise | null>(null);

  readonly figure$: Observable<FigureState> = combineLatest([
    this.exerciseService.query$,
    this.exerciseService.exercises$,
    this.preview$,
  ]).pipe(
    map(([query, results, preview]) => {
      if (preview) return this.showExercise(preview);
      // A named exercise is shown by its best match.
      const best = query.name || query.meaning ? results?.[0] : undefined;
      return best ? { ...this.showExercise(best), caption: describeQuery(query) } : this.showQuery(query);
    })
  );

  private readonly destroy$ = new Subject<void>();

  constructor(
    private exerciseService: ExerciseService,
    private route: ActivatedRoute,
    private scroller: ViewportScroller
  ) {}

  ngOnInit(): void {
    // Keep anchored sections clear of the sticky header.
    this.scroller.setOffset([0, 84]);

    this.route.queryParamMap
      .pipe(
        distinctUntilChanged((a, b) => this.paramKey(a) === this.paramKey(b)),
        takeUntil(this.destroy$)
      )
      .subscribe(params => {
        const query = this.readParams(params);
        if (query) this.exerciseService.search(query);
        // Coming back from an exercise keeps the previous results.
        else if (!this.exerciseService.exercises$.value && !this.exerciseService.loading$.value) {
          this.exerciseService.search({ target: 'quads' });
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  pickMuscle(target: string): void {
    const { equipment } = this.exerciseService.query$.value;
    this.exerciseService.search({ target, equipment });
    // Wait for the filters to redraw, because their height decides where the results start.
    setTimeout(() =>
      document.getElementById('results')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
    );
  }

  private paramKey(params: ParamMap): string {
    return ['muscle', 'part', 'q', 'gear'].map(key => params.get(key) ?? '').join('|');
  }

  /** Links into the page: ?muscle=quads, ?part=back, ?q=goblet squat, ?gear=dumbbell. */
  private readParams(params: ParamMap): ExerciseQuery | null {
    const muscle = findMuscle(params.get('muscle') ?? undefined);
    const part = params.get('part');
    const text = params.get('q');
    const equipment = EQUIPMENT.find(item => item.id === params.get('gear'))?.id;
    if (text) return { ...readIntent(text), ...(equipment ? { equipment } : {}) };
    if (muscle) return { target: muscle.target, equipment };
    if (part) return { bodyPart: BODY_PARTS.find(item => item.id === part)?.id, equipment };
    return equipment ? { equipment } : null;
  }

  private showQuery(query: ExerciseQuery): FigureState {
    const muscle = queryMuscle(query);
    return {
      primary: queryRegions(query),
      secondary: [],
      move: muscle?.move ?? 'idle',
      load: muscle?.load ?? 'none',
      yaw: muscle?.yaw ?? 0.4,
      caption: describeQuery(query),
    };
  }

  private showExercise(exercise: Exercise): FigureState {
    return {
      primary: regionsFor(exercise.target),
      secondary: secondaryRegions(exercise),
      move: exercise.move,
      load: exercise.load,
      yaw: null,
      caption: exercise.name,
    };
  }
}
