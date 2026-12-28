import { Component, Input } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { muscleLabel } from '../../../../core/data/muscles';
import { Exercise } from '../../../../core/models/exercise.model';
import { ExerciseCardComponent } from '../../../../shared/components/exercise-card/exercise-card.component';

@Component({
  selector: 'app-similar-exercises',
  standalone: true,
  imports: [NgIf, NgFor, ExerciseCardComponent],
  templateUrl: './similar-exercises.component.html',
  styleUrls: ['./similar-exercises.component.scss'],
})
export class SimilarExercisesComponent {
  @Input() exercise!: Exercise;
  @Input() targetExercises: Exercise[] = [];
  @Input() equipmentExercises: Exercise[] = [];

  readonly muscleLabel = muscleLabel;
}
