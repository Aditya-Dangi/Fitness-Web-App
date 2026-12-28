import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { muscleLabel } from '../../../core/data/muscles';
import { Exercise } from '../../../core/models/exercise.model';
import { ExerciseFigureComponent } from '../exercise-figure/exercise-figure.component';

@Component({
  selector: 'app-exercise-card',
  standalone: true,
  imports: [RouterLink, ExerciseFigureComponent],
  templateUrl: './exercise-card.component.html',
  styleUrls: ['./exercise-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExerciseCardComponent {
  @Input() exercise!: Exercise;

  get muscle(): string {
    return muscleLabel(this.exercise.target);
  }
}
