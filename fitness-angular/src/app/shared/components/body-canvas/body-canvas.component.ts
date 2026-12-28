import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  ViewChild,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { Joints } from '../../../core/body/figure';
import { Load, MOVES, MoveId } from '../../../core/body/moves';
import { readFigureColors } from '../../../core/body/figure-colors';
import { BodyRenderer } from '../../../core/body/renderer';
import { muscleLabel } from '../../../core/data/muscles';
import { ThemeService } from '../../../core/services/theme.service';
import { prefersReducedMotion } from '../../../core/util/motion';

const DRAG_THRESHOLD = 6;

@Component({
  selector: 'app-body-canvas',
  standalone: true,
  imports: [],
  templateUrl: './body-canvas.component.html',
  styleUrls: ['./body-canvas.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BodyCanvasComponent implements AfterViewInit, OnChanges, OnDestroy {
  /** Regions that light up fully, and those that only assist. */
  @Input() primary: string[] = [];
  @Input() secondary: string[] = [];
  @Input() move: MoveId = 'idle';
  @Input() load: Load = 'none';
  /** Fixes the rep at a point between 0 and 1; null lets it loop. */
  @Input() phase: number | null = null;
  /** Camera angle; null uses the one that suits the movement. */
  @Input() yaw: number | null = 0.4;
  /** Whether muscles can be picked. */
  @Input() pickable = false;
  @Input() label = 'Human figure';
  @Output() musclePicked = new EventEmitter<string>();

  @ViewChild('canvas') private canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('tip') private tipRef!: ElementRef<HTMLElement>;

  private renderer: BodyRenderer | null = null;
  private animation = 0;
  private lastTime = 0;
  private visible = false;
  private resizeObserver?: ResizeObserver;
  private visibilityObserver?: IntersectionObserver;
  private theme?: Subscription;
  private readonly listeners = new AbortController();

  private pointer: { x: number; y: number } | null = null;
  private dragFrom: number | null = null;
  private dragged = 0;

  constructor(
    private host: ElementRef<HTMLElement>,
    private zone: NgZone,
    private themeService: ThemeService
  ) {}

  /** Copies a tracked body; called for every camera frame, so it is not an input. */
  mirror(joints: Joints | null): void {
    this.renderer?.setJoints(joints);
  }

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => this.start());
  }

  ngOnChanges(): void {
    this.sync();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animation);
    this.listeners.abort();
    this.resizeObserver?.disconnect();
    this.visibilityObserver?.disconnect();
    this.theme?.unsubscribe();
    this.renderer?.destroy();
  }

  private start(): void {
    const canvas = this.canvasRef.nativeElement;
    try {
      this.renderer = new BodyRenderer(canvas, prefersReducedMotion());
    } catch {
      // Without WebGL the page still works; muscles can be chosen from the lists.
      this.host.nativeElement.hidden = true;
      return;
    }
    this.sync();
    this.theme = this.themeService.theme$.subscribe(() => this.renderer?.setColors(readFigureColors(this.host.nativeElement)));

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();

    this.visibilityObserver = new IntersectionObserver(([entry]) => {
      const visible = entry.isIntersecting;
      if (visible && !this.visible) {
        this.lastTime = performance.now();
        this.animation = requestAnimationFrame(this.tick);
      }
      if (!visible) cancelAnimationFrame(this.animation);
      this.visible = visible;
    });
    this.visibilityObserver.observe(canvas);
    this.listen(canvas);
  }

  private sync(): void {
    if (!this.renderer) return;
    this.renderer.setMuscles(this.primary, this.secondary);
    this.renderer.setMove(this.move, this.load);
    this.renderer.setPhase(this.phase);
    const yaw = this.yaw ?? MOVES[this.move].yaw ?? 0.4;
    if (yaw !== this.appliedYaw) {
      this.renderer.setYaw(yaw);
      this.appliedYaw = yaw;
    }
  }
  private appliedYaw: number | null = null;

  private readonly tick = (now: number): void => {
    this.renderer?.frame((now - this.lastTime) / 1000);
    this.lastTime = now;
    if (this.pickable) this.updateHover();
    this.animation = requestAnimationFrame(this.tick);
  };

  private resize(): void {
    const canvas = this.canvasRef.nativeElement;
    this.renderer?.resize(canvas.clientWidth, canvas.clientHeight, Math.min(2, window.devicePixelRatio || 1));
  }

  private listen(canvas: HTMLCanvasElement): void {
    const options = { signal: this.listeners.signal };

    canvas.addEventListener(
      'pointerdown',
      event => {
        this.dragFrom = event.clientX;
        this.dragged = 0;
        this.moveTo(event);
        canvas.setPointerCapture(event.pointerId);
      },
      options
    );
    canvas.addEventListener(
      'pointermove',
      event => {
        this.moveTo(event);
        if (this.dragFrom === null) return;
        const step = event.clientX - this.dragFrom;
        this.dragged += Math.abs(step);
        if (this.dragged > DRAG_THRESHOLD) this.renderer?.drag(step);
        this.dragFrom = event.clientX;
      },
      options
    );
    canvas.addEventListener(
      'pointerup',
      event => {
        if (this.dragged > DRAG_THRESHOLD) this.renderer?.release();
        else if (this.pickable) this.choose();
        this.dragFrom = null;
        if (event.pointerType !== 'mouse') this.pointer = null;
      },
      options
    );
    const leave = (): void => {
      this.dragFrom = null;
      this.pointer = null;
    };
    canvas.addEventListener('pointerleave', leave, options);
    canvas.addEventListener('pointercancel', leave, options);

    window.addEventListener(
      'pointermove',
      event => this.renderer?.setLean((event.clientX / window.innerWidth) * 2 - 1),
      { ...options, passive: true }
    );
  }

  private moveTo(event: PointerEvent): void {
    const box = this.canvasRef.nativeElement.getBoundingClientRect();
    this.pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  private choose(): void {
    const region = this.pointer && this.renderer?.pick(this.pointer.x, this.pointer.y);
    if (region) this.zone.run(() => this.musclePicked.emit(region));
  }

  /** Runs each frame, because the figure moves even when the pointer does not. */
  private updateHover(): void {
    const dragging = this.dragFrom !== null && this.dragged > DRAG_THRESHOLD;
    const region =
      this.pointer && !dragging ? this.renderer?.pick(this.pointer.x, this.pointer.y) ?? null : null;
    this.renderer?.setHover(region);

    const tip = this.tipRef.nativeElement;
    tip.classList.toggle('shown', !!region);
    this.canvasRef.nativeElement.classList.toggle('over-muscle', !!region);
    if (region && this.pointer) {
      const label = muscleLabel(region);
      if (tip.textContent !== label) tip.textContent = label;
      tip.style.transform = `translate(${this.pointer.x}px, ${this.pointer.y}px) translate(-50%, -190%)`;
    }
  }
}
