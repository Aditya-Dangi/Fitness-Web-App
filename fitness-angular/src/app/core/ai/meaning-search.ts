import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Exercise } from '../models/exercise.model';

/** Pinned, and the same model that tools/vectors.mjs used for the exercises. */
const LIBRARY = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
const MODEL = 'Xenova/all-MiniLM-L6-v2';
const VECTORS = 'assets/data/exercises.vec';
const SIZE = 384;
/** Vectors stored for each exercise: what it is, helps with and leads to. */
const VIEWS = 3;
const RESULTS = 18;
const STORAGE_KEY = 'fitness_meaning_search';

type Embed = (text: string, options: { pooling: 'mean'; normalize: true }) => Promise<{ data: Float32Array }>;

interface TransformersLibrary {
  pipeline(
    task: 'feature-extraction',
    model: string,
    options: {
      dtype: 'q8';
      progress_callback: (event: { status: string; file?: string; loaded?: number; total?: number }) => void;
    }
  ): Promise<Embed>;
}

/**
 * Finds exercises by meaning: "my shoulders are rounded from sitting" leads to
 * rows and face pulls. A small language model turns the words into a vector in
 * the browser, so nothing that is typed leaves the device.
 */
@Injectable({ providedIn: 'root' })
export class MeaningSearch {
  /** Download progress from 0 to 1, or null when nothing is downloading. */
  readonly progress$ = new BehaviorSubject<number | null>(null);

  private loaded: Promise<{ embed: Embed; vectors: Int8Array }> | null = null;

  /** True once the visitor has downloaded the model; the browser keeps it. */
  get ready(): boolean {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'yes';
    } catch {
      return false;
    }
  }

  async rank(text: string, list: Exercise[]): Promise<Exercise[]> {
    const { embed, vectors } = await this.load();
    const { data } = await embed(text, { pooling: 'mean', normalize: true });
    const closeness = (row: number): number => {
      let sum = 0;
      for (let i = 0; i < SIZE; i++) sum += data[i] * vectors[row * SIZE + i];
      return sum;
    };
    return list
      .map((exercise, i) => ({
        exercise,
        // Exercises share purposes, so the first vector, their own text, breaks ties.
        score:
          Math.max(...Array.from({ length: VIEWS }, (_, view) => closeness(i * VIEWS + view))) +
          0.1 * closeness(i * VIEWS),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, RESULTS)
      .map(({ exercise }) => exercise);
  }

  private load(): Promise<{ embed: Embed; vectors: Int8Array }> {
    if (!this.loaded) {
      this.loaded = this.start().catch((error: unknown) => {
        this.loaded = null;
        this.progress$.next(null);
        throw error;
      });
    }
    return this.loaded;
  }

  private async start(): Promise<{ embed: Embed; vectors: Int8Array }> {
    this.progress$.next(0);
    const [library, vectors] = await Promise.all([
      import(/* webpackIgnore: true */ LIBRARY) as Promise<TransformersLibrary>,
      fetch(VECTORS).then(response => {
        if (!response.ok) throw new Error('Exercise vectors did not load');
        return response.arrayBuffer();
      }),
    ]);
    const embed = await library.pipeline('feature-extraction', MODEL, {
      dtype: 'q8',
      progress_callback: ({ file, loaded, total }) => {
        // The model file is nearly all of the download.
        if (file?.endsWith('.onnx') && loaded && total) this.progress$.next(loaded / total);
      },
    });
    this.progress$.next(null);
    try {
      localStorage.setItem(STORAGE_KEY, 'yes');
    } catch {
      // it will be offered again next time
    }
    return { embed, vectors: new Int8Array(vectors) };
  }
}
