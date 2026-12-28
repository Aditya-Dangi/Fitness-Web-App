import { Component, ElementRef, HostListener, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { THEMES, ThemeChoice, ThemeService } from '../../core/services/theme.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

/** Button with a menu of colour themes, each shown by its own colours. */
@Component({
  selector: 'app-theme-menu',
  standalone: true,
  imports: [AsyncPipe, NgFor, NgIf, IconComponent],
  templateUrl: './theme-menu.component.html',
  styleUrls: ['./theme-menu.component.scss'],
})
export class ThemeMenuComponent {
  @ViewChild('button') private button!: ElementRef<HTMLButtonElement>;
  @ViewChildren('item') private items!: QueryList<ElementRef<HTMLButtonElement>>;

  readonly themes = THEMES;
  open = false;

  constructor(readonly themeService: ThemeService, private host: ElementRef<HTMLElement>) {}

  toggle(): void {
    this.open = !this.open;
    if (!this.open) return;
    const chosen = this.themes.findIndex(({ id }) => id === this.themeService.choice$.value);
    setTimeout(() => this.focus(chosen));
  }

  choose(choice: ThemeChoice): void {
    this.close(true);
    this.themeService.set(choice, this.button.nativeElement);
  }

  onKeydown(event: KeyboardEvent, index: number): void {
    const last = this.themes.length - 1;
    const next: Record<string, number> = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    if (event.key in next) {
      event.preventDefault();
      this.focus(next[event.key]);
    } else if (event.key === 'Escape') {
      this.close(true);
    } else if (event.key === 'Tab') {
      this.close(false);
    }
  }

  @HostListener('document:pointerdown', ['$event.target'])
  onPointerDown(target: EventTarget | null): void {
    if (this.open && !this.host.nativeElement.contains(target as Node)) this.close(false);
  }

  private close(refocus: boolean): void {
    this.open = false;
    if (refocus) this.button.nativeElement.focus({ preventScroll: true });
  }

  private focus(index: number): void {
    this.items.get(index)?.nativeElement.focus();
  }
}
