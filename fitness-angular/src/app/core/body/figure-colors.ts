import { FigureColors } from './renderer';

/** The figure's colours, taken from the theme's CSS custom properties. */
export function readFigureColors(element: Element): FigureColors {
  const style = getComputedStyle(element);
  const read = (name: string): [number, number, number] => {
    const hex = parseInt(style.getPropertyValue(name).trim().slice(1), 16) || 0;
    return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  };
  return {
    body: read('--figure'),
    shade: read('--figure-shade'),
    line: read('--figure-line'),
    gear: read('--figure-gear'),
    muscle: read('--figure-muscle'),
    muscleLine: read('--figure-muscle-line'),
  };
}
