import * as React from "react";
import { cn } from "../classNames";
import { Pressable } from "../controls/Pressable";
import { useNow } from "../hooks/useNow";
import {
  CalendarEdge,
  CalendarLineBlock,
  calendarNowFill,
  placeCalendarLines,
  type CalendarLine,
} from "./CalendarBlock";
import { calendarTones, zoneNow, type CalendarPlacing } from "./CalendarWeekGrid";
import {
  DAY_MINUTES,
  dayAfter,
  dayUnder,
  drawnRange,
  movedTo,
  resizedTo,
  useCalendarGesture,
  type CalendarChange,
  type CalendarLanding,
  type CalendarPoint,
  type CalendarRange,
} from "./calendarDrag";
import {
  daysFrom,
  type CalendarAllDayEvent,
  type CalendarDueItem,
  type CalendarMutedEvent,
  type CalendarWorkSession,
} from "@misty-ui/shared/patterns/calendarPlanModel";
import {
  addDays,
  dayDate,
  dayString,
  weekNumberOf,
  weekStartOf,
  type DayString,
  type WeekStart,
} from "@misty-ui/shared/patterns/dayStrings";

const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const monthDayFormat = new Intl.DateTimeFormat(undefined, { month: "long", day: "numeric" });
const fullDayFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
});

export interface CalendarMonthGridProps {
  /** The month shown, as any day in it. */
  month: DayString;
  weekStart?: WeekStart;
  /** Leaves Saturdays and Sundays out when false. */
  weekends?: boolean;
  /** Starts each week with its number. */
  weekNumbers?: boolean;
  events?: readonly CalendarMutedEvent[];
  allDayEvents?: readonly CalendarAllDayEvent[];
  sessions?: readonly CalendarWorkSession[];
  dueItems?: readonly CalendarDueItem[];
  /** Override for the current day; defaults to today in `timeZone`. */
  today?: DayString;
  timeZone?: string;
  /** The item open beside the grid, by its id. */
  selectedId?: string;
  /** Items picked together, each filled as the open one is. */
  pickedIds?: readonly string[];
  /** Something dragged over the calendar from outside it, drawn where it would land. */
  placing?: CalendarPlacing | null;
  onOpenEvent?: (event: CalendarMutedEvent) => void;
  onOpenAllDayEvent?: (event: CalendarAllDayEvent) => void;
  onSelectSession?: (session: CalendarWorkSession) => void;
  onOpenDueItem?: (item: CalendarDueItem) => void;
  /** Called when a day's number, or the "2 more" under its items, is pressed. */
  onOpenDay?: (day: DayString) => void;
  /** Called with the days drawn across the empty calendar, and with a day that is double-clicked. */
  onAdd?: (range: CalendarRange) => void;
  /** Called when the empty calendar is clicked once. */
  onPressEmpty?: () => void;
  /** Lets items be dragged to another day, keeping their time, and whole days pulled by their ends. */
  onReschedule?: (change: CalendarChange) => void;
  /** Called when a drag takes hold of an item, before anything moves. */
  onHold?: (id: string) => void;
  label?: string;
  className?: string;
}

/** What is being dragged over the month, and where it would land. */
interface Held {
  /** Empty for new days being drawn. */
  id: string;
  how: "move" | "resize" | "draw";
  landing: CalendarLanding;
}

