import { Schedule } from '../models/schedule.model';
import { Day } from '../util/dates';
import { minutesOf } from './workouts';

const REMINDER_MINUTES = 30;

const escape = (text: string): string =>
  text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Lines longer than 75 bytes have to continue on the next line. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let part = '';
  let size = 0;
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (size + bytes > 73) {
      parts.push(part);
      part = '';
      size = 0;
    }
    part += character;
    size += bytes;
  }
  return [...parts, part].join('\r\n ');
}

/**
 * An iCalendar file with a reminder before each workout. Times carry no time
 * zone, so 18:00 stays 18:00 wherever the phone is.
 */
export function calendarFile(schedule: Schedule, days: Day[], nameOf: (id: string) => string): string {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const events = days.flatMap(day => {
    const workout = schedule[day];
    const list = workout.exercises.map(e => `${nameOf(e.id)}: ${e.sets} × ${e.reps}`);
    const description = [...list, ...(workout.note ? ['', workout.note] : [])].join('\n');
    return [
      'BEGIN:VEVENT',
      `UID:${day}@fitapp`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${day.replace(/-/g, '')}T${workout.time.replace(':', '')}00`,
      `DURATION:PT${minutesOf(workout)}M`,
      `SUMMARY:${escape(workout.name)}`,
      `DESCRIPTION:${escape(description)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escape(workout.name)}`,
      `TRIGGER:-PT${REMINDER_MINUTES}M`,
      'END:VALARM',
      'END:VEVENT',
    ];
  });
  return (
    ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FitApp//Schedule//EN', ...events, 'END:VCALENDAR'].map(fold).join('\r\n') +
    '\r\n'
  );
}
