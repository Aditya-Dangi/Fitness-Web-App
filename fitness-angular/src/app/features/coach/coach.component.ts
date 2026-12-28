import { Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { DecimalPipe, NgFor, NgIf } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { MOVES } from '../../core/body/moves';
import { COACH_EXERCISES, COACH_GROUPS, CoachExercise, Landmark } from '../../core/coach/coach-exercises';
import { CoachFrame, RepCounter } from '../../core/coach/rep-counter';
import { BodyMirror } from '../../core/coach/mirror';
import { PoseDetector, PoseService } from '../../core/coach/pose.service';
import { BodyCanvasComponent } from '../../shared/components/body-canvas/body-canvas.component';
import { IconComponent } from '../../shared/components/icon/icon.component';

type Stage = 'setup' | 'loading' | 'live' | 'done';

/** Pairs of MediaPipe landmarks joined by a line. */
const BONES: Array<[number, number]> = [
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15], [12, 14], [14, 16],
  [23, 25], [25, 27], [24, 26], [26, 28],
  [27, 31], [28, 32],
];

@Component({
  selector: 'app-coach',
  standalone: true,
  imports: [DecimalPipe, NgFor, NgIf, BodyCanvasComponent, IconComponent],
  templateUrl: './coach.component.html',
  styleUrls: ['./coach.component.scss'],
})
export class CoachComponent implements OnInit, OnDestroy {
  @ViewChild('video') private videoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('overlay') private overlayRef!: ElementRef<HTMLCanvasElement>;

  /** The figure that copies the visitor; present only while the camera runs. */
  @ViewChild('twin') private twin?: BodyCanvasComponent;

  readonly groups = COACH_GROUPS.map(name => ({
    name,
    exercises: COACH_EXERCISES.filter(({ group }) => group === name),
  }));
  exercise: CoachExercise = COACH_EXERCISES[0];
  stage: Stage = 'setup';
  error = '';
  voice = true;

  frame: CoachFrame | null = null;
  averageTempo: number | null = null;

  private counter: RepCounter | null = null;
  private body = new BodyMirror();
  private stream: MediaStream | null = null;
  private animation = 0;
  private lastVideoTime = -1;
  private lastSpoken = '';
  private lastSpokenAt = 0;
  private destroyed = false;

  constructor(private route: ActivatedRoute, private poseService: PoseService, private zone: NgZone) {}

  /** The camera angle that shows the demonstration best. */
  get yaw(): number {
    return MOVES[this.exercise.moves[0]].yaw ?? 0.75;
  }

