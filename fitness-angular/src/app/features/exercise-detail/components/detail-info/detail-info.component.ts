import { Component, Input, NgZone, OnChanges, OnDestroy } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Load, MoveId } from '../../../../core/body/moves';
import { CoachExerciseId, coachFor } from '../../../../core/coach/coach-exercises';
import {
  muscleLabel,
  regionsFor,
  secondaryRegions,
} from '../../../../core/data/muscles';
import { Exercise } from '../../../../core/models/exercise.model';
import { BodyCanvasComponent } from '../../../../shared/components/body-canvas/body-canvas.component';
import { VideoPlayerComponent } from '../../../../shared/components/video-player/video-player.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-detail-info',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink, BodyCanvasComponent, VideoPlayerComponent, IconComponent],
  templateUrl: './detail-info.component.html',
  styleUrls: ['./detail-info.component.scss'],
})
export class DetailInfoComponent implements OnChanges, OnDestroy {
  @Input() exercise!: Exercise;

  readonly muscleLabel = muscleLabel;
  readonly canSpeak = 'speechSynthesis' in window;

  primary: string[] = [];
  secondary: string[] = [];
  move: MoveId = 'idle';
  load: Load = 'none';
  coachId: CoachExerciseId | null = null;
  videoSearch = '';

  /** The step being read aloud, or null. */
  speaking: number | null = null;

  constructor(private zone: NgZone) {}

  ngOnChanges(): void {
    this.stop();
    this.primary = regionsFor(this.exercise.target);
    this.secondary = secondaryRegions(this.exercise);
    this.move = this.exercise.move;
    this.load = this.exercise.load;
    this.coachId = coachFor(this.move)?.id ?? null;
    const words = encodeURIComponent(`${this.exercise.name} exercise form`);
    this.videoSearch = `https://www.youtube.com/results?search_query=${words}`;
  }

  ngOnDestroy(): void {
    this.stop();
  }

  toggleGuide(): void {
    if (this.speaking === null) this.speak(0);
    else this.stop();
  }

  speak(index: number): void {
    const steps = this.exercise.steps;
    this.stop();
    if (!this.canSpeak || index >= steps.length) return;

    this.speaking = index;
    const utterance = new SpeechSynthesisUtterance(steps[index]);
    utterance.lang = 'en-US';
    utterance.rate = 0.95;
    utterance.onend = () =>
      this.zone.run(() => {
        // Cancelling also fires `end`; only carry on if this step is still current.
        if (this.speaking === index) this.speak(index + 1);
      });
    utterance.onerror = () =>
      this.zone.run(() => {
        if (this.speaking === index) this.speaking = null;
      });
    speechSynthesis.speak(utterance);
  }

  private stop(): void {
    this.speaking = null;
    if (this.canSpeak) speechSynthesis.cancel();
  }
}
