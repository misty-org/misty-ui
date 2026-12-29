import { Gauge, MoreHorizontal, RefreshCw, TriangleAlert } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "../../overlays/Popover";
import { Tooltip } from "../../overlays/Tooltip";
import { UsageRosterPanel } from "./UsageRosterPanel";
import { UsageGradientBar } from "./UsageVisuals";
import {
  capVisibleUsageChips,
  chooseUsageRowLayout,
  MAX_VISIBLE_USAGE_AGENTS,
  USAGE_ROW_LEVELS,
  type UsageRowLevel,
} from "./status_bar_usage_collapse";
import { useUsageRowWidths } from "./use_usage_row_widths";
import {
  percentage,
  resetLabel,
  rosterRows,
  type UsageDisplay,
  type UsageProvider,
  type UsageRow,
} from "./usage_model";
import { usageTailTone, usageTone } from "./usage_tone";

export type { UsageDisplay, UsageProvider, UsageLimit } from "./usage_model";

export interface StatusBarUsageAreaProps {
  /** Local snapshots, including providers waiting for data. All times are milliseconds since epoch. */
  providers: readonly UsageProvider[];
  display: UsageDisplay;
  /** Include per-window meters in the strip when space permits. */
  showMeters?: boolean;
  /** Maximum separated agent chips shown directly in the bar before folding extras into the more icon. Default 4. */
  maxVisible?: number;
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

function ProviderChipContent({
  row,
  level,
  display,
  showMeters,
  measuring = false,
}: {
  row: UsageRow;
  level: UsageRowLevel;
  showMeters?: boolean;
  display: UsageDisplay;
  measuring?: boolean;
}) {
  const format = USAGE_ROW_LEVELS[level];
  const detailed = Boolean(showMeters && !format.tightestOnly);
  const credits = !format.compact && row.creditsLabel;
  const hasWindows = row.windows.length > 0;
  const anyBlocked = row.windows.some((w) => w.blocked);
  const headline = hasWindows ? percentage(row.highest, display) : 0;
  const tone = usageTone(row.highest, anyBlocked);
  const tail = usageTailTone(row.highest, anyBlocked);

  return (
    <>
      <span className="inline-flex shrink-0 items-center">{row.icon}</span>
      {row.error && (
        <TriangleAlert
          aria-hidden
          className="size-3.5 shrink-0 text-[var(--tone-failed)]"
        />
      )}
      {!hasWindows && !row.error && !credits && (
        <span className="text-caption text-cream-muted tabular-nums">--</span>
      )}
      {row.windows.slice(0, detailed ? 2 : 1).map((limit) => {
        const value = percentage(limit.usedPercent, display);
        const limitHot = limit.blocked || limit.usedPercent >= 78;
        const limitTone = usageTone(limit.usedPercent, limit.blocked);
        return (
          <span
            key={limit.id}
            className="inline-flex items-center gap-1.5 tabular-nums"
          >
            {detailed && (
              <span className="text-caption text-cream-muted">
                {limit.label}
              </span>
            )}
            {detailed && !format.compact && (
              <UsageGradientBar
                className="w-10"
                size="sm"
                decorative={measuring}
                label={`${row.label} ${limit.label} ${display}`}
                displayPercent={value}
                usedPercent={limit.usedPercent}
                blocked={limit.blocked}
              />
            )}
            <span
              className={cn(
                "text-caption font-medium tabular-nums",
                !limitHot && "text-cream",
              )}
              style={limitHot ? { color: limitTone } : undefined}
            >
              {value}%
            </span>
          </span>
        );
      })}
      {credits && (
        <span className="text-caption text-cream tabular-nums">{credits}</span>
      )}
      {hasWindows && !detailed && (
        <span
          aria-hidden="true"
          className="misty-usage-chip-track"
          style={
            {
              "--usage-tone": tone,
              "--usage-tail": tail,
              "--usage-fill": `${headline > 0 ? Math.max(8, headline) : 0}%`,
            } as CSSProperties
          }
        >
          <span
            className="misty-usage-chip-fill"
            style={{ opacity: headline > 0 ? 0.85 : 0 }}
          />
        </span>
      )}
    </>
  );
}

function providerAriaLabel(row: UsageRow, display: UsageDisplay): string {
  const parts = [
    row.label,
    row.windows.length
      ? `${percentage(row.highest, display)}% ${display}`
      : row.error
        ? "unavailable"
        : row.creditsLabel
          ? undefined
          : "no usage data",
    row.creditsLabel,
  ].filter(Boolean);
  return parts.join(", ");
}

function providerTooltip(
  row: UsageRow,
  display: UsageDisplay,
  now: number,
): string {
  const primary = row.windows[0];
  const parts = [
    row.plan ? `${row.label} (${row.plan})` : row.label,
    primary
      ? `${primary.label} ${percentage(primary.usedPercent, display)}% ${display}`
      : row.error
        ? row.error
        : "Waiting for reading",
    primary?.resetsAt != null ? resetLabel(primary.resetsAt, now) : undefined,
    row.creditsLabel,
  ].filter(Boolean);
  return parts.join(", ");
}

function AgentChipButton({
  row,
  level,
  display,
  showMeters,
  now,
  active,
  busy,
  onSelect,
}: {
  row: UsageRow;
  level: UsageRowLevel;
  display: UsageDisplay;
  showMeters?: boolean;
  now: number;
  active: boolean;
  busy?: boolean;
  onSelect: () => void;
}) {
  return (
    <Tooltip content={providerTooltip(row, display, now)}>
      <Button
        data-usage-chip=""
        data-provider={row.id}
        data-active={active ? "true" : undefined}
        variant="quiet"
        size="sm"
        aria-label={providerAriaLabel(row, display)}
        aria-expanded={active}
        aria-busy={busy}
        onClick={onSelect}
        className="misty-usage-chip gap-1.5"
      >
        <ProviderChipContent
          row={row}
          level={level}
          display={display}
          showMeters={showMeters}
        />
      </Button>
    </Tooltip>
  );
}

/**
 * Separated per-agent quota pills for StatusBarSurface. Up to four agents stand directly
 * in the bar, with additional or overflowed agents tucked behind a More icon button.
 * Selecting any agent opens the visual usage panel with a ModelPicker-style agent rail.
 */
export function StatusBarUsageArea(props: StatusBarUsageAreaProps) {
  const {
    providers,
    hidden,
    display,
    busy,
    error,
    onRefresh,
    maxVisible = MAX_VISIBLE_USAGE_AGENTS,
  } = props;
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string>();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const rows = rosterRows(providers, now);
  const visible = rows.filter((row) => !hidden.includes(row.id));
  const [areaRef, widths] = useUsageRowWidths();
  const facts = visible.map((row) => ({
    provider: row.id,
    urgent: row.urgent || Boolean(row.error),
    percentage: [true, true, true] as const,
  }));
  const layout = widths
    ? chooseUsageRowLayout(widths, facts, maxVisible)
    : {
        level: 0 as const,
        collapsed: capVisibleUsageChips(facts, maxVisible).overflowed,
      };
  const { level, collapsed } = layout;
  const shown = visible.filter((row) => !collapsed.includes(row.id));
  const collapsedRows = visible.filter((row) => collapsed.includes(row.id));

  const toggleProvider = (id: string) => {
    if (open && selected === id) {
      setOpen(false);
      setSelected(undefined);
      return;
    }
    setSelected(id);
    setOpen(true);
  };

  const toggleOverview = () => {
    if (open && selected === undefined) {
      setOpen(false);
      return;
    }
    setSelected(undefined);
    setOpen(true);
  };

  const moreLabel =
    collapsedRows.length === 1
      ? "1 more agent"
      : `${collapsedRows.length} more agents`;
  const moreHint = collapsedRows
    .map((row) =>
      row.windows.length
        ? `${row.label} ${percentage(row.highest, display)}%`
        : row.label,
    )
    .join(", ");

  const isOwnTrigger = (target: EventTarget | null) =>
    target instanceof Element &&
    Boolean(
      target.closest(
        "[data-usage-chip],[data-usage-more],[data-usage-empty],[data-usage-alert]",
      ),
    );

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
          <PopoverAnchor asChild>
            <div
              data-usage-chips=""
              role="group"
              aria-label="Agent usage"
              className="flex min-w-0 items-center gap-1"
            >
              {error && visible.length > 0 && (
                <IconButton
                  data-usage-alert=""
                  size="sm"
                  label={error}
                  aria-expanded={open && selected === undefined}
                  data-active={open && selected === undefined ? "true" : undefined}
                  onClick={toggleOverview}
                  className="text-[var(--tone-failed)]"
                >
                  <TriangleAlert />
                </IconButton>
              )}

              {!visible.length ? (
                <Button
                  data-usage-empty=""
                  variant="quiet"
                  size="sm"
                  icon={error ? TriangleAlert : Gauge}
                  aria-label={["Usage", error].filter(Boolean).join(", ")}
                  aria-expanded={open}
                  aria-busy={busy}
                  data-active={open ? "true" : undefined}
                  onClick={toggleOverview}
                  className={cn(
                    "misty-usage-chip gap-1.5 text-caption",
                    error && "text-[var(--tone-failed)]",
                  )}
                >
                  <span className="hidden @min-[124px]/usage:inline">
                    {busy ? "Reading usage" : "Usage"}
                  </span>
                </Button>
              ) : (
                shown.map((row) => (
                  <AgentChipButton
                    key={row.id}
                    row={row}
                    level={level}
                    display={display}
                    showMeters={props.showMeters}
                    now={now}
                    active={open && selected === row.id}
                    busy={busy}
                    onSelect={() => toggleProvider(row.id)}
                  />
                ))
              )}

              {collapsedRows.length > 0 && (
                <IconButton
                  data-usage-more=""
                  size="sm"
                  label={moreLabel}
                  hint={moreHint || moreLabel}
                  aria-expanded={open && selected === undefined}
                  data-active={open && selected === undefined ? "true" : undefined}
                  onClick={toggleOverview}
                  className="misty-usage-chip"
                >
                  <MoreHorizontal />
                </IconButton>
              )}
            </div>
          </PopoverAnchor>

          <PopoverContent
            aria-label="Usage"
            kind="flush"
            size="xl"
            side="top"
            align="start"
            onPointerDownOutside={(event) => {
              if (isOwnTrigger(event.target)) event.preventDefault();
            }}
            onInteractOutside={(event) => {
              if (isOwnTrigger(event.target)) event.preventDefault();
            }}
          >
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

      {/* Measure every chip form independently so collapsing a chip cannot change its own threshold. */}
      <div
        aria-hidden
        inert
        className="invisible pointer-events-none absolute left-0 top-0 flex w-max items-center whitespace-nowrap font-medium"
      >
        <span
          data-measure-more=""
          className="inline-flex size-(--ui-control-size) items-center justify-center"
        >
          <MoreHorizontal aria-hidden />
        </span>
        {visible.flatMap((row) =>
          ([0, 1, 2] as const).map((option) => (
            <span
              className="inline-flex items-center gap-1.5 px-(--ui-control-inset)"
              key={row.id + option}
              data-measure-chip={row.id}
              data-measure-level={option}
            >
              <ProviderChipContent
                row={row}
                level={option}
                display={display}
                showMeters={props.showMeters}
                measuring
              />
            </span>
          )),
        )}
      </div>
    </div>
  );
}
