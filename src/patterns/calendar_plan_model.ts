/** Shared private calendar week and phone day plan data model and pure formatting helpers. */
import { addDays, dayDate, dayString, type DayString } from "./day_strings";

export type { DayString };

export interface CalendarDueItem {
  id: string;
  title: string;
  /** Day the assignment or task is due. */
  dueDay: DayString;
  /** Optional formatted due time label, e.g. "17:00". */
  dueTimeLabel?: string;
  /** Optional course, project, or Space name. */
  source?: string;
  /** Optional external or internal URL for the due item. */
  href?: string;
  /** Optional label for the linked page or resource. */
  linkLabel?: string;
  /** True when remaining usable hours before dueDay are insufficient. */
  shortfall?: boolean;
  /** Missing time in minutes for the shortfall callout. */
  shortfallMinutes?: number;
  /** Short plain-language explanation of what won't fit. */
  shortfallReason?: string;
  completed?: boolean;
}

export interface CalendarMutedEvent {
  id: string;
  title: string;
  day: DayString;
  /** Minutes from midnight (0 to 1440). */
  startMinute: number;
  /** Minutes from midnight (0 to 1440). */
  endMinute: number;
  /** Optional source calendar name or location. */
  calendarName?: string;
}

export interface CalendarAttachedPage {
  id: string;
  title: string;
}

export interface CalendarWorkSession {
  id: string;
  title: string;
  day: DayString;
  /** Minutes from midnight (0 to 1440). */
  startMinute: number;
  /** Minutes from midnight (0 to 1440). */
  endMinute: number;
  /** Whether the session belongs to the owner or a Bot. */
  actor: "owner" | "bot";
  /** Display name of the Bot when actor is "bot". */
  botName?: string;
  /** Deterministic seed for BotIcon when actor is "bot". */
  botSeed?: string;
  /** The face the owner picked, instead of the one `botSeed` gives. */
  botVariant?: string;
  /** Optional engine mark id for AgentFace when actor is "bot". */
  botMark?: string;
  /** Whether this work session has been completed. */
  completed?: boolean;
  /** Optional note shown when the session was moved from another slot. */
  movedNote?: string;
  /** Optional linked Space page or note attached to this work session. */
  attachedPage?: CalendarAttachedPage;
  /** Optional linked due item id. */
  dueItemId?: string;
}

export interface UsableHoursRange {
  /** Inclusive start hour (0 to 23). */
  startHour: number;
  /** Exclusive end hour (1 to 24). */
  endHour: number;
}

export interface UsableHoursWindow extends UsableHoursRange {
  /** Optional per-weekday overrides keyed by Date.getDay() (0 = Sunday, 6 = Saturday). */
  byWeekday?: Partial<Record<number, UsableHoursRange | null>>;
}

/** Returns the 7 consecutive DayStrings starting at weekStart. */
export function weekDaysFrom(weekStart: DayString): readonly DayString[] {
  const first = dayDate(weekStart);
  return Array.from({ length: 7 }, (_, index) => dayString(addDays(first, index)));
}

/** Formats minutes from midnight as 24-hour "HH:MM". */
export function formatMinuteOfDay(minute: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(minute)));
  const hours = Math.floor(clamped / 60);
  const mins = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

/** Formats an hour number (0..23) as "HH:00". */
export function formatHourLabel(hour: number): string {
  return `${String(Math.max(0, Math.min(23, hour))).padStart(2, "0")}:00`;
}

/** Formats a minute range as "HH:MM – HH:MM". */
export function formatMinuteRange(startMinute: number, endMinute: number): string {
  return `${formatMinuteOfDay(startMinute)} – ${formatMinuteOfDay(endMinute)}`;
}

/** Formats a duration in minutes as "45m", "2h", or "1h 30m". */
export function formatShortDuration(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/** Returns whether a given hour on a day falls within the configured usable hours window. */
export function isHourUsable(
  day: DayString,
  hour: number,
  window?: UsableHoursWindow,
): boolean {
  if (!window) return true;
  const weekday = dayDate(day).getDay();
  const override = window.byWeekday ? window.byWeekday[weekday] : undefined;
  if (override === null) return false;
  const range = override ?? window;
  return hour >= range.startHour && hour < range.endHour;
}

/** Extracts incomplete due items flagged as shortfall. */
export function shortfallDueItems(items: readonly CalendarDueItem[]): readonly CalendarDueItem[] {
  return items.filter((item) => Boolean(item.shortfall) && !item.completed);
}
