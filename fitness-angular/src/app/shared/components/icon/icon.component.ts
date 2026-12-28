import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/** Stroke icons on a 24px grid. */
const ICONS = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l4.5 4.5',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21',
  palette: 'M12 3.5a8.5 8.5 0 0 0 0 17c1.3 0 2-.9 2-1.9 0-1.2-1-1.6-1-2.6 0-.9.7-1.5 1.7-1.5h2.1a3.7 3.7 0 0 0 3.7-3.7C20.5 6.7 16.7 3.5 12 3.5ZM7.6 12.2h.01M9.8 8h.01M14.4 7.8h.01',
  monitor: 'M3.5 5h17v11h-17zM9 20h6M12 16v4',
  swap: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  menu: 'M4 8h16M4 16h16',
  close: 'M6 6l12 12M18 6 6 18',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 6l-6 6 6 6',
  play: 'M8 5.5v13l10.5-6.5L8 5.5Z',
  stop: 'M7 7h10v10H7z',
  camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4V8ZM12 10.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  sound: 'M5 10v4h3.5L13 18V6l-4.5 4H5ZM16 9.5a4 4 0 0 1 0 5M18.5 7a8 8 0 0 1 0 10',
  mute: 'M5 10v4h3.5L13 18V6l-4.5 4H5ZM16.5 10l4 4M20.5 10l-4 4',
  plus: 'M12 5v14M5 12h14',
  up: 'M6 14.5l6-6 6 6',
  down: 'M6 9.5l6 6 6-6',
  left: 'M14.5 6l-6 6 6 6',
  right: 'M9.5 6l6 6-6 6',
  calendar: 'M4 6.5h16V20H4zM4 11h16M8 3.5v5M16 3.5v5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
} as const;

export type IconName = keyof typeof ICONS;

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path [attr.d]="path" />
    </svg>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        flex: none;
        width: 1.25em;
        height: 1.25em;
      }
      svg {
        width: 100%;
        height: 100%;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconComponent {
  @Input() name: IconName = 'arrow';

  get path(): string {
    return ICONS[this.name];
  }
}
