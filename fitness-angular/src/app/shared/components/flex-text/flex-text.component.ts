import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnDestroy,
} from '@angular/core';
import { NgFor } from '@angular/common';
import { prefersReducedMotion } from '../../../core/util/motion';

interface Letter {
  element: HTMLElement;
  width: number;
}

const NARROW = 66;
const REST = 96;
const WIDE = 125;
const REACH = 190;

/**
 * Display text whose letters flex like a muscle: they widen as the pointer
 * comes close and relax when it leaves. Uses Archivo's width axis.
 */
@Component({
  selector: 'app-flex-text',
  standalone: true,
  imports: [NgFor],
  template: `
    <span class="sr-only">{{ lines.join(' ') }}</span>
    <span class="line" *ngFor="let line of lines" aria-hidden="true"
      ><span class="letter" *ngFor="let letter of split(line)">{{ letter }}</span></span
    >
  `,
  styles: [
    `
      :host,
      .line {
        display: block;
      }
      .line {
        white-space: pre;
      }
      .letter {
        font-stretch: 96%;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FlexTextComponent implements AfterViewInit, OnDestroy {
  @Input() lines: string[] = [];

  private letters: Letter[] = [];
  private animation = 0;
  private pointer: { x: number; y: number } | null = null;
  private startedAt = 0;
  private readonly listeners = new AbortController();

  constructor(private host: ElementRef<HTMLElement>, private zone: NgZone) {}

  ngAfterViewInit(): void {
    if (prefersReducedMotion()) return;
    this.zone.runOutsideAngular(() => {
      this.letters = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.letter')).map(
        element => ({ element, width: NARROW })
      );
      this.startedAt = performance.now();
      this.wake();
      window.addEventListener(
        'pointermove',
        event => {
          if (event.pointerType === 'touch') return;
          this.pointer = { x: event.clientX, y: event.clientY };
          this.wake();
        },
        { passive: true, signal: this.listeners.signal }
      );
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animation);
    this.listeners.abort();
  }

  split(line: string): string[] {
    return Array.from(line);
  }

  private wake(): void {
    if (!this.animation) this.animation = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    this.animation = 0;
    const elapsed = (now - this.startedAt) / 1000;
    let moving = false;

    // Read every position before writing any style, to avoid layout thrash.
    const goals = this.letters.map((letter, index) => {
      const intro = elapsed - index * 0.03;
      if (intro < 0) return NARROW;
      // A single flex runs through the line on load.
      const flex = intro < 0.45 ? Math.sin((intro / 0.45) * Math.PI) * (WIDE - REST) : 0;
      if (!this.pointer) return REST + flex;
      const box = letter.element.getBoundingClientRect();
      const distance = Math.hypot(
        this.pointer.x - (box.left + box.width / 2),
        this.pointer.y - (box.top + box.height / 2)
      );
      const pull = Math.max(0, 1 - distance / REACH);
      return REST + Math.max(flex, pull * pull * (3 - 2 * pull) * (WIDE - REST));
    });

    this.letters.forEach((letter, index) => {
      const next = letter.width + (goals[index] - letter.width) * 0.16;
      if (Math.abs(next - letter.width) > 0.04) moving = true;
      letter.width = next;
      letter.element.style.fontStretch = `${next.toFixed(1)}%`;
    });

    const introRunning = elapsed < this.letters.length * 0.03 + 0.6;
    if (moving || introRunning) this.wake();
  };
}
