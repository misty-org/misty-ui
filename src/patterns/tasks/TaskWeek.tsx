import * as React from "react";
import { cn } from "../../class_names";
import { Pressable } from "../../controls/Pressable";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";

/** One task on a `TaskWeek` day: its key and title, opened by `onOpen`. */
export type TaskWeekTask = { id: string; taskKey: string; title: string };

/** One day of a `TaskWeek`. */
export type TaskWeekDay = {
  /** The day as `YYYY-MM-DD`. */
  date: string;
  /** Its short weekday ("Fri"), or "Today". */
  label: string;
  /** Its day of the month ("27"), left out for today. */
  number?: string;
  today?: boolean;
  /** A day before today: its tasks are overdue. */
  past?: boolean;
  tasks: ReadonlyArray<TaskWeekTask>;
};

/**
 * A week of the person's tasks around today, as Kaneo's home opens: one framed strip of seven days
 * parted by hairline seams, today's on a faint fill. Each day lists up to `most` small cards, the
 * task's key over its title (a past day's cards say "Overdue" in the failed tone in place of the
 * key), then "+N more". The strip scrolls sideways on a narrow pane, opening on today. Only for a
 * home's week; a month of tasks is `TaskCalendar`.
 */
export function TaskWeek({
  days,
  most = 2,
  label = "This week",
  onOpen,
}: {
  days: ReadonlyArray<TaskWeekDay>;
  most?: number;
  label?: string;
  onOpen(taskId: string): void;
}) {
  const strip = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const element = strip.current;
    const today = element?.querySelector<HTMLElement>("[data-today]");
    if (!element || !today || element.scrollWidth <= element.clientWidth) return;
    element.scrollLeft = today.offsetLeft - (element.clientWidth - today.offsetWidth) / 2;
  }, []);
  return (
    <Surface tone="card" edge="hairline" radius="xl" className="min-w-0 overflow-hidden">
      <div ref={strip} className="min-w-0 overflow-x-auto [scrollbar-width:none]">
        <ol aria-label={label} className="flex min-w-184 divide-x divide-charcoal-border">
          {days.map((day) => {
            const shown = day.tasks.slice(0, most);
            const more = day.tasks.length - shown.length;
            return (
              <li
                key={day.date}
                data-today={day.today || undefined}
                aria-current={day.today ? "date" : undefined}
                className={cn("flex min-h-28 min-w-0 flex-1 flex-col gap-2.5 p-3", day.today && "bg-row-hover")}
              >
                <span className="flex items-baseline gap-1.5">
                  <Text size="caption" weight={day.today ? "semibold" : "medium"} tone={day.today ? "bright" : "muted"}>
                    {day.label}
                  </Text>
                  {day.number ? (
                    <Text size="caption" tone="muted" className="tabular-nums">
                      {day.number}
                    </Text>
                  ) : day.today && day.tasks.length ? (
                    <Text size="caption" tone="muted" className="tabular-nums">
                      {String(day.tasks.length)}
                    </Text>
                  ) : null}
                </span>
                {shown.length ? (
                  <span className="flex flex-col gap-1">
                    {shown.map((task) => (
                      <Pressable
                        key={task.id}
                        wash="control"
                        onClick={() => onOpen(task.id)}
                        aria-label={`${task.taskKey} ${task.title}`}
                        className={cn(
                          "flex min-w-0 flex-col gap-0.5 rounded-md px-2 py-1.5",
                          day.today ? "bg-charcoal-bg hairline-outline outline-charcoal-border" : "bg-row-hover",
                        )}
                      >
                        <Text size="caption" weight="medium" tone={day.past ? "failed" : "muted"}>
                          {day.past ? "Overdue" : task.taskKey}
                        </Text>
                        <Text size="meta">{task.title}</Text>
                      </Pressable>
                    ))}
                    {more > 0 ? (
                      <Text size="caption" weight="medium" tone="muted" className="px-2">
                        {`+${more} more`}
                      </Text>
                    ) : null}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </Surface>
  );
}
