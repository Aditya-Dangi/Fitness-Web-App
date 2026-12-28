import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { prefersReducedMotion } from '../util/motion';

/** The colours of each are in themes.scss. */
export type Theme = 'light' | 'dark' | 'beige' | 'brown' | 'nordic' | 'contrast';
export type ThemeChoice = Theme | 'system';

export const THEMES: Array<{ id: ThemeChoice; label: string }> = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'beige', label: 'Beige' },
  { id: 'brown', label: 'Brown' },
  { id: 'nordic', label: 'Nordic' },
  { id: 'contrast', label: 'Contrast' },
  { id: 'system', label: 'System' },
];

interface ViewTransition {
  ready: Promise<void>;
  finished: Promise<void>;
}
type TransitionDocument = Document & { startViewTransition?: (update: () => void) => ViewTransition };

@Injectable({ providedIn: 'root' })
export class ThemeService {
  // index.html reads this key too, to colour the page before the app starts.
  private readonly STORAGE_KEY = 'fitness_theme';
  private readonly systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  readonly choice$ = new BehaviorSubject<ThemeChoice>(this.restore());
  /** The theme on screen. Emits after the page has its colours. */
  readonly theme$ = new BehaviorSubject<Theme>(this.resolve(this.choice$.value));

  constructor(private zone: NgZone) {
    this.apply();
    this.systemDark.addEventListener('change', () => {
      if (this.choice$.value === 'system') this.apply();
    });
  }

  /** Changes the theme; the new colours spread from `origin`, or the centre. */
  set(choice: ThemeChoice, origin?: Element): void {
    if (choice === this.choice$.value) return;
    try {
      localStorage.setItem(this.STORAGE_KEY, choice);
    } catch {
      // The theme still changes for this visit.
    }
    const update = (): void =>
      this.zone.run(() => {
        this.choice$.next(choice);
        this.apply();
      });

    const page = document as TransitionDocument;
    const visible = this.resolve(choice) !== this.theme$.value;
    if (!visible || !page.startViewTransition || prefersReducedMotion()) {
      update();
      return;
    }

    const box = origin?.getBoundingClientRect();
    const x = box ? box.left + box.width / 2 : window.innerWidth / 2;
    const y = box ? box.top + box.height / 2 : window.innerHeight / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const root = document.documentElement;
    root.classList.add('theme-wipe');
    const transition = page.startViewTransition(update);
    transition.ready
      .then(() =>
        root.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 650, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' }
        )
      )
      // Skipped, for example in a background tab; the colours have changed anyway.
      .catch(() => undefined);
    transition.finished.catch(() => undefined).then(() => root.classList.remove('theme-wipe'));
  }

  private apply(): void {
    const theme = this.resolve(this.choice$.value);
    const root = document.documentElement;
    root.dataset['theme'] = theme;
    const surface = getComputedStyle(root).getPropertyValue('--surface-color').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', surface);
    if (theme !== this.theme$.value) this.theme$.next(theme);
  }

  private resolve(choice: ThemeChoice): Theme {
    return choice === 'system' ? (this.systemDark.matches ? 'dark' : 'light') : choice;
  }

  private restore(): ThemeChoice {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      const known = THEMES.find(({ id }) => id === saved);
      if (known) return known.id;
      // Before there were more themes, only light or dark was saved.
      const dark = localStorage.getItem('fitness_dark_mode');
      if (dark !== null) return dark === 'true' ? 'dark' : 'light';
    } catch {
      // fall through to the system's choice
    }
    return 'system';
  }
}
