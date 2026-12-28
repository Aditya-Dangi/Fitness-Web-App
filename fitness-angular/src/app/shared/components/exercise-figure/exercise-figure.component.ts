import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { Thumbnails } from '../../../core/body/thumbnails';
import { regionsFor, secondaryRegions } from '../../../core/data/muscles';
import { Exercise } from '../../../core/models/exercise.model';

/** A small square figure performing an exercise. Decorative: name it nearby. */
@Component({
  selector: 'app-exercise-figure',
  standalone: true,
  template: `<canvas #canvas aria-hidden="true"></canvas>`,
  styles: [
    `
      :host {
        display: block;
        aspect-ratio: 1;
      }
      canvas {
        display: block;
        width: 100%;
        height: 100%;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExerciseFigureComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() exercise!: Exercise;
  @ViewChild('canvas') private canvasRef?: ElementRef<HTMLCanvasElement>;

  constructor(private thumbnails: Thumbnails) {}

  ngAfterViewInit(): void {
    this.show();
  }

  ngOnChanges(): void {
    this.show();
  }

  ngOnDestroy(): void {
    if (this.canvasRef) this.thumbnails.remove(this.canvasRef.nativeElement);
  }

  private show(): void {
    if (!this.canvasRef) return;
    this.thumbnails.show(this.canvasRef.nativeElement, {
      move: this.exercise.move,
      load: this.exercise.load,
      primary: regionsFor(this.exercise.target),
      secondary: secondaryRegions(this.exercise),
    });
  }
}
