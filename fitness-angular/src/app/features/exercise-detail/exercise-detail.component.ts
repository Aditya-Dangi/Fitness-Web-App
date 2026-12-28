import { Component, OnInit, OnDestroy } from '@angular/core';
import { NgIf } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, Subject } from 'rxjs';
import { catchError, switchMap, takeUntil } from 'rxjs/operators';
import { ExerciseService } from '../../core/services/exercise.service';
import { Exercise } from '../../core/models/exercise.model';
import { DetailInfoComponent } from './components/detail-info/detail-info.component';
import { ExerciseVideosComponent } from './components/exercise-videos/exercise-videos.component';
import { SimilarExercisesComponent } from './components/similar-exercises/similar-exercises.component';

@Component({
  selector: 'app-exercise-detail',
  standalone: true,
  imports: [
    NgIf,
    RouterLink,
    DetailInfoComponent,
    ExerciseVideosComponent,
    SimilarExercisesComponent,
  ],
  templateUrl: './exercise-detail.component.html',
  styleUrls: ['./exercise-detail.component.scss'],
})
export class ExerciseDetailComponent implements OnInit, OnDestroy {
  exercise: Exercise | null = null;
  targetExercises: Exercise[] = [];
  equipmentExercises: Exercise[] = [];
  error: string | null = null;

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private title: Title,
    private exerciseService: ExerciseService
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap(params => {
          this.error = null;
          this.exercise = null;
          this.targetExercises = [];
          this.equipmentExercises = [];
          return this.exerciseService.getExerciseById(params.get('id') ?? '').pipe(
            // Caught here so that opening another exercise still works after an error.
            catchError(() => {
              this.error = 'This exercise did not load. Check your connection and try again.';
              return EMPTY;
            })
          );
        }),
        switchMap(exercise => {
          if (!exercise) {
            this.error = 'There is no exercise at this address. It may have been renamed.';
            return EMPTY;
          }
          this.exercise = exercise;
          this.title.setTitle(`${exercise.name} | FitApp`);
          return this.exerciseService.getSimilar(exercise);
        }),
        takeUntil(this.destroy$)
      )
      .subscribe(({ target, equipment }) => {
        this.targetExercises = target;
        this.equipmentExercises = equipment;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
