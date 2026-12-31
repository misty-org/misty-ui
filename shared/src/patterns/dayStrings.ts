/** A day as `YYYY-MM-DD`, in this computer's own calendar. */
export type DayString = string;

/** The day a week starts on: 0 Sunday, 1 Monday, 6 Saturday. */
export type WeekStart = 0 | 1 | 6;

export function dayString(date: Date): DayString {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function dayDate(day: DayString): Date {
  const [year, month, date] = day.split("-").map(Number) as [number, number, number];
  return new Date(year, month - 1, date);
}

export function addDays(date: Date, count: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + count);
  return next;
}

export function addMonths(date: Date, count: number): Date {
  const day = date.getDate();
  const next = new Date(date.getFullYear(), date.getMonth() + count, 1);
  const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, last));
  return next;
}

export function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** The first day of the week `date` falls in. */
export function weekStartOf(date: Date, weekStart: WeekStart): Date {
  const back = (date.getDay() - weekStart + 7) % 7;
  return addDays(date, -back);
}

/** The number of the year's week that starts on `first`, as ISO counts them: week 1 has the first Thursday. */
export function weekNumberOf(first: DayString): number {
  // The middle of the week settles which year it belongs to, whichever day it starts on.
  const start = dayDate(first);
  const thursday = addDays(start, ((4 - start.getDay() + 7) % 7));
  const firstOfYear = new Date(thursday.getFullYear(), 0, 1);
  return Math.floor((thursday.getTime() - firstOfYear.getTime()) / 86_400_000 / 7 + 0.01) + 1;
}

const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" });

/** A day as a short label for a picker's row: "Mon, Oct 13". */
export function dayLabel(day: DayString) {
  return weekdayFormat.format(dayDate(day));
}
