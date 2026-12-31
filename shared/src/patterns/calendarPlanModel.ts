/** Shared private calendar week and phone day plan data model and pure formatting helpers. */
export type CalendarTone = "blue" | "green" | "purple" | "orange" | "yellow" | "red" | "gray";
import { addDays, dayDate, dayString, type DayString } from "./dayStrings";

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
  /** Its own color, instead of the one its kind has. */
  tone?: CalendarTone;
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
  /** Where it is, under its time when there is room. */
  place?: string;
  /** Its own color, instead of the one its kind has. */
  tone?: CalendarTone;
}

/** An event that takes whole days, drawn over the hours as one bar across the days it covers. */
export interface CalendarAllDayEvent {
  id: string;
  title: string;
  /** The first day it covers. */
  day: DayString;
  /** The last day it covers, the same as `day` for a single one. */
  lastDay: DayString;
  /** Its own color, instead of the one its kind has. */
  tone?: CalendarTone;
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
  /** Where it is, under its time when there is room. */
  place?: string;
  /** Its own color, instead of the one its kind has. */
  tone?: CalendarTone;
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

/** Consecutive days from `first` on, without Saturdays and Sundays when `weekends` is false. */
export function daysFrom(first: DayString, count: number, weekends = true): readonly DayString[] {
  const start = dayDate(first);
  const days = Array.from({ length: count }, (_, index) => addDays(start, index));
  const shown = weekends ? days : days.filter((day) => day.getDay() % 6 !== 0);
  return (shown.length ? shown : days).map(dayString);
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

/** How a person wants times told: as their locale does, or to twelve or twenty-four hours. */
export type ClockFormat = "auto" | "12" | "24";

let clockFormat: ClockFormat = "auto";
let twelveHours: boolean | undefined;

/** Sets how every time on a calendar is told from now on. What is on screen has to draw again. */
export function setClockFormat(format: ClockFormat): void {
  clockFormat = format;
}

/** Whether hours are counted to twelve, by choice or by the person's own locale. */
function countsToTwelve(): boolean {
  if (clockFormat !== "auto") return clockFormat === "12";
  twelveHours ??= Boolean(
    new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12,
  );
  return twelveHours;
}

/** A time as the person's locale tells it, as short as it can be: "8 AM", "8:30 PM" or "20:30". */
export function formatClock(minute: number): string {
  if (!countsToTwelve()) return formatMinuteOfDay(minute % (24 * 60));
  const [time, half] = clockParts(minute);
  return `${time} ${half}`;
}

function clockParts(minute: number): [time: string, half: "AM" | "PM"] {
  const rounded = Math.max(0, Math.round(minute)) % (24 * 60);
  const hour = Math.floor(rounded / 60);
  const mins = rounded % 60;
  const time = `${hour % 12 || 12}${mins ? `:${String(mins).padStart(2, "0")}` : ""}`;
  return [time, hour < 12 ? "AM" : "PM"];
}

/** A range as the person's locale tells it, naming the half of the day once: "8–9 AM". */
export function formatClockRange(startMinute: number, endMinute: number): string {
  if (!countsToTwelve()) return `${formatClock(startMinute)}–${formatClock(endMinute)}`;
  const [start, startHalf] = clockParts(startMinute);
  const [end, endHalf] = clockParts(endMinute);
  return startHalf === endHalf
    ? `${start}–${end} ${endHalf}`
    : `${start} ${startHalf}–${end} ${endHalf}`;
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
