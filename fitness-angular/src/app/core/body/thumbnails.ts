import { Injectable, NgZone } from '@angular/core';
import { ThemeService } from '../services/theme.service';
import { prefersReducedMotion } from '../util/motion';
import { readFigureColors } from './figure-colors';
import { loopPhase } from './moves';
import { BodyRenderer, Shot } from './renderer';

const SIZE = 400;
/** Milliseconds of each frame that small figures may use. */
const BUDGET = 6;
/** Where a rep is paused when motion is off, as part of its working half. */
const STILL_PHASE = 0.8;

interface Entry {
  canvas: HTMLCanvasElement;
  shot: Omit<Shot, 'phase'>;
  since: number;
  visible: boolean;
}

/**
 * Animates any number of small figures with a single WebGL context, because
 * browsers allow only a few. Visible ones take turns within a time budget.
 */
@Injectable({ providedIn: 'root' })
export class Thumbnails {
  private readonly entries = new Map<HTMLCanvasElement, Entry>();
  private readonly still = prefersReducedMotion();
  private queue: Entry[] = [];
  private renderer: BodyRenderer | null = null;
  private surface: HTMLCanvasElement | null = null;
  private failed = false;
  private animation = 0;

  private readonly observer = new IntersectionObserver(
    changes => {
      for (const { target, isIntersecting } of changes) {
        const entry = this.entries.get(target as HTMLCanvasElement);
        if (!entry || entry.visible === isIntersecting) continue;
        entry.visible = isIntersecting;
        // Newcomers go first, so a card is never blank for long.
        if (isIntersecting) this.queue.unshift(entry);
        else this.queue = this.queue.filter(item => item !== entry);
      }
      this.run();
    },
    { rootMargin: '80px' }
  );

  constructor(private zone: NgZone, theme: ThemeService) {
    theme.theme$.subscribe(() => {
      this.renderer?.setColors(readFigureColors(document.body));
      this.queue = [...this.entries.values()].filter(entry => entry.visible);
      this.run();
    });
  }

  /** Shows an exercise on a canvas; false when the browser has no WebGL. */
  show(canvas: HTMLCanvasElement, shot: Omit<Shot, 'phase'>): boolean {
    if (!this.prepare()) return false;
    const known = this.entries.get(canvas);
    if (known) {
      known.shot = shot;
      if (known.visible && !this.queue.includes(known)) this.queue.unshift(known);
      this.run();
    } else {
      this.entries.set(canvas, { canvas, shot, since: performance.now(), visible: false });
      this.observer.observe(canvas);
    }
    return true;
  }

  remove(canvas: HTMLCanvasElement): void {
    this.observer.unobserve(canvas);
    this.entries.delete(canvas);
    this.queue = this.queue.filter(entry => entry.canvas !== canvas);
  }

  private prepare(): boolean {
    if (this.renderer || this.failed) return !this.failed;
    try {
      this.surface = document.createElement('canvas');
      this.renderer = new BodyRenderer(this.surface, true);
      this.renderer.resize(SIZE, SIZE, 1);
      this.renderer.setColors(readFigureColors(document.body));
    } catch {
      this.failed = true;
    }
    return !this.failed;
  }

  private run(): void {
    if (!this.animation && this.queue.length) {
      this.zone.runOutsideAngular(() => (this.animation = requestAnimationFrame(this.tick)));
    }
  }

  private readonly tick = (now: number): void => {
    this.animation = 0;
    const started = performance.now();
    for (let turns = this.queue.length; turns > 0; turns--) {
      const entry = this.queue.shift();
      if (!entry) break;
      this.draw(entry, now);
      if (!this.still) this.queue.push(entry);
      if (performance.now() - started > BUDGET) break;
    }
    this.run();
  };

  private draw({ canvas, shot, since }: Entry, now: number): void {
    const context = canvas.getContext('2d');
    if (!context || !this.renderer || !this.surface) return;
    const size = Math.min(SIZE, Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
    if (!size) return;
    if (canvas.width !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    const phase = this.still ? STILL_PHASE : loopPhase(shot.move, (now - since) / 1000);
    this.renderer.snapshot({ ...shot, phase });
    context.clearRect(0, 0, size, size);
    context.drawImage(this.surface, 0, 0, size, size);
  }
}
