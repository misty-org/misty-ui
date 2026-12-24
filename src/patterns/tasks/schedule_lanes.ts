import { addDays, dayDate, dayString, weekStartOf, type DayString, type WeekStart } from "../day_strings";

/** The days something takes, both ends included. */
export type DaySpan = { start: DayString; end: DayString };

export function daysBetween(from: DayString, to: DayString) {
  return Math.round((dayDate(to).getTime() - dayDate(from).getTime()) / 86_400_000);
}

/** The first days of the weeks a month touches. `month` is any day in it. */
export function monthWeeks(month: DayString, weekStart: WeekStart): DayString[] {
  const shown = dayDate(month);
  const last = new Date(shown.getFullYear(), shown.getMonth() + 1, 0);
  const weeks: DayString[] = [];
  for (let day = weekStartOf(new Date(shown.getFullYear(), shown.getMonth(), 1), weekStart); day <= last; day = addDays(day, 7))
    weeks.push(dayString(day));
  return weeks;
}

/** Where a span is drawn in a week: from one of its days to another, 0 to 6, in a lane of its own. */
export type PlacedSpan<Item> = { item: Item; from: number; to: number; lane: number };

export function placeWeek<Item extends DaySpan>(items: ReadonlyArray<Item>, weekFirst: DayString): PlacedSpan<Item>[] {
  const weekLast = dayString(addDays(dayDate(weekFirst), 6));
  const inWeek = items
    .filter((item) => item.start <= weekLast && item.end >= weekFirst)
    .sort((a, b) => a.start.localeCompare(b.start) || daysBetween(b.start, b.end) - daysBetween(a.start, a.end));
  const lanes: number[] = [];
  return inWeek.map((item) => {
    const from = Math.max(0, daysBetween(weekFirst, item.start));
    const to = Math.min(6, daysBetween(weekFirst, item.end));
    let lane = lanes.findIndex((end) => end < from);
    if (lane < 0) {
      lane = lanes.length;
      lanes.push(to);
    } else lanes[lane] = to;
    return { item, from, to, lane };
  });
}
