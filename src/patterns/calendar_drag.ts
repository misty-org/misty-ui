/** Dragging on a calendar: the gesture, and where what is dragged lands. */
import "./calendar_drag.css";
import * as React from "react";
import { addDays, dayDate, dayString, type DayString } from "./day_strings";

export const DAY_MINUTES = 24 * 60;
/** Every drag lands on a quarter of an hour. */
export const STEP_MINUTES = 15;

/** Days on the calendar, whole ones or from a minute of the first to a minute of the last. */
export interface CalendarRange {
  day: DayString;
  lastDay: DayString;
  /** Minutes from midnight (0 to 1440). Both are left out when it takes whole days. */
  startMinute?: number;
  endMinute?: number;
}

/**
 * What a drag did to an item, as how far it went, so it holds for every repeat of one:
 * - `shift`: its start and its end moved by these minutes, whole days for an all-day item.
 * - `all-day`: it was dropped over the hours, and takes whole days from now on.
 * - `timed`: an all-day item was dropped on the hours, at this minute of the day.
 */
export type CalendarChange =
  | { id: string; kind: "shift"; startBy: number; endBy: number }
  | { id: string; kind: "all-day"; daysBy: number }
  | { id: string; kind: "timed"; daysBy: number; startMinute: number };

/** Where the pointer is on a calendar. */
export interface CalendarPoint {
  day: DayString;
  /** The minute of the day, not yet on a step. */
  minute: number;
  /** Over the row of whole days, or in a month. */
  whole: boolean;
}

export function daysApart(from: DayString, to: DayString): number {
  return Math.round((dayDate(to).getTime() - dayDate(from).getTime()) / 86_400_000);
}

export function dayAfter(day: DayString, count: number): DayString {
  return dayString(addDays(dayDate(day), count));
}

function snap(minutes: number): number {
  return Math.round(minutes / STEP_MINUTES) * STEP_MINUTES;
}

type TimedRange = Required<CalendarRange>;

export function isTimed(range: CalendarRange): range is TimedRange {
  return range.startMinute !== undefined && range.endMinute !== undefined;
}

/** A range from minutes counted on from midnight of `day`. An end at midnight stays on its day. */
function rangeFrom(day: DayString, start: number, end: number): TimedRange {
  const first = Math.floor(start / DAY_MINUTES);
  const last = Math.max(first, Math.ceil(end / DAY_MINUTES) - 1);
  return {
    day: dayAfter(day, first),
    startMinute: start - first * DAY_MINUTES,
    lastDay: dayAfter(day, last),
    endMinute: end - last * DAY_MINUTES,
  };
}

/** How many minutes from midnight of the range's first day a timed range ends. */
function endOf(range: TimedRange): number {
  return daysApart(range.day, range.lastDay) * DAY_MINUTES + range.endMinute;
}

/** The part of a timed range on one day, or null when it doesn't reach it. */
export function rangeOn(
  range: CalendarRange,
  day: DayString,
): { startMinute: number; endMinute: number } | null {
  if (!isTimed(range) || day < range.day || day > range.lastDay) return null;
  return {
    startMinute: day === range.day ? range.startMinute : 0,
    endMinute: day === range.lastDay ? range.endMinute : DAY_MINUTES,
  };
}

/** Where a drag has taken an item: where it would stand, and the change that puts it there. */
export interface CalendarLanding {
  at: CalendarRange;
  change: CalendarChange | null;
}

/** Moves an item from where it was taken hold of to where the pointer is, keeping its length. */
export function movedTo(
  id: string,
  from: CalendarRange,
  grab: CalendarPoint,
  to: CalendarPoint,
  wholeOnly = false,
): CalendarLanding {
  const daysBy = daysApart(grab.day, to.day);
  const shift = (minutes: number): CalendarChange | null =>
    minutes ? { id, kind: "shift", startBy: minutes, endBy: minutes } : null;
  if (!isTimed(from)) {
    if (to.whole || wholeOnly) {
      const at = { day: dayAfter(from.day, daysBy), lastDay: dayAfter(from.lastDay, daysBy) };
      return { at, change: shift(daysBy * DAY_MINUTES) };
    }
    const startMinute = Math.max(
      0,
      Math.min(DAY_MINUTES - 2 * STEP_MINUTES, Math.floor(to.minute / STEP_MINUTES) * STEP_MINUTES),
    );
    return {
      at: rangeFrom(to.day, startMinute, startMinute + 2 * STEP_MINUTES),
      change: { id, kind: "timed", daysBy: daysApart(from.day, to.day), startMinute },
    };
  }
  if (to.whole && !grab.whole) {
    const at = { day: dayAfter(from.day, daysBy), lastDay: dayAfter(from.lastDay, daysBy) };
    return { at, change: { id, kind: "all-day", daysBy } };
  }
  // A move straight across keeps a time that isn't on a step.
  const across = grab.whole || Math.abs(to.minute - grab.minute) < STEP_MINUTES / 2;
  const start = across
    ? from.startMinute
    : Math.max(
        0,
        Math.min(DAY_MINUTES - STEP_MINUTES, snap(from.startMinute + to.minute - grab.minute)),
      );
  const by = daysBy * DAY_MINUTES + start - from.startMinute;
  return { at: rangeFrom(from.day, from.startMinute + by, endOf(from) + by), change: shift(by) };
}

