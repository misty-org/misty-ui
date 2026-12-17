// Adapted from T3 Code's UsageProviderChart (3230a8a3).
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useMemo, useState } from "react";
import { Text } from "../../display/Text";
import {
  buildChart,
  valueToY,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  type UsageChartMetric,
} from "./usage_chart";
import { formatDayShort, formatTokens, formatUsd } from "./usage_format";
import type { UsageDashboardReport } from "./usage_dashboard_types";

const tones = [
  "text-[var(--tone-working)]",
  "text-[var(--tone-added)]",
  "text-[var(--tone-waiting)]",
  "text-cream-bright",
  "text-[var(--tone-failed)]",
];
export function seriesTone(index: number) {
  return tones[index % tones.length];
}

function dateLabel(period: string, full: boolean) {
  if (!period.includes("T")) return formatDayShort(period);
  return new Date(period).toLocaleString(undefined, {
    ...(full
      ? ({ month: "short", day: "numeric", timeZoneName: "short" } as const)
      : {}),
    hour: "numeric",
    minute: "2-digit",
  });
}

export function UsageHistoryChart({
  report,
  providers,
  metric,
  label,
}: {
  report: UsageDashboardReport;
  providers: readonly string[];
  metric: UsageChartMetric;
  label: (provider: string) => string;
}) {
  const { periods, byPeriod, missing, priced } = report;
  const { scale, stepX, paths, columns } = useMemo(
    () => buildChart(periods, byPeriod, metric, providers, new Set()),
    [periods, byPeriod, metric, providers],
  );
  const [hoverFraction, setHoverFraction] = useState<number | null>(null);
  const [keyboard, setKeyboard] = useState<number | null>(null);
  const last = periods.length - 1;
  if (last < 0) return null;
  const selected = Math.min(
    last,
    hoverFraction === null
      ? (keyboard ?? last)
      : Math.round(hoverFraction * last),
  );
  const column = columns[selected];
  const period = periods[selected]!;
  const format = metric === "tokens" ? formatTokens : formatUsd;
  const incomplete = metric === "cost" && missing.has(period);
  const unknown = incomplete && !priced.has(period);
  const total = unknown
    ? "Unpriced"
    : format(column?.total ?? 0) + (incomplete ? " priced" : "");
  const detail =
    dateLabel(period, true) +
    " · " +
    total +
    (metric === "tokens" ? " tokens" : "");
  const color = (id: string) => seriesTone(report.providers.indexOf(id));
  return (
    <div className="grid min-w-0 gap-2">
      <div className="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1">
        <Text size="meta" weight="medium" className="tabular-nums">
          {detail}
        </Text>
        {column?.bands.map(
          (band) =>
            band.value > 0 && (
              <Text
                key={band.provider}
                size="meta"
                className={color(band.provider)}
              >
                {label(band.provider)} {format(band.value)}
              </Text>
            ),
        )}
      </div>
      <div className="flex min-w-0 gap-3">
        <div className="flex shrink-0 flex-col justify-between text-right">
          {[...scale.ticks].reverse().map((tick) => (
            <Text
              key={tick}
              tone="muted"
              size="caption"
              className="tabular-nums"
            >
              {format(tick)}
            </Text>
          ))}
        </div>
        <div className="min-w-0 flex-1 py-1.5">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Inspect usage by period"
            aria-valuemin={1}
            aria-valuemax={periods.length}
            aria-valuenow={selected + 1}
            aria-valuetext={detail}
            className="h-40 w-full cursor-crosshair rounded-sm outline-none focus-visible:bg-cream/5"
            onKeyDown={(event) => {
              const next = {
                ArrowRight: selected + 1,
                ArrowUp: selected + 1,
                ArrowLeft: selected - 1,
                ArrowDown: selected - 1,
                Home: 0,
                End: last,
              }[event.key];
              if (next == null) return;
              event.preventDefault();
              setHoverFraction(null);
              setKeyboard(Math.max(0, Math.min(last, next)));
            }}
            onBlur={() => setKeyboard(null)}
            onPointerMove={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              if (rect.width > 0)
                setHoverFraction(
                  Math.max(
                    0,
                    Math.min(1, (event.clientX - rect.left) / rect.width),
                  ),
                );
            }}
            onPointerLeave={() => setHoverFraction(null)}
            onPointerCancel={() => setHoverFraction(null)}
          >
            <svg
              aria-hidden="true"
              viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
              preserveAspectRatio="none"
              className="size-full overflow-visible"
            >
              {scale.ticks.map((tick) => (
                <line
                  key={tick}
                  x1={0}
                  x2={VIEW_WIDTH}
                  y1={valueToY(tick, scale.max)}
                  y2={valueToY(tick, scale.max)}
                  stroke="currentColor"
                  className="text-charcoal-border"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {paths.map((path) => (
                <g key={path.provider} className={color(path.provider)}>
                  <path d={path.area} fill="currentColor" fillOpacity={0.08} />
                  <path
                    d={path.line}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              ))}
              <line
                x1={stepX * selected}
                x2={stepX * selected}
                y1={0}
                y2={VIEW_HEIGHT}
                stroke="currentColor"
                strokeDasharray="4 4"
                className="text-cream-muted"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
          <div className="mt-2 flex justify-between gap-1">
            {[0, Math.floor(last / 2), last].map((i) => (
              <Text key={i} size="caption" tone="muted">
                {dateLabel(periods[i]!, false)}
              </Text>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
