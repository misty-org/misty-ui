import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import * as React from "react";
import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { TaskStatusMark, type TaskStatus } from "../../display/TaskMarks";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { Popover, PopoverContent, PopoverTrigger } from "../../overlays/Popover";
import { Tooltip } from "../../overlays/Tooltip";
import {
  addDays,
  dayDate,
  dayString,
  weekStartOf,
  type DayString,
  type WeekStart,
} from "../DatePicker";

/** One task on a `TaskCalendar` or a `TaskTimeline`: from `start` to `end`, both days, inclusive. */
export type ScheduledTask = {
  id: string;
  taskKey: string;
  title: string;
  status: TaskStatus;
  start: DayString;
  end: DayString;
  /** Its subtasks' titles, listed inside its bar; a task with them can't be dragged. */
  children?: ReadonlyArray<string>;
  /** Who has it, at the glyph size, for the timeline's rail. */
  assignee?: React.ReactNode;
  /** A line under its name in the timeline's rail, such as its dates and who has it. */
  detail?: string;
};

const monthFormat = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });
const dayTitleFormat = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" });
const narrowRange = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

function between(from: DayString, to: DayString) {
  return Math.round((dayDate(to).getTime() - dayDate(from).getTime()) / 86_400_000);
}

export function rangeWords(item: Pick<ScheduledTask, "start" | "end">) {
  return item.start === item.end
    ? narrowRange.format(dayDate(item.start))
    : `${narrowRange.format(dayDate(item.start))} – ${narrowRange.format(dayDate(item.end))}`;
}

function closed(status: TaskStatus) {
  return status === "done" || status === "canceled";
}

type Placed = { item: ScheduledTask; from: number; to: number; lane: number };

function placeWeek(items: ReadonlyArray<ScheduledTask>, weekFirst: DayString): Placed[] {
  const weekLast = dayString(addDays(dayDate(weekFirst), 6));
  const inWeek = items
    .filter((item) => item.start <= weekLast && item.end >= weekFirst)
    .sort((a, b) => a.start.localeCompare(b.start) || between(b.start, b.end) - between(a.start, a.end));
  const lanes: number[] = [];
  return inWeek.map((item) => {
    const from = Math.max(0, between(weekFirst, item.start));
    const to = Math.min(6, between(weekFirst, item.end));
    let lane = lanes.findIndex((end) => end < from);
    if (lane < 0) {
      lane = lanes.length;
      lanes.push(to);
    } else lanes[lane] = to;
    return { item, from, to, lane };
  });
}

type Drag = { id: string; grab: DayString; over: DayString | null };

/**
 * A month of tasks, as Kaneo's calendar: the month's weeks from the person's first day of the week,
 * each task a bar from its start to its due date across the days it spans (rounded off where it
 * carries into the week before or after), at most `lanes` bars a week, the rest a "+N more" per
 * day that lists that day's tasks. A bar shows its status mark and name, and its subtasks' titles
 * under them; pressing it opens it, and dragging it (by pointer, never the native drag loop) to
 * another day moves both its dates by the days it moved (`onMove`). Today is filled, weekends sit
 * on a faint fill, and days of the months either side are muted. `wrap` draws each day's tasks as
 * stacked names that wrap instead of bars. Above it, the month with its arrows and Today.
 */