/** Pulls one end of an item to the pointer, down to a quarter of an hour or a single day. */
export function resizedTo(
  id: string,
  from: CalendarRange,
  edge: "start" | "end",
  grab: CalendarPoint,
  to: CalendarPoint,
): CalendarLanding {
  const daysBy = daysApart(grab.day, to.day);
  const changed = (startBy: number, endBy: number): CalendarChange | null =>
    startBy || endBy ? { id, kind: "shift", startBy, endBy } : null;
  if (!isTimed(from)) {
    const long = daysApart(from.day, from.lastDay);
    const startBy = edge === "start" ? Math.min(long, daysBy) : 0;
    const endBy = edge === "end" ? Math.max(-long, daysBy) : 0;
    return {
      at: { day: dayAfter(from.day, startBy), lastDay: dayAfter(from.lastDay, endBy) },
      change: changed(startBy * DAY_MINUTES, endBy * DAY_MINUTES),
    };
  }
  const start = from.startMinute;
  const end = endOf(from);
  const by = daysBy * DAY_MINUTES + to.minute - grab.minute;
  if (Math.abs(by) < STEP_MINUTES / 2) return { at: from, change: null };
  if (edge === "start") {
    const next = Math.min(snap(start + by), end - STEP_MINUTES);
    return { at: rangeFrom(from.day, next, end), change: changed(next - start, 0) };
  }
  const next = Math.max(snap(end + by), start + STEP_MINUTES);
  return { at: rangeFrom(from.day, start, next), change: changed(0, next - end) };
}

/** The hours or the days a pointer was drawn across, in either direction. */
export function drawnRange(grab: CalendarPoint, to: CalendarPoint): CalendarRange {
  if (grab.whole) {
    return to.day < grab.day
      ? { day: to.day, lastDay: grab.day }
      : { day: grab.day, lastDay: to.day };
  }
  const from = Math.floor(grab.minute / STEP_MINUTES) * STEP_MINUTES;
  const reach =
    daysApart(grab.day, to.day) * DAY_MINUTES + Math.max(0, Math.min(DAY_MINUTES, to.minute));
  return reach >= from
    ? rangeFrom(
        grab.day,
        from,
        Math.max(from + STEP_MINUTES, Math.ceil(reach / STEP_MINUTES) * STEP_MINUTES),
      )
    : rangeFrom(
        grab.day,
        Math.floor(reach / STEP_MINUTES) * STEP_MINUTES,
        from + STEP_MINUTES,
      );
}

/** The day of the column under `x`, or of the nearest one. */
export function dayUnder(within: Element, x: number): DayString | null {
  const columns = [...within.querySelectorAll<HTMLElement>("[data-calendar-column]")];
  const under = columns.find((column) => x < column.getBoundingClientRect().right);
  return (under ?? columns.at(-1))?.dataset.calendarColumn ?? null;
}

const THRESHOLD = 4;

export interface CalendarGesture {
  cursor: "move" | "rows" | "columns" | "draw";
  /** Called on every frame of the drag, so it also follows a calendar that scrolls under it. */
  onDrag: (x: number, y: number) => void;
  /** Called once a drag that started ends, with whether it was let go of rather than cancelled. */
  onEnd: (dropped: boolean) => void;
}

/**
 * Follows a press on a calendar with plain pointer events, never the browser's own drag and drop,
 * which a desktop shell keeps for itself. A press that hardly moves stays a click; Escape puts
 * everything back.
 */
export function useCalendarGesture() {
  const stop = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => stop.current?.(), []);
  return React.useCallback((press: React.PointerEvent<HTMLElement>, gesture: CalendarGesture) => {
    // A finger scrolls the calendar.
    if (press.button !== 0 || press.pointerType === "touch") return;
    // An edge of an item sits inside it, and has already begun its own drag.
    if (press.target instanceof Element && !press.currentTarget.dataset.calendarEdge) {
      if (press.target.closest("[data-calendar-edge]")) return;
    }
    stop.current?.();
    const { pointerId } = press;
    const origin = { x: press.clientX, y: press.clientY };
    let point = origin;
    let active = false;
    let frame = 0;

    const tick = () => {
      gesture.onDrag(point.x, point.y);
      frame = requestAnimationFrame(tick);
    };
    const end = (dropped: boolean) => {
      stop.current = null;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", cancel, true);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("dragstart", keep, true);
      if (!active) return;
      delete document.documentElement.dataset.calendarDrag;
      // Letting go also clicks whatever is there.
      const guard = (click: MouseEvent) => {
        if (click.detail === 0) return;
        click.preventDefault();
        click.stopImmediatePropagation();
      };
      window.addEventListener("click", guard, true);
      setTimeout(() => window.removeEventListener("click", guard, true), 50);
      gesture.onEnd(dropped);
    };
    const cancel = () => end(false);
    const keep = (event: Event) => event.preventDefault();
    const key = (event: KeyboardEvent) => {
      if (!active || event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      cancel();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      if (event.buttons === 0) return cancel();
      point = { x: event.clientX, y: event.clientY };
      if (active || Math.hypot(point.x - origin.x, point.y - origin.y) < THRESHOLD) return;
      active = true;
      window.getSelection()?.removeAllRanges();
      document.documentElement.dataset.calendarDrag = gesture.cursor;
      tick();
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      point = { x: event.clientX, y: event.clientY };
      if (active) gesture.onDrag(point.x, point.y);
      end(true);
    };
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", cancel, true);
    window.addEventListener("blur", cancel);
    window.addEventListener("keydown", key, true);
    window.addEventListener("dragstart", keep, true);
    stop.current = cancel;
  }, []);
}
