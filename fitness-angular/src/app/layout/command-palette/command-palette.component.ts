import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { NgFor } from '@angular/common';
import { Router } from '@angular/router';
import { BODY_PARTS, MUSCLES } from '../../core/data/muscles';
import { readIntent } from '../../core/logic/search-intent';
import { ExerciseQuery } from '../../core/models/exercise.model';
import { ExerciseService } from '../../core/services/exercise.service';
import { THEMES, ThemeService } from '../../core/services/theme.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

interface Command {
  label: string;
  hint: string;
  run: () => void;
}

/** Keyboard launcher: Ctrl+K or ⌘K from anywhere. */
@Component({
  selector: 'app-command-palette',
  standalone: true,
  imports: [NgFor, IconComponent],
  templateUrl: './command-palette.component.html',
  styleUrls: ['./command-palette.component.scss'],
})
export class CommandPaletteComponent {
  @ViewChild('dialog') private dialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('input') private input!: ElementRef<HTMLInputElement>;

  results: Command[] = [];
  active = 0;

  private readonly commands: Command[];

  constructor(
    private router: Router,
    private exerciseService: ExerciseService,
    private themeService: ThemeService
  ) {
    this.commands = [
      { label: 'Form coach', hint: 'Page', run: () => this.go('/coach') },
      { label: 'Week plan', hint: 'Page', run: () => this.go('/plan') },
      { label: 'Monthly schedule', hint: 'Page', run: () => this.go('/schedule') },
      { label: 'All exercises', hint: 'Page', run: () => this.search({}) },
      ...MUSCLES.map(muscle => ({
        label: muscle.label,
        hint: 'Muscle',
        run: () => this.search({ target: muscle.target }),
      })),
      // Areas whose name is already in the muscle list would appear twice.
      ...BODY_PARTS.filter(part => !MUSCLES.some(muscle => muscle.label === part.label)).map(part => ({
        label: part.label,
        hint: 'Area',
        run: () => this.search({ bodyPart: part.id }),
      })),
      ...THEMES.map(theme => ({
        label: `${theme.label} theme`,
        hint: 'Colours',
        run: () => this.themeService.set(theme.id),
      })),
    ];
  }

  @HostListener('document:keydown', ['$event'])
  onShortcut(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.dialog.nativeElement.open ? this.close() : this.open();
    }
  }

  open(): void {
    if (this.dialog.nativeElement.open) return;
    this.input.nativeElement.value = '';
    this.filter('');
    this.dialog.nativeElement.showModal();
  }

  close(): void {
    this.dialog.nativeElement.close();
  }

  filter(text: string): void {
    const query = text.trim().toLowerCase();
    const matches = this.commands.filter(command => command.label.toLowerCase().includes(query));
    this.results = query
      ? [
          ...matches.slice(0, 7),
          { label: `Search exercises for “${text.trim()}”`, hint: 'Search', run: () => this.search(readIntent(text)) },
        ]
      : matches.slice(0, 9);
    this.active = 0;
  }

  onKeydown(event: KeyboardEvent): void {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (step) {
      event.preventDefault();
      this.active = (this.active + step + this.results.length) % this.results.length;
      document.getElementById(`command-${this.active}`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      this.choose(this.results[this.active]);
    }
  }

  choose(command: Command | undefined): void {
    if (!command) return;
    this.close();
    command.run();
  }

  /** A click on the dialog element itself is a click on its backdrop. */
  onDialogClick(event: MouseEvent): void {
    if (event.target === this.dialog.nativeElement) this.close();
  }

  private go(path: string): void {
    this.router.navigate([path]);
  }

  private search(query: ExerciseQuery): void {
    this.exerciseService.search(query);
    this.router.navigate(['/'], { fragment: 'exercises' });
  }
}