/** How many one-line items fit under the day's number in a week of the month. */
function useRoomForLines(grid: React.RefObject<HTMLDivElement | null>) {
  const [room, setRoom] = React.useState(4);
  React.useLayoutEffect(() => {
    const element = grid.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const week = element.querySelector<HTMLElement>("[data-calendar-week]");
      const number = week?.querySelector<HTMLElement>("[data-month-number]");
      const line = week?.querySelector<HTMLElement>("[data-month-line]");
      if (!week || !number || !line || !week.clientHeight) return;
      setRoom(
        Math.max(1, Math.floor((week.clientHeight - number.offsetHeight) / line.offsetHeight)),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [grid]);
  return room;
}

/**
 * A private calendar's month, filling the room it is given: the weekdays over six weeks of days,
 * each with its number at the end (today's on red, the first of a month with its name) and its
 * items a line each, in the same colors as `CalendarWeekGrid`. What takes whole days is a tinted
 * bar across them, what has a time is its bar, time and title, and what doesn't fit is counted
 * ("2 more"), which opens the day. With `onReschedule` an item is dragged to another day, and with
 * `onAdd` new days are drawn on the empty calendar. Days of the months either side sit back. It is flush, with no
 * frame or title of its own. A small month to pick a day from is `MonthGrid`.
 *
 * ```tsx
 * <CalendarMonthGrid month="2026-12-24" events={events} sessions={sessions} dueItems={due}
 *   onOpenEvent={open} onOpenDay={showDay} onAdd={add} onReschedule={move} />
 * ```
 */
export function CalendarMonthGrid({
  month,
  weekStart = 1,
  weekends = true,
  weekNumbers = false,
  events = [],
  allDayEvents = [],
  sessions = [],
  dueItems = [],
  today: givenToday,
  timeZone,
  selectedId,
  pickedIds = [],
  placing,
  onOpenEvent,
  onOpenAllDayEvent,
  onSelectSession,
  onOpenDueItem,
  onOpenDay,
  onAdd,
  onPressEmpty,
  onReschedule,
  onHold,
  label = "Private calendar month",
  className,
}: CalendarMonthGridProps) {
  const now = zoneNow(useNow(), timeZone);
  const today = givenToday ?? now.day;
  const shown = dayDate(month);
  const start = weekStartOf(new Date(shown.getFullYear(), shown.getMonth(), 1), weekStart);
  const weeks = Array.from({ length: 6 }, (_, index) =>
    daysFrom(dayString(addDays(start, index * 7)), 7, weekends),
  );
  const grid = React.useRef<HTMLDivElement>(null);
  const room = useRoomForLines(grid);
  const isPast = (day: DayString, endMinute: number) =>
    day < today || (day === today && endMinute <= now.minute);

  const [dragged, setHeld] = React.useState<Held | null>(null);
  const held: Held | null =
    dragged ?? (placing ? { id: "", how: "draw", landing: { at: placing.at, change: null } } : null);
  const follow = useCalendarGesture();
  const latest = React.useRef({ onAdd, onReschedule, onHold });
  latest.current = { onAdd, onReschedule, onHold };
  const movable = Boolean(onReschedule);

  const pointAt = (x: number, y: number): CalendarPoint | null => {
    const rows = [...(grid.current?.querySelectorAll<HTMLElement>("[data-calendar-week]") ?? [])];
    const row = rows.find((week) => y < week.getBoundingClientRect().bottom) ?? rows.at(-1);
    const day = row && dayUnder(row, x);
    return day ? { day, minute: 0, whole: true } : null;
  };
  const hold = (next: Held) =>
    setHeld((current) =>
      current && JSON.stringify(current) === JSON.stringify(next) ? current : next,
    );

  /** Takes hold of an item by its middle, or by the end it is pulled by. */
  const grab = (
    press: React.PointerEvent<HTMLElement>,
    line: CalendarLine,
    edge?: "start" | "end",
  ) => {
    const start = pointAt(press.clientX, press.clientY);
    if (!start) return;
    const from = { day: line.day, lastDay: line.lastDay };
    let landing: CalendarLanding | null = null;
    follow(press, {
      cursor: edge ? "columns" : "move",
      onDrag: (x, y) => {
        if (!landing) latest.current.onHold?.(line.id);
        const to = pointAt(x, y);
        if (!to) return;
        landing = edge
          ? resizedTo(line.id, from, edge, start, to)
          : movedTo(line.id, from, start, to, true);
        hold({ id: line.id, how: edge ? "resize" : "move", landing });
      },
      onEnd: (dropped) => {
        setHeld(null);
        if (dropped && landing?.change) latest.current.onReschedule?.(landing.change);
      },
    });
  };

  /** Draws new days from an empty place on. */
  const draw = (press: React.PointerEvent<HTMLElement>) => {
    const start = pointAt(press.clientX, press.clientY);
    if (!start) return;
    let at: CalendarRange | null = null;
    follow(press, {
      cursor: "draw",
      onDrag: (x, y) => {
        const to = pointAt(x, y);
        if (!to) return;
        at = drawnRange(start, to);
        hold({ id: "", how: "draw", landing: { at, change: null } });
      },
      onEnd: (dropped) => {
        setHeld(null);
        if (dropped && at) latest.current.onAdd?.(at);
      },
    });
  };

  /** The items as they stand during a drag: one that moves is drawn where it would land as well. */
  const whileHeld = (line: CalendarLine): CalendarLine[] => {
    if (!held || line.id !== held.id) return [line];
    const { change } = held.landing;
    if (change?.kind !== "shift") return [line];
    const landed = {
      ...line,
      day: dayAfter(line.day, change.startBy / DAY_MINUTES),
      lastDay: dayAfter(line.lastDay, change.endBy / DAY_MINUTES),
      lifted: true,
    };
    return held.how === "resize" ? [landed] : [{ ...line, held: true }, landed];
  };

  const dueIds = new Set(dueItems.map((item) => item.id));
  const items: CalendarLine[] = [
    ...allDayEvents.map((event) => ({
      id: event.id,
      title: event.title,
      tone: event.tone ?? calendarTones.event,
      day: event.day,
      lastDay: event.lastDay,
      past: event.lastDay < today,
      onOpen: onOpenAllDayEvent && (() => onOpenAllDayEvent(event)),
    })),
    ...dueItems.map((item) => ({
      id: item.id,
      title: item.title,
      tone: item.tone ?? calendarTones.due,
      day: item.dueDay,
      lastDay: item.dueDay,
      done: item.completed,
      past: item.dueDay < today,
      shortfall: item.shortfall,
      href: item.href,
      onOpen: onOpenDueItem && (() => onOpenDueItem(item)),
    })),
    ...events.map((event) => ({
      id: event.id,
      title: event.title,
      tone: event.tone ?? calendarTones.event,
      day: event.day,
      lastDay: event.day,
      startMinute: event.startMinute,
      past: isPast(event.day, event.endMinute),
      onOpen: onOpenEvent && (() => onOpenEvent(event)),
    })),
    ...sessions.map((session) => ({
      id: session.id,
      title: session.title,
      tone:
        session.tone ?? (session.actor === "bot" ? calendarTones.bot : calendarTones.session),
      day: session.day,
      lastDay: session.day,
      startMinute: session.startMinute,
      done: session.completed,
      past: isPast(session.day, session.endMinute),
      onOpen: onSelectSession && (() => onSelectSession(session)),
    })),
  ];
  const lines = items.flatMap(whileHeld);
  if (held?.how === "draw") {
    lines.push({
      id: "",
      title: (!dragged && placing?.title) || "New item",
      tone: (!dragged && placing?.tone) || "gray",
      ...held.landing.at,
      lifted: true,
    });
  }
  const target = held && (held.how === "draw" || held.landing.change) ? held.landing.at : null;
  const columns = { gridTemplateColumns: `repeat(${weeks[0]!.length}, minmax(0, 1fr))` };

  return (
    <section
      aria-label={label}
      data-slot="calendar-month-grid"
      className={cn("flex min-h-0 min-w-0 flex-1 flex-col", className)}
    >
      <div aria-hidden="true" className="grid shrink-0 border-b border-charcoal-border" style={columns}>
        {weeks[0]!.map((day) => (
          <span
            key={day}
            className={cn(
              "flex h-8 items-center justify-center text-caption",
              today >= weeks[0]![0]! &&
                today <= weeks[5]!.at(-1)! &&
                dayDate(day).getDay() === dayDate(today).getDay()
                ? "font-medium text-cream-bright"
                : "text-cream-muted",
            )}
          >
            {weekdayFormat.format(dayDate(day))}
          </span>
        ))}
      </div>
      <div ref={grid} className="grid min-h-0 flex-1 auto-rows-fr">
        {weeks.map((days) => {
          const placed = placeCalendarLines(lines, days);
          const counts = days.map((_, index) =>
            placed.reduce(
              (most, item) =>
                item.start <= index && item.end >= index ? Math.max(most, item.row + 1) : most,
              0,
            ),
          );
          // A day with more than fits gives its last line to the count of the rest.
          const limit = (index: number) => (counts[index]! > room ? room - 1 : room);
          const fits = (item: (typeof placed)[number]) =>
            days.every((_, index) => index < item.start || index > item.end || item.row < limit(index));
          const hiddenOn = (index: number) =>
            placed.filter((item) => item.start <= index && item.end >= index && !fits(item)).length;
          return (
            <div
              key={days[0]}
              data-calendar-week={days[0]}
              className="relative min-h-0 overflow-hidden border-b border-charcoal-border last:border-b-0"
            >
              <div className="absolute inset-0 grid" style={columns}>
                {days.map((day) => {
                  const cell = cn(
                    "block size-full border-l border-charcoal-border first:border-l-0",
                    target && day >= target.day && day <= target.lastDay && "bg-row-hover",
                  );
                  return onAdd ? (
                    <button
                      key={day}
                      type="button"
                      tabIndex={-1}
                      data-calendar-column={day}
                      aria-label={`Add on ${fullDayFormat.format(dayDate(day))}`}
                      onPointerDown={draw}
                      onDoubleClick={() => onAdd({ day, lastDay: day })}
                      onClick={(event) => {
                        // A click with no pointer behind it comes from a screen reader.
                        if (event.detail === 0) onAdd({ day, lastDay: day });
                        else onPressEmpty?.();
                      }}
                      className={cn(cell, "cursor-default outline-none")}
                    />
                  ) : (
                    <span key={day} data-calendar-column={day} className={cell} />
                  );
                })}
              </div>
              <div className="pointer-events-none relative grid" style={columns}>
                {days.map((day, index) => {
                  const date = dayDate(day);
                  const outside = date.getMonth() !== shown.getMonth();
                  const isToday = day === today;
                  const number = (
                    <span
                      className={cn(
                        "grid h-5 min-w-5 place-items-center rounded-sm px-0.5 text-caption tabular-nums",
                        isToday
                          ? cn("font-semibold", calendarNowFill)
                          : outside
                            ? "text-cream-muted opacity-60"
                            : "text-cream",
                        date.getDate() === 1 && "font-medium",
                      )}
                    >
                      {date.getDate() === 1 && !isToday ? monthDayFormat.format(date) : date.getDate()}
                    </span>
                  );
                  return (
                    <span
                      key={day}
                      data-month-number={day}
                      style={{ gridColumn: index + 1, gridRow: 1 }}
                      className="flex h-7 items-center justify-end px-1"
                    >
                      {weekNumbers && index === 0 ? (
                        <span className="flex-1 pl-1 text-micro tabular-nums text-cream-muted">
                          {`W${weekNumberOf(day)}`}
                        </span>
                      ) : null}
                      {onOpenDay ? (
                        <Pressable
                          wash="text"
                          aria-label={fullDayFormat.format(date)}
                          onClick={() => onOpenDay(day)}
                          className="pointer-events-auto"
                        >
                          {number}
                        </Pressable>
                      ) : (
                        number
                      )}
                    </span>
                  );
                })}
                {/* Measures one line, whether or not the week has any. */}
                <span
                  aria-hidden="true"
                  data-month-line=""
                  style={{ gridColumn: 1, gridRow: 2 }}
                  className="h-5.5"
                />
                {placed.filter(fits).map((item) => {
                  const { line } = item;
                  const outside = dayDate(days[item.start]!).getMonth() !== shown.getMonth();
                  const drag = movable
                    ? (press: React.PointerEvent<HTMLElement>, edge?: "start" | "end") =>
                        grab(press, line, edge)
                    : undefined;
                  const pull =
                    line.startMinute === undefined && !dueIds.has(line.id) ? drag : undefined;
                  return (
                    <div
                      key={`${line.id}:${item.start}${line.lifted ? ":lifted" : ""}`}
                      onPointerDown={drag && ((press) => drag(press))}
                      style={{
                        gridColumn: `${item.start + 1} / ${item.end + 2}`,
                        gridRow: item.row + 2,
                      }}
                      className={cn(
                        "pointer-events-auto relative h-5.5 min-w-0 pb-0.5",
                        !item.from && "pl-1",
                        !item.to && "pr-1",
                        outside && item.start === item.end && "opacity-60",
                      )}
                    >
                      <CalendarLineBlock
                        line={line}
                        selected={line.id === selectedId || pickedIds.includes(line.id)}
                        from={item.from}
                        to={item.to}
                      />
                      {pull && !item.from ? (
                        <CalendarEdge
                          edge="start"
                          axis="columns"
                          onPress={pull}
                          onOpen={line.onOpen}
                        />
                      ) : null}
                      {pull && !item.to ? (
                        <CalendarEdge
                          edge="end"
                          axis="columns"
                          onPress={pull}
                          onOpen={line.onOpen}
                        />
                      ) : null}
                    </div>
                  );
                })}
                {days.map((day, index) => {
                  const count = hiddenOn(index);
                  if (!count) return null;
                  return (
                    <span
                      key={`more:${day}`}
                      style={{ gridColumn: index + 1, gridRow: room + 1 }}
                      className="flex h-5.5 min-w-0 px-1 pb-0.5"
                    >
                      <Pressable
                        wash="row"
                        aria-label={`${count} more on ${fullDayFormat.format(dayDate(day))}`}
                        disabled={!onOpenDay}
                        onClick={() => onOpenDay?.(day)}
                        className="pointer-events-auto h-5 w-full rounded-sm px-1.5 text-micro text-cream disabled:opacity-100"
                      >
                        {`${count} more`}
                      </Pressable>
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
