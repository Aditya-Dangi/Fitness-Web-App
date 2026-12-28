import { Component, Input } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { ExerciseVideo } from '../../../../core/models/exercise.model';
import { VideoPlayerComponent } from '../../../../shared/components/video-player/video-player.component';

@Component({
  selector: 'app-exercise-videos',
  standalone: true,
  imports: [NgIf, NgFor, VideoPlayerComponent],
  templateUrl: './exercise-videos.component.html',
  styleUrls: ['./exercise-videos.component.scss'],
})
export class ExerciseVideosComponent {
  @Input() videos: ExerciseVideo[] = [];
}