export function TaskCalendar({
  month,
  onMonthChange,
  items,
  weekStart = 1,
  lanes = 3,
  wrap = false,
  onOpen,
  onMove,
  onAddDay,
  label = "Calendar",
}: {
  month: DayString;
  onMonthChange(month: DayString): void;
  items: ReadonlyArray<ScheduledTask>;
  weekStart?: WeekStart;
  /** Bars a week before "+N more"; Infinity shows them all. */
  lanes?: number;
  wrap?: boolean;
  onOpen(id: string): void;
  onMove?(id: string, days: number): void;
  /** Called when the person presses + on a day cell to add a task on that date. */
  onAddDay?(day: DayString): void;
  label?: string;
}) {
  const shown = dayDate(month);
  const first = new Date(shown.getFullYear(), shown.getMonth(), 1);
  const last = new Date(shown.getFullYear(), shown.getMonth() + 1, 0);
  const start = weekStartOf(first, weekStart);
  const weeks: DayString[] = [];
  for (let day = start; day <= last; day = addDays(day, 7)) weeks.push(dayString(day));
  const today = dayString(new Date());
  const [drag, setDrag] = React.useState<Drag | null>(null);
  const dragged = React.useRef(false);
  const stopDrag = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => stopDrag.current?.(), []);
  const root = React.useRef<HTMLDivElement>(null);
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(addDays(start, index)),
  );

  const dayAt = (x: number, y: number) =>
    (document.elementsFromPoint(x, y).find((element) => element instanceof HTMLElement && element.dataset.calendarDay) as
      | HTMLElement
      | undefined)?.dataset.calendarDay ?? null;

  const startDrag = (event: React.PointerEvent, item: ScheduledTask) => {
    if (!onMove || item.children?.length || event.button !== 0) return;
    const grab = dayAt(event.clientX, event.clientY);
    if (!grab) return;
    event.preventDefault();
    const origin = { x: event.clientX, y: event.clientY };
    let moved = false;
    dragged.current = false;
    const onPointerMove = (move: PointerEvent) => {
      if (!moved && Math.hypot(move.clientX - origin.x, move.clientY - origin.y) < 6) return;
      moved = true;
      dragged.current = true;
      setDrag({ id: item.id, grab, over: dayAt(move.clientX, move.clientY) });
    };
    const finish = (up: PointerEvent) => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", cancel);
      stopDrag.current = null;
      setDrag(null);
      if (!moved) return;
      const over = dayAt(up.clientX, up.clientY);
      if (over && over !== grab) onMove(item.id, between(grab, over));
    };
    const cancel = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", cancel);
      stopDrag.current = null;
      setDrag(null);
    };
    stopDrag.current = cancel;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", cancel);
  };

  const bar = (item: ScheduledTask, extra?: string, options?: { wrapTitle?: boolean; showAssignee?: boolean }) => {
    const wrapTitle = wrap || Boolean(options?.wrapTitle);
    const isClosed = closed(item.status);
    return (
      <Tooltip
        content={
          item.children?.length
            ? `${item.taskKey} ${item.title}, ${rangeWords(item)}, with ${item.children.join(", ")}`
            : `${item.taskKey} ${item.title}, ${rangeWords(item)}`
        }
      >
        <button
          type="button"
          data-calendar-task={item.id}
          onPointerDown={(event) => startDrag(event, item)}
          onClick={() => {
            if (dragged.current) {
              dragged.current = false;
              return;
            }
            onOpen(item.id);
          }}
          className={cn(
            "flex w-full min-w-0 flex-col items-stretch rounded-sm px-1.5 py-0.5 text-left text-caption outline-none transition-colors",
            isClosed
              ? "bg-row-hover text-cream-muted hover:bg-control-hover focus-visible:bg-control-hover"
              : "bg-charcoal-card hairline-outline outline-charcoal-border text-cream hover:bg-control-hover focus-visible:bg-control-hover",
            drag?.id === item.id && "opacity-50",
            extra,
          )}
        >
          <span className={cn("flex min-w-0 gap-1", wrapTitle ? "items-start" : "items-center")}>
            <span className={cn("flex shrink-0", wrapTitle && "pt-0.5")}>
              <TaskStatusMark status={item.status} bare />
            </span>
            {wrapTitle ? (
              <span className="min-w-0 flex-1 break-words line-clamp-2">{item.title}</span>
            ) : (
              <OverflowFadeText className="min-w-0 flex-1">{item.title}</OverflowFadeText>
            )}
            {options?.showAssignee && item.assignee ? (
              <span className="flex shrink-0">{item.assignee}</span>
            ) : null}
          </span>
          {wrap && item.children?.length ? (
            <span className="flex flex-col pl-5 text-cream-muted">
              {item.children.map((child, index) => (
                <OverflowFadeText key={index}>{child}</OverflowFadeText>
              ))}
            </span>
          ) : null}
        </button>
      </Tooltip>
    );
  };

  const dayList = (day: DayString, dayItems: ScheduledTask[]) => (
    <div className="flex flex-col gap-1 p-2" aria-label={dayTitleFormat.format(dayDate(day))}>
      {dayItems.map((item) => (
        <React.Fragment key={item.id}>{bar(item)}</React.Fragment>
      ))}
    </div>
  );

  return (
    <div ref={root} data-slot="task-calendar" className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label={label}>
      <div className="flex h-10 shrink-0 items-center gap-2 px-3">
        <Text size="control" weight="semibold" tone="bright" className="shrink-0">
          {monthFormat.format(shown)}
        </Text>
        <Text size="meta" tone="muted" className="min-w-0 flex-1 tabular-nums">
          {items.length ? `${items.length} ${items.length === 1 ? "task" : "tasks"}` : ""}
        </Text>
        <div className="flex items-center gap-0.5">
          <IconButton label="Previous month" onClick={() => onMonthChange(dayString(new Date(shown.getFullYear(), shown.getMonth() - 1, 1)))}>
            <ChevronLeft />
          </IconButton>
          <Button variant="quiet" size="sm" onClick={() => onMonthChange(today)}>
            Today
          </Button>
          <IconButton label="Next month" onClick={() => onMonthChange(dayString(new Date(shown.getFullYear(), shown.getMonth() + 1, 1)))}>
            <ChevronRight />
          </IconButton>
        </div>
      </div>
      <div className="grid shrink-0 grid-cols-7 border-b border-charcoal-border">
        {weekdays.map((name, index) => (
          <span key={index} className="px-2 py-1 text-caption text-cream-muted">
            {name}
          </span>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-fr overflow-y-auto" role="grid" aria-label={monthFormat.format(shown)}>
        {weeks.map((weekFirst) => {
          const days = Array.from({ length: 7 }, (_, index) => dayString(addDays(dayDate(weekFirst), index)));
          const placed = placeWeek(items, weekFirst);
          const visible = wrap ? [] : placed.filter((entry) => entry.lane < lanes);
          const usedLanes = visible.reduce((most, entry) => Math.max(most, entry.lane + 1), 0);
          return (
            <div key={weekFirst} role="row" className="relative grid min-h-24 grid-cols-7 border-b border-charcoal-border">
              {days.map((day) => {
                const date = dayDate(day);
                const outside = date.getMonth() !== shown.getMonth();
                const weekend = date.getDay() === 0 || date.getDay() === 6;
                const dayItems = placed.filter((entry) => entry.item.start <= day && entry.item.end >= day).map((entry) => entry.item);
                const hidden = wrap ? 0 : dayItems.length - visible.filter((entry) => days.indexOf(day) >= entry.from && days.indexOf(day) <= entry.to).length;
                return (
                  <div
                    key={day}
                    role="gridcell"
                    data-calendar-day={day}
                    aria-label={dayTitleFormat.format(date)}
                    className={cn(
                      "group/day flex min-w-0 flex-col gap-1 border-r border-charcoal-border p-1.5 last:border-r-0",
                      day === today ? "bg-control-hover/40" : weekend && "bg-row-hover",
                      drag?.over === day && "bg-control-hover",
                    )}
                  >
                    <span className="flex items-center justify-between">
                      {onAddDay ? (
                        <span className="opacity-0 transition-opacity group-hover/day:opacity-100 focus-within:opacity-100">
                          <IconButton
                            size="sm"
                            label={`Add task on ${dayTitleFormat.format(date)}`}
                            onClick={() => onAddDay(day)}
                          >
                            <Plus />
                          </IconButton>
                        </span>
                      ) : (
                        <span />
                      )}
                      <span
                        className={cn(
                          "grid size-6 place-items-center rounded-full text-caption tabular-nums",
                          day === today ? "bg-cream-bright font-semibold text-charcoal-bg" : outside ? "text-cream-muted" : "text-cream",
                        )}
                      >
                        {date.getDate()}
                      </span>
                    </span>
                    {wrap ? (
                      dayItems.map((item) => <React.Fragment key={item.id}>{bar(item)}</React.Fragment>)
                    ) : (
                      <span aria-hidden style={{ height: `calc(var(--spacing) * ${usedLanes * 6})` }} />
                    )}
                    {hidden > 0 ? (
                      <Popover>
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            className="self-start rounded-sm px-1 text-caption text-cream-muted outline-none hover:bg-control-hover focus-visible:bg-control-hover"
                          >
                            {`+${hidden} more`}
                          </button>
                        </PopoverTrigger>
                        <PopoverContent kind="list" size="sm" align="start">
                          {dayList(day, dayItems)}
                        </PopoverContent>
                      </Popover>
                    ) : null}
                  </div>
                );
              })}
              {wrap
                ? null
                : visible.map((entry) => {
                    const singleDay = entry.from === entry.to && entry.item.start === entry.item.end;
                    return (
                      <div
                        key={entry.item.id}
                        className="pointer-events-none absolute px-1"
                        style={{
                          left: `${(entry.from / 7) * 100}%`,
                          width: `${((entry.to - entry.from + 1) / 7) * 100}%`,
                          top: `calc(var(--spacing) * ${8 + entry.lane * 6})`,
                        }}
                      >
                        <div className="pointer-events-auto">
                          {bar(
                            entry.item,
                            cn(
                              entry.item.start < days[0] && "rounded-l-none",
                              entry.item.end > days[6] && "rounded-r-none",
                            ),
                            { wrapTitle: singleDay, showAssignee: !singleDay },
                          )}
                        </div>
                      </div>
                    );
                  })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
