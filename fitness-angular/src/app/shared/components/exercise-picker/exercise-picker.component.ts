import { Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { NgFor, NgIf } from '@angular/common';
import { readIntent } from '../../../core/logic/search-intent';
import { muscleLabel } from '../../../core/data/muscles';
import { Exercise } from '../../../core/models/exercise.model';
import { ExerciseService } from '../../../core/services/exercise.service';
import { ExerciseFigureComponent } from '../exercise-figure/exercise-figure.component';
import { IconComponent } from '../icon/icon.component';

const PAGE = 6;

/** Search box over the whole catalogue that hands back the exercise chosen. */
@Component({
  selector: 'app-exercise-picker',
  standalone: true,
  imports: [NgFor, NgIf, ExerciseFigureComponent, IconComponent],
  templateUrl: './exercise-picker.component.html',
  styleUrls: ['./exercise-picker.component.scss'],
})
export class ExercisePickerComponent implements OnInit {
  @Input() inputId = 'add-exercise';
  @Input() label = 'Add an exercise';
  /** Shown until something is typed. */
  @Input() suggestions: Exercise[] = [];
  @Output() pick = new EventEmitter<Exercise>();
  @ViewChild('query') private query!: ElementRef<HTMLInputElement>;

  readonly muscleLabel = muscleLabel;
  limit = PAGE;
  private found: Exercise[] | null = null;
  private catalogue: Exercise[] = [];

  constructor(private exerciseService: ExerciseService) {}

  get results(): Exercise[] | null {
    return this.found ?? (this.suggestions.length ? this.suggestions : null);
  }

  ngOnInit(): void {
    this.exerciseService.catalogue$.subscribe({ next: list => (this.catalogue = list), error: () => undefined });
  }

  search(text: string): void {
    const words = text.trim();
    this.limit = PAGE;
    this.found = words ? this.exerciseService.match(this.catalogue, readIntent(words)) : null;
  }

  more(): void {
    this.limit += PAGE * 2;
  }

  choose(exercise: Exercise): void {
    this.clear();
    this.query.nativeElement.focus();
    this.pick.emit(exercise);
  }

  clear(): void {
    this.query.nativeElement.value = '';
    this.search('');
  }

  trackById(_: number, exercise: Exercise): string {
    return exercise.id;
  }
}
