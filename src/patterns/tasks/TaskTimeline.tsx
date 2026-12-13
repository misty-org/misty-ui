import { ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";
import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { TaskStatusMark } from "../../display/TaskMarks";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { Popover, PopoverContent, PopoverTrigger } from "../../overlays/Popover";
import { Tooltip } from "../../overlays/Tooltip";
import {
  DatePickerMenu,
  addDays,
  dayDate,
  dayLabel,
  dayString,
  type DayString,
} from "../DatePicker";
import { rangeWords, type ScheduledTask } from "./TaskCalendar";

const span = 91;
const monthFormat = new Intl.DateTimeFormat(undefined, { month: "short" });
type TimelineZoom = "week" | "month" | "quarter";
const zoomColumnSteps: Record<TimelineZoom, number> = {
  week: 16,
  month: 11,
  quarter: 7,
};

function between(from: DayString, to: DayString) {
  return Math.round((dayDate(to).getTime() - dayDate(from).getTime()) / 86_400_000);
}

type Grip = "move" | "start" | "end";

/**
 * Tasks over time, as Kaneo's Gantt: a rail of the tasks down the start (status, key, name and a
 * line of their dates), and beside it 91 days, a column each, the month's name where a month
 * starts, today circled and weekends on a faint fill, each task a bar from its start to its due
 * date. Dragging a bar moves both dates; its ends' handles move one. A press without moving opens
 * the task. Previous and next step 91 days, the start date can be picked, and Today brings today
 * into view. A task whose bar is out of view offers "Show dates" in the rail, which moves there.
 */
export function TaskTimeline({
  items,
  from,
  onFromChange,
  onOpen,
  onChange,
  label = "Timeline",
}: {
  items: ReadonlyArray<ScheduledTask>;
  /** The first day shown. */
  from: DayString;
  onFromChange(day: DayString): void;
  onOpen(id: string): void;
  /** A bar moved or resized: its new start and end. */
  onChange?(id: string, start: DayString, end: DayString): void;
  label?: string;
}) {
  const days = Array.from({ length: span }, (_, index) => dayString(addDays(dayDate(from), index)));
  const to = days[days.length - 1];
  const today = dayString(new Date());
  const [picking, setPicking] = React.useState(false);
  const [zoom, setZoom] = React.useState<TimelineZoom>("month");
  const [preview, setPreview] = React.useState<{ id: string; start: DayString; end: DayString } | null>(null);
  const strip = React.useRef<HTMLDivElement>(null);
  const stopDrag = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => stopDrag.current?.(), []);

  const grab = (event: React.PointerEvent, item: ScheduledTask, grip: Grip) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    if (!onChange) {
      if (grip === "move") onOpen(item.id);
      return;
    }
    event.preventDefault();
    const width = strip.current ? strip.current.getBoundingClientRect().width / span : 1;
    const originX = event.clientX;
    let moved = false;
    let next = { start: item.start, end: item.end };
    const onMove = (move: PointerEvent) => {
      const delta = Math.round((move.clientX - originX) / width);
      if (!moved && Math.abs(move.clientX - originX) < 4) return;
      moved = true;
      if (grip === "move")
        next = { start: dayString(addDays(dayDate(item.start), delta)), end: dayString(addDays(dayDate(item.end), delta)) };
      else if (grip === "start") {
        const start = dayString(addDays(dayDate(item.start), delta));
        next = { start: start > item.end ? item.end : start, end: item.end };
      } else {
        const end = dayString(addDays(dayDate(item.end), delta));
        next = { start: item.start, end: end < item.start ? item.start : end };
      }
      setPreview({ id: item.id, ...next });
    };
    const done = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", done);
      window.removeEventListener("pointercancel", cancel);
      stopDrag.current = null;
      setPreview(null);
      if (!moved) {
        if (grip === "move") onOpen(item.id);
        return;
      }
      if (next.start !== item.start || next.end !== item.end) onChange?.(item.id, next.start, next.end);
    };
    const cancel = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", done);
      window.removeEventListener("pointercancel", cancel);
      stopDrag.current = null;
      setPreview(null);
    };
    stopDrag.current = cancel;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", done);
    window.addEventListener("pointercancel", cancel);
  };

  const sorted = [...items].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  const column = `calc(var(--spacing) * ${zoomColumnSteps[zoom]})`;
  const todayIndex = today >= from && today <= to ? between(from, today) : -1;

  return (
    <div data-slot="task-timeline" aria-label={label} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex h-10 shrink-0 items-center gap-2 px-3">
        <Popover open={picking} onOpenChange={setPicking}>
          <PopoverTrigger asChild>
            <Button variant="quiet" size="sm">{`${dayLabel(from)} – ${dayLabel(to)}`}</Button>
          </PopoverTrigger>
          <PopoverContent kind="flush" size="sm" align="start">
            <DatePickerMenu
              label="Timeline start"
              placeholder="Start the timeline on…"
              value={from}
              required
              onChange={(day) => {
                if (day) onFromChange(day);
                setPicking(false);
              }}
            />
          </PopoverContent>
        </Popover>
        <span className="flex-1" />
        <ChoiceGroup
          label="Zoom"
          size="sm"
          track="bare"
          value={zoom}
          onChange={(next) => setZoom(next as TimelineZoom)}
          options={[
            { value: "week", label: "Week" },
            { value: "month", label: "Month" },
            { value: "quarter", label: "Quarter" },
          ]}
        />
        <div className="flex items-center gap-0.5">
          <IconButton label="Previous period" onClick={() => onFromChange(dayString(addDays(dayDate(from), -span)))}>
            <ChevronLeft />
          </IconButton>
          <Button
            variant="quiet"
            size="sm"
            disabled={today >= from && today <= to}
            onClick={() => onFromChange(dayString(addDays(new Date(), -14)))}
          >
            Today
          </Button>
          <IconButton label="Next period" onClick={() => onFromChange(dayString(addDays(dayDate(from), span)))}>
            <ChevronRight />
          </IconButton>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="grid min-w-max" style={{ gridTemplateColumns: `calc(var(--spacing) * 66) calc(${column} * ${span})` }}>
          <div className="sticky top-0 left-0 z-(--stack-float) flex h-9 items-end border-r border-b border-charcoal-border bg-charcoal-bg px-3 pb-1">
            <Text size="caption" tone="muted">
              Tasks
            </Text>
          </div>
          <div
            ref={strip}
            className="sticky top-0 z-(--stack-raised) grid h-9 border-b border-charcoal-border bg-charcoal-bg"
            style={{ gridTemplateColumns: `repeat(${span}, ${column})` }}
          >
            {days.map((day) => {
              const date = dayDate(day);
              return (
                <span key={day} className="flex flex-col items-center justify-end pb-1">
                  <span className="h-3.5 text-micro text-cream-muted">
                    {date.getDate() === 1 || day === from ? monthFormat.format(date) : ""}
                  </span>
                  <span
                    className={cn(
                      "grid size-5 place-items-center rounded-full text-caption tabular-nums",
                      day === today ? "bg-cream-bright font-semibold text-charcoal-bg" : "text-cream-muted",
                    )}
                  >
                    {date.getDate()}
                  </span>
                </span>
              );
            })}
          </div>
          {sorted.map((item) => {
            const shown = preview?.id === item.id ? { ...item, ...preview } : item;
            const left = between(from, shown.start);
            const length = between(shown.start, shown.end) + 1;
            const inView = shown.end >= from && shown.start <= to;
            const narrow = length < 3;
            const barStart = Math.max(0, left);
            const barSpan = Math.min(length + Math.min(0, left), span - barStart);
            const isClosed = item.status === "done" || item.status === "canceled";
            return (
              <React.Fragment key={item.id}>
                <div className="sticky left-0 z-(--stack-sticky) flex h-10 min-w-0 items-center gap-2 border-r border-b border-charcoal-border/50 bg-charcoal-bg px-3">
                  <TaskStatusMark status={item.status} />
                  <button
                    type="button"
                    onClick={() => onOpen(item.id)}
                    className="flex min-w-0 flex-1 flex-col items-start rounded-sm text-left outline-none hover:bg-control-hover focus-visible:bg-control-hover"
                  >
                    <span className={cn("flex w-full min-w-0 items-center gap-1.5 text-control", isClosed ? "text-cream-muted" : "text-cream")}>
                      <span className="shrink-0 text-caption tabular-nums text-cream-muted">{item.taskKey}</span>
                      <OverflowFadeText>{item.title}</OverflowFadeText>
                    </span>
                    {item.detail ? (
                      <OverflowFadeText className="text-caption text-cream-muted">{item.detail}</OverflowFadeText>
                    ) : null}
                  </button>
                  {inView ? null : (
                    <Button variant="quiet" size="sm" onClick={() => onFromChange(dayString(addDays(dayDate(item.start), -7)))}>
                      Show dates
                    </Button>
                  )}
                  {item.assignee ? <span className="flex shrink-0">{item.assignee}</span> : null}
                </div>
                <div
                  className="relative grid h-10 border-b border-charcoal-border/40"
                  style={{ gridTemplateColumns: `repeat(${span}, ${column})` }}
                >
                  {days.map((day) => {
                    const weekend = [0, 6].includes(dayDate(day).getDay());
                    return <span key={day} className={cn("border-r border-charcoal-border/30", weekend && "bg-row-hover")} />;
                  })}
                  {todayIndex >= 0 ? (
                    <span
                      aria-hidden="true"
                      data-slot="timeline-today-line"
                      className="pointer-events-none absolute inset-y-0 z-(--stack-sticky) w-px bg-cream-muted/40"
                      style={{ left: `calc(${column} * ${todayIndex} + ${column} / 2)` }}
                    />
                  ) : null}
                  {inView ? (
                    <>
                      <Tooltip content={`${item.taskKey} ${item.title}, ${rangeWords(shown)}`}>
                        <div
                          role="button"
                          tabIndex={0}
                          aria-label={`${item.title}: open or drag to move`}
                          onPointerDown={(event) => grab(event, item, "move")}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              onOpen(item.id);
                            }
                          }}
                          className={cn(
                            "group/bar absolute top-2 flex h-6 min-w-0 cursor-grab items-center gap-1.5 rounded-sm px-2 text-caption outline-none transition-colors",
                            isClosed
                              ? "bg-row-hover text-cream-muted hover:bg-control-hover focus-visible:bg-control-hover"
                              : "bg-charcoal-card hairline-outline outline-charcoal-border text-cream hover:bg-control-hover focus-visible:bg-control-hover",
                            preview?.id === item.id && "cursor-grabbing",
                          )}
                          style={{
                            left: `calc(${column} * ${barStart})`,
                            width: `calc(${column} * ${barSpan})`,
                          }}
                        >
                          {onChange && !narrow ? (
                            <span
                              aria-label="Move the start date"
                              onPointerDown={(event) => grab(event, item, "start")}
                              className="absolute inset-y-0 left-0 w-2 cursor-ew-resize rounded-l-sm group-hover/bar:bg-control-hover"
                            />
                          ) : null}
                          <TaskStatusMark status={item.status} bare />
                          {narrow ? null : <OverflowFadeText>{item.title}</OverflowFadeText>}
                          {onChange && !narrow ? (
                            <span
                              aria-label="Move the due date"
                              onPointerDown={(event) => grab(event, item, "end")}
                              className="absolute inset-y-0 right-0 w-2 cursor-ew-resize rounded-r-sm group-hover/bar:bg-control-hover"
                            />
                          ) : null}
                        </div>
                      </Tooltip>
                      {narrow ? (
                        <span
                          aria-hidden="true"
                          data-slot="timeline-bar-label"
                          className={cn(
                            "pointer-events-none absolute top-2 flex h-6 items-center whitespace-nowrap pl-2 text-caption",
                            isClosed ? "text-cream-muted" : "text-cream",
                          )}
                          style={{ left: `calc(${column} * ${barStart + barSpan})` }}
                        >
                          {item.title}
                        </span>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
