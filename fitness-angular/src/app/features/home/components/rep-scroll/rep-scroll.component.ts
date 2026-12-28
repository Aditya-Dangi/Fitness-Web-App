import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy } from '@angular/core';
import { NgFor } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Load, MoveId } from '../../../../core/body/moves';
import { BodyCanvasComponent } from '../../../../shared/components/body-canvas/body-canvas.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';

interface Rep {
  name: string;
  check: string;
  move: MoveId;
  load: Load;
  regions: string[];
  yaw: number;
}

/** Scrolling through this section performs three reps, one per movement. */
@Component({
  selector: 'app-rep-scroll',
  standalone: true,
  imports: [NgFor, RouterLink, BodyCanvasComponent, IconComponent],
  templateUrl: './rep-scroll.component.html',
  styleUrls: ['./rep-scroll.component.scss'],
})
export class RepScrollComponent implements AfterViewInit, OnDestroy {
  readonly reps: Rep[] = [
    {
      name: 'Squat',
      check: 'Counts when your thighs are level, and tells you if your chest drops.',
      move: 'squat',
      load: 'barbell',
      regions: ['quads', 'glutes'],
      yaw: 0.95,
    },
    {
      name: 'Shoulder press',
      check: 'Counts when your arms are straight, and notices if you lean back.',
      move: 'press',
      load: 'dumbbell',
      regions: ['delts', 'triceps'],
      yaw: 0.35,
    },
    {
      name: 'Biceps curl',
      check: 'Counts a full curl, and catches elbows that drift forward.',
      move: 'curl',
      load: 'dumbbell',
      regions: ['biceps', 'forearms'],
      yaw: 0.8,
    },
  ];

  current = 0;
  phase = 0;
  count = 0;

  private pending = 0;
  private readonly listeners = new AbortController();

  constructor(private host: ElementRef<HTMLElement>, private zone: NgZone) {}

  get stretch(): string {
    return `${Math.round(70 + this.phase * 55)}%`;
  }

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      const options = { passive: true, signal: this.listeners.signal };
      const schedule = (): void => {
        if (!this.pending) this.pending = requestAnimationFrame(() => this.measure());
      };
      window.addEventListener('scroll', schedule, options);
      window.addEventListener('resize', schedule, options);
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.pending);
    this.listeners.abort();
  }

  private measure(): void {
    this.pending = 0;
    const box = this.host.nativeElement.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) return;

    const progress = Math.min(1, Math.max(0, -box.top / (box.height - window.innerHeight)));
    const reps = progress * this.reps.length;
    const current = Math.min(this.reps.length - 1, Math.floor(reps));
    // Each rep ends slightly early, so the count lands before the movement changes.
    const within = Math.min(1, (reps - current) / 0.86);
    const phase = 0.5 - 0.5 * Math.cos(within * Math.PI * 2);
    const count = current + (within >= 0.97 ? 1 : 0);
    if (current === this.current && count === this.count && Math.abs(phase - this.phase) < 0.002) return;

    this.zone.run(() => {
      this.current = current;
      this.phase = phase;
      this.count = count;
    });
  }
}
