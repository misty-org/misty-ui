import { useState } from "react";
import { Text } from "../../display/Text";
import { dayLabel } from "@misty-ui/shared/patterns/dayStrings";

/** How a stretch of work stood when a day was over. */
export type CycleChartDay = {
  /** "2026-12-30" */
  day: string;
  tasks: number;
  started: number;
  done: number;
};

const width = 300;
const height = 100;

const lines = [
  { key: "tasks", name: "Scope", tone: "text-cream-muted" },
  { key: "started", name: "Started", tone: "text-state-working" },
  { key: "done", name: "Done", tone: "text-state-done" },
] as const;

/**
 * How a cycle goes: its scope, what is started and what is done, a line each, a point a day. The
 * days left stay empty to the right, and a dashed line runs from nothing on the first day to all
 * of the scope on the last, so being ahead or behind reads at a glance. The words over it tell the
 * newest day, or the one under the pointer; the arrow keys step through them too.
 *
 * ```tsx
 * <CycleChart days={days} length={14} />
 * ```
 */
export function CycleChart({
  days,
  length,
}: {
  /** The days so far, in order. */
  days: readonly CycleChartDay[];
  /** How many days it has in all. */
  length: number;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const newest = days.length - 1;
  if (newest < 0) return null;
  const at = Math.min(picked ?? newest, newest);
  const shown = days[at]!;
  const steps = Math.max(length, days.length) - 1;
  const most = Math.max(1, ...days.map((day) => day.tasks));
  const x = (index: number) => (steps ? (index / steps) * width : 0);
  const y = (value: number) => height - (value / most) * height;
  const pathOf = (key: (typeof lines)[number]["key"]) =>
    days.map((day, index) => `${index ? "L" : "M"}${x(index)} ${y(day[key])}`).join("");
  const words = [dayLabel(shown.day), ...lines.map(({ key, name }) => `${name} ${shown[key]}`)];
  return (
    <div data-slot="cycle-chart" className="grid min-w-0 gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <Text size="meta" weight="medium" className="tabular-nums">
          {words[0]}
        </Text>
        {lines.map(({ key, name, tone }) => (
          <Text key={key} size="meta" className={`${tone} tabular-nums`}>
            {`${name} ${shown[key]}`}
          </Text>
        ))}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Inspect the cycle by day"
        aria-valuemin={1}
        aria-valuemax={days.length}
        aria-valuenow={at + 1}
        aria-valuetext={words.join(", ")}
        className="h-28 w-full rounded-sm py-1 outline-none focus-visible:bg-cream/5"
        onKeyDown={(event) => {
          const next = {
            ArrowRight: at + 1,
            ArrowUp: at + 1,
            ArrowLeft: at - 1,
            ArrowDown: at - 1,
            Home: 0,
            End: newest,
          }[event.key];
          if (next === undefined) return;
          event.preventDefault();
          event.stopPropagation();
          setPicked(Math.max(0, Math.min(newest, next)));
        }}
        onBlur={() => setPicked(null)}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          if (!box.width) return;
          const share = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
          setPicked(Math.min(newest, Math.round(share * steps)));
        }}
        onPointerLeave={() => setPicked(null)}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="size-full overflow-visible"
        >
          <line
            x1={0}
            x2={width}
            y1={height}
            y2={height}
            stroke="currentColor"
            className="text-charcoal-border"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={0}
            x2={width}
            y1={height}
            y2={y(days[newest]!.tasks)}
            stroke="currentColor"
            strokeDasharray="3 4"
            className="text-cream-muted"
            vectorEffect="non-scaling-stroke"
          />
          {lines.map(({ key, tone }) => (
            <g key={key} className={tone}>
              {key === "done" ? (
                <path
                  d={`${pathOf(key)}L${x(newest)} ${height}L0 ${height}Z`}
                  fill="currentColor"
                  fillOpacity={0.12}
                />
              ) : null}
              <path
                d={pathOf(key)}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
          <line
            x1={x(at)}
            x2={x(at)}
            y1={0}
            y2={height}
            stroke="currentColor"
            className="text-charcoal-border"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    </div>
  );
}
