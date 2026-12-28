import { Component, EventEmitter, Output } from '@angular/core';
import { AsyncPipe, NgFor, NgIf, PercentPipe } from '@angular/common';
import { MeaningSearch } from '../../../../core/ai/meaning-search';
import { ExerciseService } from '../../../../core/services/exercise.service';
import { describeQuery } from '../../../../core/data/muscles';
import { Exercise } from '../../../../core/models/exercise.model';
import { ExerciseCardComponent } from '../../../../shared/components/exercise-card/exercise-card.component';

@Component({
  selector: 'app-exercises-list',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, PercentPipe, ExerciseCardComponent],
  templateUrl: './exercises-list.component.html',
  styleUrls: ['./exercises-list.component.scss'],
})
export class ExercisesListComponent {
  /** The exercise being pointed at, or null when none is. */
  @Output() preview = new EventEmitter<Exercise | null>();

  readonly placeholders = Array.from({ length: 6 }, (_, i) => i);
  readonly describeQuery = describeQuery;

  constructor(readonly exerciseService: ExerciseService, readonly meaning: MeaningSearch) {}

  trackById(_: number, exercise: Exercise): string {
    return exercise.id;
  }
}
