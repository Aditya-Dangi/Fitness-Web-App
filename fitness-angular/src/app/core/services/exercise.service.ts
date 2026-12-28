import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, EMPTY, Observable, Subject, defer, from, of } from 'rxjs';
import { catchError, map, shareReplay, switchMap, tap } from 'rxjs/operators';
import { MeaningSearch } from '../ai/meaning-search';
import { BODY_PARTS, describeQuery } from '../data/muscles';
import { Exercise, ExerciseQuery } from '../models/exercise.model';

const PAGE_SIZE = 12;
/** Below this many results, exercises that assist the muscle are listed too. */
const FEW = 6;

interface Results {
  items: Exercise[];
  /** The query that produced the items; looser than asked if nothing matched. */
  query: ExerciseQuery;
}

/**
 * The exercise catalogue. It is one static file made by tools/catalogue.mjs,
 * so searching needs no server, key or quota.
 */
@Injectable({ providedIn: 'root' })
export class ExerciseService {
  // Shared reactive state
  readonly query$ = new BehaviorSubject<ExerciseQuery>({});
  readonly exercises$ = new BehaviorSubject<Exercise[] | null>(null);
  readonly loading$ = new BehaviorSubject<boolean>(false);
  readonly hasMore$ = new BehaviorSubject<boolean>(false);
  readonly error$ = new BehaviorSubject<string | null>(null);
  /** Explains when a looser search was used because the exact one was empty. */
  readonly note$ = new BehaviorSubject<string | null>(null);
  /** Text that matched nothing by name, so its meaning is worth searching. */
  readonly unmatched$ = new BehaviorSubject<string | null>(null);

  private readonly byId = new Map<string, Exercise>();
  readonly catalogue$: Observable<Exercise[]> = defer(() =>
    this.http.get<Exercise[]>('assets/data/exercises.json')
  ).pipe(
    tap(list => list.forEach(exercise => this.byId.set(exercise.id, exercise))),
    // An error is not kept, so a later search can try again.
    shareReplay(1)
  );

  private readonly requests$ = new Subject<ExerciseQuery>();
  private results: Exercise[] = [];

  constructor(private http: HttpClient, private meaning: MeaningSearch) {
    // switchMap drops a slow answer when a newer search has started.
    this.requests$
      .pipe(
        switchMap(query =>
          this.catalogue$.pipe(
            switchMap(list => (query.meaning ? this.byMeaning(list, query) : of(this.resolve(list, query)))),
            map(results => ({ results, asked: query })),
            catchError(() => {
              this.error$.next(
                query.meaning
                  ? 'The language model did not load. Check your connection and try again.'
                  : 'The exercises did not load. Check your connection and try again.'
              );
              this.loading$.next(false);
              return EMPTY;
            })
          )
        )
      )
      .subscribe(({ results, asked }) => this.show(results, asked));
  }

  search(query: ExerciseQuery): void {
    this.query$.next(query);
    this.note$.next(null);
    this.unmatched$.next(null);
    this.exercises$.next(null);
    this.hasMore$.next(false);
    this.retry();
  }

  /** Ranks every exercise by how close its description is to the words. */
  searchByMeaning(text: string): void {
    this.search({ text, meaning: true });
  }

  loadMore(): void {
    const shown = this.exercises$.value?.length ?? 0;
    this.exercises$.next(this.results.slice(0, shown + PAGE_SIZE));
    this.hasMore$.next(shown + PAGE_SIZE < this.results.length);
  }

  retry(): void {
    this.loading$.next(true);
    this.error$.next(null);
    this.requests$.next(this.query$.value);
  }

  /** An exercise that is already loaded; undefined before that. */
  find(id: string): Exercise | undefined {
    return this.byId.get(id);
  }

  getExerciseById(id: string): Observable<Exercise | undefined> {
    return this.catalogue$.pipe(map(() => this.byId.get(id)));
  }

  /** Others for the same muscle, then others with the same equipment. */
  getSimilar(exercise: Exercise): Observable<{ target: Exercise[]; equipment: Exercise[] }> {
    return this.catalogue$.pipe(
      map(list => {
        const others = list.filter(item => item.id !== exercise.id);
        const target = others.filter(item => item.target === exercise.target).slice(0, 12);
        return {
          target,
          equipment: others
            .filter(item => item.equipment === exercise.equipment && !target.includes(item))
            .slice(0, 12),
        };
      })
    );
  }

  /** Exercises for a query, best first. */
  match(list: Exercise[], query: ExerciseQuery): Exercise[] {
    const targets = query.target
      ? [query.target]
      : BODY_PARTS.find(part => part.id === query.bodyPart)?.targets ?? null;
    const available = list.filter(item => !query.equipment || item.equipment === query.equipment);
    let found = targets ? available.filter(item => targets.includes(item.target)) : available;
    if (targets && found.length < FEW) {
      found = [
        ...found,
        ...available.filter(item => !found.includes(item) && item.secondary.some(s => targets.includes(s))),
      ];
    }
    if (!query.name) return found;

    const words = normalise(query.name).split(' ').filter(Boolean);
    return found
      .map(item => ({ item, score: score(item, words) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ item }) => item);
  }

  private show({ items, query }: Results, asked: ExerciseQuery): void {
    this.results = items;
    if (query !== asked) {
      this.note$.next(`Nothing is called ${describeQuery(asked)}. Showing ${describeQuery(query)} instead.`);
      this.query$.next(query);
    }
    // Once the model is here, meaning is the better answer to an unknown name.
    if ((query !== asked || !items.length) && asked.text && !asked.meaning) {
      if (this.meaning.ready) {
        this.searchByMeaning(asked.text);
        return;
      }
      this.unmatched$.next(asked.text);
    }
    this.exercises$.next(items.slice(0, PAGE_SIZE));
    this.hasMore$.next(items.length > PAGE_SIZE);
    this.loading$.next(false);
  }

  private byMeaning(list: Exercise[], query: ExerciseQuery): Observable<Results> {
    return from(this.meaning.rank(query.text ?? '', list)).pipe(map(items => ({ items, query })));
  }

  /** Runs a search, loosening it step by step when it finds nothing. */
  private resolve(list: Exercise[], query: ExerciseQuery): Results {
    const items = this.match(list, query);
    const looser = items.length ? null : this.loosen(query);
    if (!looser) return { items, query };
    const results = this.resolve(list, looser);
    // When nothing helps, keep showing what was asked for.
    return results.items.length ? results : { items, query };
  }

  private loosen(query: ExerciseQuery): ExerciseQuery | null {
    if (!query.name) return null;
    const rest: ExerciseQuery = { ...query, name: undefined };
    const words = query.name.split(' ');
    // The last word usually names the movement: "explosive jump squat" → "squat".
    if (words.length > 1) return { ...rest, name: words[words.length - 1] };
    return rest.target || rest.bodyPart || rest.equipment ? rest : null;
  }
}

const normalise = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** 0 when a word is missing; higher when the name is a closer fit. */
function score(exercise: Exercise, words: string[]): number {
  const name = normalise(exercise.name);
  const all = ` ${name} ${normalise(exercise.id)} ${exercise.equipment} ${name.replace(/ /g, '')}`;
  if (!words.every(word => all.includes(word))) return 0;
  const phrase = words.join(' ');
  return (name === phrase ? 100 : name.startsWith(phrase) ? 60 : name.includes(phrase) ? 40 : 20) - name.length / 10;
}