  get stretch(): string {
    return `${Math.round(68 + (this.frame?.depth ?? 0) * 57)}%`;
  }

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('exercise');
    this.exercise = COACH_EXERCISES.find(item => item.id === id) ?? this.exercise;
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.release();
  }

  choose(exercise: CoachExercise): void {
    this.exercise = exercise;
    if (this.stage === 'done') this.stage = 'setup';
  }

  async start(): Promise<void> {
    this.error = '';
    this.stage = 'loading';
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new DOMException('Camera is not available', 'NotSupportedError');
      }
      // Ask for the camera first, so the prompt follows the click directly.
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      const detector = await this.poseService.load();
      if (this.destroyed) {
        this.release();
        return;
      }
      const video = this.videoRef.nativeElement;
      video.srcObject = this.stream;
      await video.play();

      this.counter = new RepCounter(this.exercise);
      this.body = new BodyMirror();
      this.frame = null;
      this.lastVideoTime = -1;
      this.lastSpoken = '';
      this.stage = 'live';
      this.zone.runOutsideAngular(() => this.watch(detector));
    } catch (error) {
      this.release();
      this.stage = 'setup';
      this.error = this.explain(error);
    }
  }

  finish(): void {
    this.averageTempo = this.counter?.averageTempo ?? null;
    this.release();
    this.stage = 'done';
  }

  toggleVoice(): void {
    this.voice = !this.voice;
    if (!this.voice && 'speechSynthesis' in window) speechSynthesis.cancel();
  }

  private watch(detector: PoseDetector): void {
    const video = this.videoRef.nativeElement;
    const step = (): void => {
      if (this.stage !== 'live' || this.destroyed) return;
      this.animation = requestAnimationFrame(step);
      if (video.readyState < 2 || video.currentTime === this.lastVideoTime) return;
      this.lastVideoTime = video.currentTime;

      const now = performance.now();
      const result = detector.detectForVideo(video, now);
      const points = result.landmarks[0] ?? [];
      // Angles come from the 3D points; confidence is read from the image points.
      const world = (result.worldLandmarks[0] ?? []).map((point, i) => ({
        ...point,
        visibility: points[i]?.visibility ?? point.visibility,
      }));
      this.twin?.mirror(this.body.update(world));
      const next = this.counter?.update(world, now);
      if (!next) return;
      this.draw(points, next);
      this.speak(next, now);
      if (this.changed(next)) this.zone.run(() => (this.frame = next));
    };
    this.animation = requestAnimationFrame(step);
  }

  private changed(next: CoachFrame): boolean {
    const last = this.frame;
    return (
      !last ||
      last.reps !== next.reps ||
      last.short !== next.short ||
      last.cue !== next.cue ||
      last.good !== next.good ||
      last.tracked !== next.tracked ||
      Math.abs(last.depth - next.depth) > 0.015
    );
  }

  /** Counts aloud, and repeats a correction at most every few seconds. */
  private speak(frame: CoachFrame, now: number): void {
    if (!this.voice || !('speechSynthesis' in window) || !frame.tracked) return;
    const correction = !frame.good && frame.cue ? frame.cue : '';
    let text = '';
    if (frame.counted) text = correction ? `${frame.reps}. ${correction}` : String(frame.reps);
    else if (correction && (correction !== this.lastSpoken || now - this.lastSpokenAt > 6000)) text = correction;
    if (!text || (!frame.counted && now - this.lastSpokenAt < 2500)) return;

    this.lastSpoken = correction;
    this.lastSpokenAt = now;
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 1.1;
    speechSynthesis.speak(utterance);
  }

  private draw(points: Landmark[], frame: CoachFrame): void {
    const video = this.videoRef.nativeElement;
    const canvas = this.overlayRef.nativeElement;
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
    const context = canvas.getContext('2d');
    if (!context) return;
    const { width, height } = canvas;
    context.clearRect(0, 0, width, height);
    if (!points.length) return;

    const visible = (index: number): boolean => (points[index]?.visibility ?? 0) > 0.4;
    const unit = height / 720;
    const working = new Set(this.exercise.joint.flatMap(index => [index, index + 1]));
    context.lineCap = 'round';
    const accent = getComputedStyle(canvas).getPropertyValue('--live').trim();

    for (const [a, b] of BONES) {
      if (!visible(a) || !visible(b)) continue;
      const active = working.has(a) && working.has(b) && (a - b) % 2 === 0;
      context.lineWidth = (active ? 7 + frame.depth * 9 : 4) * unit;
      context.strokeStyle = active ? accent : 'rgba(255, 255, 255, 0.85)';
      context.beginPath();
      context.moveTo(points[a].x * width, points[a].y * height);
      context.lineTo(points[b].x * width, points[b].y * height);
      context.stroke();
    }
    context.fillStyle = '#ffffff';
    for (const index of new Set(BONES.flat())) {
      if (!visible(index)) continue;
      context.beginPath();
      context.arc(points[index].x * width, points[index].y * height, 5.5 * unit, 0, Math.PI * 2);
      context.fill();
    }
  }

  private release(): void {
    cancelAnimationFrame(this.animation);
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
    if (this.videoRef) this.videoRef.nativeElement.srcObject = null;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  private explain(error: unknown): string {
    const name = error instanceof DOMException ? error.name : '';
    switch (name) {
      case 'NotAllowedError':
        return 'The camera is blocked. Allow it for this site in your browser, then start again.';
      case 'NotFoundError':
        return 'No camera was found. Connect one, or open this page on your phone.';
      case 'NotReadableError':
        return 'Another app is using the camera. Close it, then start again.';
      case 'NotSupportedError':
        return 'This browser cannot open the camera here. Use a current browser on a secure (https) address.';
      default:
        return 'The pose model did not load. Check your connection and start again.';
    }
  }
}
