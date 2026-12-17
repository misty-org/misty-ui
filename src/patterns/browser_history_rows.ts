// Ported from Orca browser-pane/history/browser-history-view-rows.ts and
// BrowserHistoryDialog.tsx. MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
export type BrowserHistoryClearRange = "hour" | "today" | "all";
export interface BrowserHistoryVisit {
  url: string;
  title: string;
  lastVisitedAt: number;
}
export type BrowserHistoryDay = {
  startsAt: number;
  rows: BrowserHistoryVisit[];
};
export interface BrowserHistoryTools {
  enabled: boolean;
  visits: readonly BrowserHistoryVisit[];
  remove(urls: readonly string[]): (() => void) | undefined;
}

function startOfLocalDay(time: number) {
  return new Date(time).setHours(0, 0, 0, 0);
}

// Require every search word to appear somewhere in the title or address.
// Do not offer open tabs that have never been visited in this view.
export function listBrowserHistoryRows(
  visits: readonly BrowserHistoryVisit[],
  query: string,
) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return visits
    .filter((row) => {
      const text = (row.title + "\n" + row.url).toLowerCase();
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => b.lastVisitedAt - a.lastVisitedAt);
}

export function groupBrowserHistoryRowsByDay(
  rows: readonly BrowserHistoryVisit[],
): BrowserHistoryDay[] {
  const days: BrowserHistoryDay[] = [];
  for (const row of rows) {
    const startsAt = startOfLocalDay(row.lastVisitedAt);
    const day = days.at(-1);
    if (day?.startsAt === startsAt) day.rows.push(row);
    else days.push({ startsAt, rows: [row] });
  }
  return days;
}

export function browserHistoryClearSince(
  range: BrowserHistoryClearRange,
  now = Date.now(),
) {
  if (range === "hour") return now - 60 * 60 * 1000;
  return range === "today" ? startOfLocalDay(now) : undefined;
}

const dayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
export const timeFormat = new Intl.DateTimeFormat(undefined, {
  timeStyle: "short",
});
export function dayLabel(startsAt: number, now = Date.now()) {
  const today = startOfLocalDay(now);
  if (startsAt === today) return "Today";
  if (startsAt === startOfLocalDay(today - 1)) return "Yesterday";
  return dayFormat.format(startsAt);
}
