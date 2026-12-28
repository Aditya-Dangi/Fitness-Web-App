import { Component, NgZone, OnDestroy } from '@angular/core';
import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { BODY_PARTS, BodyPart, EQUIPMENT, muscleLabel } from '../../../../core/data/muscles';
import { isEmptyQuery, readIntent } from '../../../../core/logic/search-intent';
import { ExerciseQuery } from '../../../../core/models/exercise.model';
import { ExerciseService } from '../../../../core/services/exercise.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';

/** The part of the Web Speech API used here; TypeScript does not ship its types. */
interface SpeechRecognizer {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start(): void;
  abort(): void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognizer;
  webkitSpeechRecognition?: new () => SpeechRecognizer;
};

@Component({
  selector: 'app-search-exercises',
  standalone: true,
  imports: [NgIf, NgFor, AsyncPipe, ReactiveFormsModule, IconComponent],
  templateUrl: './search-exercises.component.html',
  styleUrls: ['./search-exercises.component.scss'],
})
export class SearchExercisesComponent implements OnDestroy {
  readonly bodyParts = BODY_PARTS;
  /** The common equipment stays in view; the rest opens on request. */
  readonly common = EQUIPMENT.slice(0, 9);
  readonly rest = EQUIPMENT.slice(9);
  allEquipment = false;
  readonly muscleLabel = muscleLabel;
  readonly searchControl = new FormControl('', { nonNullable: true });

  readonly canListen = !!(
    (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition
  );
  listening = false;
  voiceMessage = '';
  private recognizer: SpeechRecognizer | null = null;

  constructor(readonly exerciseService: ExerciseService, private zone: NgZone) {}

  ngOnDestroy(): void {
    this.recognizer?.abort();
  }

  search(): void {
    const query = readIntent(this.searchControl.value);
    if (!isEmptyQuery(query)) this.exerciseService.search(query);
  }

  /** The area a query belongs to, so its chip and muscles stay visible. */
  areaOf(query: ExerciseQuery): BodyPart | undefined {
    return BODY_PARTS.find(part =>
      query.target ? part.targets.includes(query.target) : part.id === query.bodyPart
    );
  }

  selectPart(part: BodyPart, query: ExerciseQuery): void {
    const selected = this.areaOf(query) === part;
    this.apply(selected ? {} : { bodyPart: part.id }, query);
  }

  selectMuscle(target: string, part: BodyPart, query: ExerciseQuery): void {
    this.apply(query.target === target ? { bodyPart: part.id } : { target }, query);
  }

  equipmentShown(query: ExerciseQuery): typeof EQUIPMENT {
    if (this.allEquipment) return [...this.common, ...this.rest];
    return [...this.common, ...this.rest.filter(({ id }) => id === query.equipment)];
  }

  selectEquipment(id: string, query: ExerciseQuery): void {
    this.exerciseService.search({ ...query, equipment: query.equipment === id ? undefined : id });
  }

  trackById(_: number, { id }: { id: string }): string {
    return id;
  }

  toggleVoice(): void {
    if (this.listening) {
      this.recognizer?.abort();
      return;
    }
    const speech = window as SpeechWindow;
    const Recognizer = speech.SpeechRecognition ?? speech.webkitSpeechRecognition;
    if (!Recognizer) return;

    const recognizer = new Recognizer();
    recognizer.lang = navigator.language || 'en-US';
    recognizer.interimResults = false;
    recognizer.onresult = event =>
      this.zone.run(() => {
        this.searchControl.setValue(event.results[0][0].transcript);
        this.search();
      });
    recognizer.onerror = event =>
      this.zone.run(() => {
        this.voiceMessage =
          event.error === 'not-allowed'
            ? 'Allow the microphone in your browser to search by voice.'
            : event.error === 'aborted'
            ? ''
            : 'That was not heard clearly. Try again, or type it.';
      });
    recognizer.onend = () => this.zone.run(() => (this.listening = false));

    this.recognizer = recognizer;
    this.voiceMessage = '';
    this.listening = true;
    recognizer.start();
  }

  private apply(area: ExerciseQuery, query: ExerciseQuery): void {
    this.searchControl.setValue('');
    this.exerciseService.search({ ...area, equipment: query.equipment });
  }
}
