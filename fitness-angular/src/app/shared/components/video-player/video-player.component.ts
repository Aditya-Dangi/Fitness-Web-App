import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';
import { NgIf } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ExerciseVideo } from '../../../core/models/exercise.model';
import { IconComponent } from '../icon/icon.component';

/** A YouTube video that contacts YouTube's player only once it is played. */
@Component({
  selector: 'app-video-player',
  standalone: true,
  imports: [NgIf, IconComponent],
  templateUrl: './video-player.component.html',
  styleUrls: ['./video-player.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoPlayerComponent implements OnChanges {
  @Input() video!: ExerciseVideo;
  playing: SafeResourceUrl | null = null;

  constructor(private sanitizer: DomSanitizer) {}

  ngOnChanges(): void {
    this.playing = null;
  }

  get poster(): string {
    return `https://i.ytimg.com/vi/${this.video.id}/hqdefault.jpg`;
  }

  get link(): string {
    return `https://www.youtube.com/watch?v=${this.video.id}`;
  }

  play(): void {
    // The id goes into a trusted URL, so accept only what YouTube ids can contain.
    if (!/^[\w-]{6,20}$/.test(this.video.id)) return;
    this.playing = this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube-nocookie.com/embed/${this.video.id}?autoplay=1&rel=0`
    );
  }
}
