/** Days are handled as local 'YYYY-MM-DD' text, which sorts and compares by date. */
export type Day = string;

const LOCALE = 'en-GB';
const two = (value: number): string => String(value).padStart(2, '0');

export const toDay = (date: Date): Day =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

export const fromDay = (day: Day): Date => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
};

export const isDay = (text: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(text) && toDay(fromDay(text)) === text;

export const today = (): Day => toDay(new Date());

/** 0 for Monday to 6 for Sunday. */
export const weekdayOf = (day: Day): number => (fromDay(day).getDay() + 6) % 7;

/** Every day of a month; `month` counts from 0 and may run past the year. */
export function daysOfMonth(year: number, month: number): Day[] {
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: count }, (_, i) => toDay(new Date(year, month, i + 1)));
}

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat(LOCALE, options);
  return (day: Day): string => formatter.format(fromDay(day));
};

const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

/** '18:00' the way this browser writes times, so it matches the time fields. */
export function clockTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  return clock.format(new Date(2000, 0, 1, hours, minutes));
}

export const longDay = format({ weekday: 'long', day: 'numeric', month: 'long' });
export const shortDay = format({ weekday: 'short', day: 'numeric', month: 'short' });
export const weekdayName = format({ weekday: 'long' });
export const monthName = format({ month: 'long', year: 'numeric' });
