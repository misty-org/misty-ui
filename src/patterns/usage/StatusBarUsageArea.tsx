import { Gauge, RefreshCw, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { Meter } from "../../feedback/Progress";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../overlays/Popover";
import { UsageRosterPanel } from "./UsageRosterPanel";
import {
  chooseUsageRowLayout,
  USAGE_ROW_LEVELS,
  type UsageRowLevel,
} from "./status_bar_usage_collapse";
import { useUsageRowWidths } from "./use_usage_row_widths";
import {
  percentage,
  rosterRows,
  type UsageDisplay,
  type UsageProvider,
  type UsageRow,
} from "./usage_model";

export type { UsageDisplay, UsageProvider, UsageLimit } from "./usage_model";

export interface StatusBarUsageAreaProps {
  /** Local snapshots, including providers waiting for data. All times are milliseconds since epoch. */
  providers: readonly UsageProvider[];
  display: UsageDisplay;
  /** Include per-window meters in the strip when space permits. */
  showMeters?: boolean;
  onDisplayChange: (display: UsageDisplay) => void;
  /** Hidden providers still appear in the roster. */
  hidden: readonly string[];
  onHiddenChange: (hidden: string[]) => void;
  onRefresh: () => void;
  onManage?: () => void;
  onDashboard?: () => void;
  /** Opens Network settings when a provider fails to reach a configured proxy. */
  onNetworkSettings?: () => void;
  busy?: boolean;
  error?: string;
}

function ProviderChip({
  row,
  level,
  display,
  showMeters,
}: {
  row: UsageRow;
  level: UsageRowLevel;
  showMeters?: boolean;
  display: UsageDisplay;
}) {
  const format = USAGE_ROW_LEVELS[level];
  const detailed = showMeters && !format.tightestOnly;
  const credits = !format.compact && row.creditsLabel;
  return (
    <span
      data-provider={row.id}
      className="inline-flex shrink-0 items-center gap-(--ui-row-gap) tabular-nums"
    >
      {row.icon}
      {row.error && (
        <TriangleAlert aria-hidden className="size-(--ui-icon-compact)" />
      )}
      {!row.windows.length && !row.error && !credits && <span>--</span>}
      {row.windows.slice(0, detailed ? 2 : 1).map((limit) => (
        <span key={limit.id} className="inline-flex items-center gap-1">
          {detailed && <span className="text-caption">{limit.label}</span>}
          {detailed && !format.compact && (
            <Meter
              className="w-10"
              label={`${row.label} ${limit.label} ${display}`}
              share={percentage(limit.usedPercent, display) / 100}
              progress
            />
          )}
          <span className="text-caption text-cream">
            {percentage(limit.usedPercent, display)}%
          </span>
        </span>
      ))}
      {credits && (
        <>
          {row.windows.length > 0 && <span aria-hidden>·</span>}
          <span className="text-cream">{credits}</span>
        </>
      )}
    </span>
  );
}

/**
 * Provider quota meters for StatusBarSurface. The roster opens from the unit label or
 * overflow count. Each provider opens its reset times, plan and last CLI report.
 * Narrow rows keep the most heavily used limits visible longest.
 */
export function StatusBarUsageArea(props: StatusBarUsageAreaProps) {
  const { providers, hidden, display, busy, error, onRefresh } = props;
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string>();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const rows = rosterRows(providers, now);
  const unit = display === "used" ? "Used" : "Remaining";
  const visible = rows.filter((row) => !hidden.includes(row.id));
  const [areaRef, widths] = useUsageRowWidths();
  const facts = visible.map((row) => ({
    provider: row.id,
    urgent: row.urgent || Boolean(row.error),
    // Reserve the unit label even when every reading is still pending.
    percentage: [true, true, true] as const,
  }));
  const { level, collapsed } = widths
    ? chooseUsageRowLayout(widths, facts)
    : { level: 0 as const, collapsed: [] as string[] };
  const shown = visible.filter((row) => !collapsed.includes(row.id));
  const summary = visible.map((row) =>
    [
      row.windows.length
        ? `${row.label} ${percentage(row.highest, display)}% ${display}`
        : row.error || row.creditsLabel
          ? row.label
          : undefined,
      row.creditsLabel,
    ]
      .filter(Boolean)
      .join(" · "),
  );
  const unitClass = "inline-flex items-center gap-0.5 text-caption";
  const moreClass = "text-caption tabular-nums";
  return (
    <div
      ref={areaRef}
      data-slot="status-bar-usage"
      className="@container/usage relative min-w-0 flex-1 overflow-clip"
    >
      <div
        data-usage-row=""
        className="flex min-w-0 items-center gap-(--ui-row-gap)"
      >
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setSelected(undefined);
          }}
        >
          <PopoverTrigger asChild>
            <Button
              data-usage-trigger=""
              // The strip measures what fits by itself, so the button takes all it is given.
              className="max-w-full gap-(--ui-row-gap)"
              justify="start"
              variant="quiet"
              size="sm"
              shrink
              aria-label={["Usage", error, ...summary]
                .filter(Boolean)
                .join(", ")}
              aria-description={
                visible
                  .filter(
                    (row) =>
                      !row.windows.length && !row.error && !row.creditsLabel,
                  )
                  .map((row) => `${row.label} unavailable`)
                  .join(", ") || undefined
              }
              aria-busy={busy}
              onClick={(event) =>
                setSelected(
                  (event.target as Element).closest<HTMLElement>(
                    "[data-provider]",
                  )?.dataset.provider,
                )
              }
            >
              {error ? <TriangleAlert aria-hidden /> : null}
              {!visible.length ? (
                <span className={unitClass}>
                  <Gauge aria-hidden />
                  <span className="hidden @min-[124px]/usage:inline">
                    {busy ? "Reading usage" : "Usage"}
                  </span>
                </span>
              ) : null}
              {shown.length > 0 && <span className={unitClass}>{unit}</span>}
              {shown.map((row) => (
                <ProviderChip
                  key={row.id}
                  row={row}
                  level={level}
                  display={display}
                  showMeters={props.showMeters}
                />
              ))}
              {collapsed.length > 0 && (
                <span className={moreClass}>+{collapsed.length}</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent aria-label="Usage" size="lg" side="top" align="start">
            <UsageRosterPanel
              {...props}
              rows={rows}
              selected={rows.find((row) => row.id === selected)}
              onSelect={setSelected}
              now={now}
            />
          </PopoverContent>
        </Popover>
        <IconButton
          data-usage-refresh=""
          className="hidden @min-[140px]/usage:inline-flex"
          label={busy ? "Reading local usage" : "Refresh local usage"}
          size="sm"
          disabled={busy}
          onClick={() => onRefresh()}
        >
          <RefreshCw
            className={busy ? "motion-safe:animate-spin" : undefined}
          />
        </IconButton>
      </div>
      {/* Measure every form independently so collapsing a chip cannot change its own threshold. */}
      <div
        aria-hidden
        inert
        className="invisible pointer-events-none absolute left-0 top-0 flex w-max items-center whitespace-nowrap font-medium"
      >
        <span data-measure-unit="" className={unitClass}>
          {unit}
        </span>
        <span data-measure-more="" className={moreClass}>
          +{visible.length}
        </span>
        {visible.flatMap((row) =>
          ([0, 1, 2] as const).map((option) => (
            <span
              className="inline-flex"
              key={row.id + option}
              data-measure-chip={row.id}
              data-measure-level={option}
            >
              <ProviderChip
                row={row}
                level={option}
                display={display}
                showMeters={props.showMeters}
              />
            </span>
          )),
        )}
      </div>
    </div>
  );
}
