import { useState, type CSSProperties } from "react";
import {
  ChartNoAxesCombined,
  Clock,
  Coins,
  LayoutGrid,
  RefreshCw,
  Settings,
  TriangleAlert,
  X,
} from "lucide-react";
import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { IconButton } from "../../controls/IconButton";
import { Pressable } from "../../controls/Pressable";
import { Switch } from "../../controls/Switch";
import { Badge } from "../../display/Badge";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { MenuIconSlot } from "../../overlays/MenuItem";
import { PopoverClose } from "../../overlays/Popover";
import { Tooltip } from "../../overlays/Tooltip";
import type { StatusBarUsageAreaProps } from "./StatusBarUsageArea";
import {
  AgentRingBadge,
  UsageGradientBar,
  UsageRadialGauge,
} from "./UsageVisuals";
import {
  percentage,
  resetLabel,
  type UsageDisplay,
  type UsageRow,
} from "./usage_model";
import { emptyUsage } from "./usage_summary";
import {
  formatReportAge,
  usageStatusBadge,
  usageTone,
} from "./usage_tone";

export function LiveCheck({ row, busy }: { row: UsageRow; busy?: boolean }) {
  const [review, setReview] = useState(false);
  const check = row.check;
  if (!check) return null;
  return review ? (
    <Surface
      tone="faint"
      radius="lg"
      className="grid min-w-0 gap-2.5 p-2.5"
      role="group"
      aria-label={`Check ${row.label} usage`}
    >
      <Text size="meta" wrap>
        {check.explanation}
      </Text>
      <div className="flex items-center justify-end gap-1.5">
        <Button variant="quiet" size="sm" onClick={() => setReview(false)}>
          Cancel
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled={busy}
          onClick={() => {
            setReview(false);
            check.onConfirm();
          }}
        >
          Check usage
        </Button>
      </div>
    </Surface>
  ) : (
    <Button
      icon={RefreshCw}
      variant="secondary"
      size="sm"
      className="justify-self-start"
      disabled={busy}
      onClick={() => setReview(true)}
    >
      Check with {row.label}
    </Button>
  );
}

export function Details({
  row,
  display,
  now,
  hero = false,
}: {
  row: UsageRow;
  display: UsageDisplay;
  now: number;
  /** Renders the chronograph hero dial card at the top, used in the usage popover. */
  hero?: boolean;
}) {
  const primary = row.windows[0];
  const hasWindows = row.windows.length > 0;
  const primaryDisplay = primary ? percentage(primary.usedPercent, display) : null;
  const primaryTone = primary
    ? usageTone(primary.usedPercent, primary.blocked)
    : row.error
      ? "var(--tone-failed)"
      : "var(--color-tone-blue)";
  const statusBadge = primary
    ? usageStatusBadge(primary.usedPercent, primary.blocked)
    : undefined;

  return (
    <div className="grid min-w-0 gap-2.5">
      {hero && (
        <div
          className={cn(
            "flex min-w-0 items-center gap-3 rounded-(--ui-group-radius) p-3",
            hasWindows ? "misty-usage-hero" : "misty-usage-hero-empty",
          )}
          style={
            hasWindows
              ? ({ "--usage-tone": primaryTone } as CSSProperties)
              : undefined
          }
        >
          <UsageRadialGauge
            displayPercent={primaryDisplay}
            usedPercent={primary?.usedPercent ?? 0}
            display={display}
            blocked={primary?.blocked}
            error={Boolean(row.error)}
            animKey={`${row.id}-${display}-${primaryDisplay ?? "none"}`}
          />
          <div className="grid min-w-0 flex-1 gap-1">
            {primary && statusBadge ? (
              <>
                <div className="flex min-w-0 items-center gap-1.5">
                  <Badge tone={statusBadge.tone}>{statusBadge.label}</Badge>
                </div>
                <Text size="meta" weight="medium" lines={2} full>
                  {primary.label}
                </Text>
                {primary.resetsAt != null && (
                  <Tooltip content={new Date(primary.resetsAt).toLocaleString()}>
                    <span className="inline-flex w-fit max-w-full items-center gap-1 text-caption text-cream-muted">
                      <Clock aria-hidden className="size-3.5 shrink-0" />
                      <Text bare size="caption" tone="muted" className="min-w-0">
                        {resetLabel(primary.resetsAt, now)}
                      </Text>
                    </span>
                  </Tooltip>
                )}
                {row.creditsLabel && (
                  <span className="inline-flex w-fit max-w-full items-center gap-1 text-caption text-cream">
                    <Coins aria-hidden className="size-3.5 shrink-0 text-cream-muted" />
                    <Text bare size="caption" tone="default" className="min-w-0 tabular-nums">
                      {row.creditsLabel}
                    </Text>
                  </span>
                )}
              </>
            ) : (
              <>
                <Text size="control" weight="medium">
                  {row.error
                    ? "Unavailable"
                    : row.expired
                      ? "Quota window reset"
                      : "No active reading"}
                </Text>
                {!row.error && (
                  <Text size="caption" tone="muted" wrap>
                    {emptyUsage(row)}
                  </Text>
                )}
                {row.creditsLabel && (
                  <span className="inline-flex w-fit max-w-full items-center gap-1 text-caption text-cream">
                    <Coins aria-hidden className="size-3.5 shrink-0 text-cream-muted" />
                    <Text bare size="caption" tone="default" className="min-w-0 tabular-nums">
                      {row.creditsLabel}
                    </Text>
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {row.error && (
        <Surface
          tone="removed"
          radius="lg"
          className="flex min-w-0 items-start gap-2 px-2.5 py-2"
        >
          <TriangleAlert
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-[var(--tone-failed)]"
          />
          <Text role="alert" size="meta" tone="danger" wrap className="min-w-0 flex-1">
            {row.error}
          </Text>
        </Surface>
      )}

      {!hero && !hasWindows && !row.error && (
        <Text size="meta" tone="muted" wrap>
          {emptyUsage(row)}
        </Text>
      )}

      {!hero && row.plan && (
        <div className="flex items-center gap-1.5">
          <Badge variant="outline">{row.plan}</Badge>
          {row.creditsLabel && (
            <Text size="caption" tone="muted" className="tabular-nums">
              {row.creditsLabel}
            </Text>
          )}
        </div>
      )}

      {hasWindows && (
        <div className="grid min-w-0 gap-2">
          {row.windows.map((limit) => {
            const value = percentage(limit.usedPercent, display);
            const tone = usageTone(limit.usedPercent, limit.blocked);
            return (
              <div
                key={limit.id}
                className="grid min-w-0 gap-2 rounded-(--ui-row-radius) bg-row-hover px-3 py-2.5"
              >
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <Text
                    size="meta"
                    weight="medium"
                    lines={2}
                    full
                    className="min-w-0 flex-1"
                  >
                    {limit.label}
                  </Text>
                  <Text
                    size="meta"
                    weight="semibold"
                    bare
                    className="shrink-0 tabular-nums"
                    style={{ color: tone }}
                  >
                    {value}% {display}
                  </Text>
                </div>
                <UsageGradientBar
                  label={`${row.label} ${limit.label} ${display}`}
                  displayPercent={value}
                  usedPercent={limit.usedPercent}
                  blocked={limit.blocked}
                />
                {(limit.resetsAt != null || limit.blocked) && (
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    {limit.resetsAt != null ? (
                      <Tooltip content={new Date(limit.resetsAt).toLocaleString()}>
                        <span className="inline-flex min-w-0 items-center gap-1 text-caption text-cream-muted">
                          <Clock aria-hidden className="size-3 shrink-0" />
                          <Text bare size="caption" tone="muted" className="min-w-0">
                            {resetLabel(limit.resetsAt, now)}
                          </Text>
                        </span>
                      </Tooltip>
                    ) : (
                      <span />
                    )}
                    {limit.blocked && (
                      <Text
                        size="caption"
                        tone="danger"
                        weight="medium"
                        className="shrink-0"
                      >
                        Limit reached
                      </Text>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {hasWindows && row.note && (
        <Text size="caption" tone="muted" wrap>
          {row.note}
        </Text>
      )}

      {row.fetchedAt != null && (
        <Tooltip content={new Date(row.fetchedAt).toLocaleString()}>
          <div className="flex min-w-0 items-center justify-between gap-2 text-caption text-cream-muted">
            <Text bare size="caption" tone="muted">
              Last CLI report
            </Text>
            <Text bare size="caption" tone="muted" className="shrink-0 tabular-nums">
              {formatReportAge(row.fetchedAt, now)}
            </Text>
          </div>
        </Tooltip>
      )}
    </div>
  );
}

/** Vertical rail of agent marks beside the usage panel, matching ModelPicker's AgentRail. */
function UsageAgentRail({
  rows,
  selectedId,
  hidden,
  display,
  onSelect,
  onDashboard,
  onManage,
}: {
  rows: readonly UsageRow[];
  selectedId: string | undefined;
  hidden: readonly string[];
  display: UsageDisplay;
  onSelect: (id: string | undefined) => void;
  onDashboard?: () => void;
  onManage?: () => void;
}) {
  return (
    <div
      role="group"
      aria-label="Agents"
      className="scrollbar-none flex shrink-0 flex-col items-center gap-0.5 overflow-y-auto border-r border-charcoal-border p-1"
    >
      <IconButton
        label="All agents"
        tooltipSide="left"
        aria-pressed={selectedId === undefined}
        onClick={() => onSelect(undefined)}
      >
        <LayoutGrid />
      </IconButton>
      {rows.length > 0 && (
        <div
          aria-hidden="true"
          className="my-0.5 h-px w-5 shrink-0 bg-charcoal-border"
        />
      )}
      {rows.map((row) => {
        const active = selectedId === row.id;
        const isHidden = hidden.includes(row.id);
        const hasWindows = row.windows.length > 0;
        const hint = [
          row.label,
          hasWindows
            ? `${percentage(row.highest, display)}% ${display}`
            : row.error
              ? "unavailable"
              : undefined,
          isHidden ? "hidden from bar" : undefined,
        ]
          .filter(Boolean)
          .join(", ");
        return (
          <IconButton
            key={row.id}
            label={row.label}
            hint={hint}
            tooltipSide="left"
            aria-pressed={active}
            onClick={() => onSelect(row.id)}
          >
            <span
              className={cn(
                "relative flex items-center justify-center",
                isHidden && !active && "opacity-45",
              )}
            >
              <MenuIconSlot icon={row.icon} inButton />
              {(row.error || row.urgent) && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute -top-0.5 -right-0.5 size-1.5 rounded-full",
                    row.error || row.highest >= 90 || row.windows.some((w) => w.blocked)
                      ? "bg-[var(--tone-failed)]"
                      : "bg-[var(--tone-waiting)]",
                  )}
                />
              )}
            </span>
          </IconButton>
        );
      })}
      {(onDashboard || onManage) && (
        <div className="mt-auto flex flex-col items-center gap-0.5 pt-1">
          <div
            aria-hidden="true"
            className="mb-0.5 h-px w-5 shrink-0 bg-charcoal-border"
          />
          {onDashboard && (
            <PopoverClose asChild>
              <IconButton
                label="Usage dashboard"
                tooltipSide="left"
                onClick={onDashboard}
              >
                <ChartNoAxesCombined />
              </IconButton>
            </PopoverClose>
          )}
          {onManage && (
            <PopoverClose asChild>
              <IconButton
                label="Manage CLIs"
                tooltipSide="left"
                onClick={onManage}
              >
                <Settings />
              </IconButton>
            </PopoverClose>
          )}
        </div>
      )}
    </div>
  );
}

/** Visual fleet overview row showing an agent's ring gauge, live limits, and bar toggle. */
function OverviewAgentCard({
  row,
  display,
  busy,
  shownInBar,
  onSelect,
  onToggleBar,
}: {
  row: UsageRow;
  display: UsageDisplay;
  busy?: boolean;
  shownInBar: boolean;
  onSelect: () => void;
  onToggleBar: (show: boolean) => void;
}) {
  const hasWindows = row.windows.length > 0;
  const headline = hasWindows ? percentage(row.highest, display) : null;
  const anyBlocked = row.windows.some((w) => w.blocked);
  const tone = hasWindows ? usageTone(row.highest, anyBlocked) : undefined;

  const summary =
    headline !== null
      ? `${row.label}, ${headline}% ${display}`
      : row.error
        ? `${row.label}, unavailable`
        : `${row.label}, details`;

  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-(--ui-row-radius) bg-row-hover p-2 transition-colors hover:bg-control-hover",
      )}
    >
      <Pressable
        aria-label={summary}
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-sm text-left"
      >
        <AgentRingBadge
          icon={row.icon}
          displayPercent={headline}
          usedPercent={hasWindows ? row.highest : 0}
          blocked={anyBlocked}
          error={Boolean(row.error)}
          dimmed={!shownInBar}
        />
        <div className="grid min-w-0 flex-1 gap-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <Text size="control" weight="medium" className="min-w-0 flex-1 text-left">
              {row.label}
            </Text>
            {row.plan && (
              <Text size="caption" tone="muted" className="shrink-0">
                {row.plan}
              </Text>
            )}
            {headline !== null ? (
              <Text
                size="meta"
                weight="semibold"
                bare
                className="shrink-0 tabular-nums"
                style={{ color: tone }}
              >
                {headline}%
              </Text>
            ) : row.error ? (
              <TriangleAlert
                aria-hidden
                className="size-3.5 shrink-0 text-[var(--tone-failed)]"
              />
            ) : (
              <Text size="meta" tone="muted" bare className="shrink-0 tabular-nums">
                --
              </Text>
            )}
          </div>
          {hasWindows ? (
            <>
              <UsageGradientBar
                label={`${row.label} highest ${display}`}
                displayPercent={headline ?? 0}
                usedPercent={row.highest}
                blocked={anyBlocked}
                size="sm"
                decorative
              />
              <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 tabular-nums">
                {row.windows.map((w) => (
                  <Text key={w.id} size="caption" tone="muted" className="max-w-full">
                    {w.label} {percentage(w.usedPercent, display)}%
                  </Text>
                ))}
              </div>
            </>
          ) : row.error ? (
            <Text size="caption" tone="danger" lines={1} full className="text-left">
              {row.error}
            </Text>
          ) : !busy ? (
            <Text size="caption" tone="muted" lines={1} full className="text-left">
              {emptyUsage(row)}
            </Text>
          ) : null}
        </div>
      </Pressable>
      <Switch
        aria-label={`Show ${row.label} in status bar`}
        checked={shownInBar}
        onCheckedChange={onToggleBar}
      />
    </div>
  );
}

type RosterProps = Omit<StatusBarUsageAreaProps, "providers" | "maxVisible"> & {
  rows: UsageRow[];
  now: number;
  selected: UsageRow | undefined;
  onSelect: (id: string | undefined) => void;
};

export function UsageRosterPanel({
  rows,
  now,
  selected,
  onSelect,
  display,
  hidden,
  onDisplayChange,
  onHiddenChange,
  onRefresh,
  busy,
  error,
  onManage,
  onDashboard,
  onNetworkSettings,
}: RosterProps) {
  const visibleCount = rows.filter((row) => !hidden.includes(row.id)).length;
  const toggleVisibility = (id: string, show: boolean) =>
    onHiddenChange(
      show ? hidden.filter((item) => item !== id) : [...hidden, id],
    );

  return (
    <div className="flex min-h-72 min-w-0 flex-1 overflow-hidden">
      <UsageAgentRail
        rows={rows}
        selectedId={selected?.id}
        hidden={hidden}
        display={display}
        onSelect={onSelect}
        onDashboard={onDashboard}
        onManage={onManage}
      />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Header */}
        <div className="flex shrink-0 items-center gap-2 border-b border-charcoal-border px-3 py-2">
          {selected ? (
            <>
              <span className="flex shrink-0 items-center">{selected.icon}</span>
              <Text
                size="control"
                weight="semibold"
                tone="bright"
                className="min-w-0 flex-1"
              >
                {selected.label}
              </Text>
              {selected.plan && <Badge variant="outline">{selected.plan}</Badge>}
            </>
          ) : (
            <>
              <Text
                size="control"
                weight="semibold"
                tone="bright"
                className="min-w-0 flex-1"
              >
                All agents
              </Text>
              {rows.length > 0 && (
                <Text size="caption" tone="muted" className="shrink-0 tabular-nums">
                  {visibleCount} of {rows.length} in bar
                </Text>
              )}
            </>
          )}
          <div className="flex shrink-0 items-center gap-0.5">
            <IconButton
              label={busy ? "Refreshing usage" : "Refresh usage"}
              disabled={busy}
              onClick={() => onRefresh()}
            >
              <RefreshCw
                className={busy ? "motion-safe:animate-spin" : undefined}
              />
            </IconButton>
            <PopoverClose asChild>
              <IconButton size="sm" label="Close">
                <X />
              </IconButton>
            </PopoverClose>
          </div>
        </div>

        {/* Body */}
        <div className="misty-scrollbar-rounded flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          {error && (
            <Surface
              tone="removed"
              radius="lg"
              className="flex min-w-0 items-start gap-2 px-2.5 py-2"
            >
              <TriangleAlert
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-[var(--tone-failed)]"
              />
              <Text
                role="alert"
                size="meta"
                tone="danger"
                wrap
                className="min-w-0 flex-1"
              >
                {error}
              </Text>
            </Surface>
          )}

          {selected ? (
            <>
              <Details row={selected} display={display} now={now} hero />
              <LiveCheck key={selected.id} row={selected} busy={busy} />
            </>
          ) : (
            <div className="grid min-w-0 gap-1.5">
              {rows.map((row) => (
                <OverviewAgentCard
                  key={row.id}
                  row={row}
                  display={display}
                  busy={busy}
                  shownInBar={!hidden.includes(row.id)}
                  onSelect={() => onSelect(row.id)}
                  onToggleBar={(show) => toggleVisibility(row.id, show)}
                />
              ))}
            </div>
          )}

          {onNetworkSettings && (
            <PopoverClose asChild>
              <Button
                variant="secondary"
                size="sm"
                icon={Settings}
                className="self-start"
                onClick={onNetworkSettings}
              >
                Network settings
              </Button>
            </PopoverClose>
          )}
        </div>

        {/* Foot — compact unit switch & visibility control, matching ModelPicker's EffortFoot */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-charcoal-border px-3 py-2">
          <ChoiceGroup
            label="Usage display"
            size="sm"
            value={display}
            onChange={onDisplayChange}
            options={[
              { value: "used", label: "Used" },
              { value: "remaining", label: "Remaining" },
            ]}
          />
          {selected ? (
            <label className="flex shrink-0 cursor-pointer items-center gap-1.5 select-none">
              <Text size="caption" tone="muted">
                In bar
              </Text>
              <Switch
                aria-label={`Show ${selected.label} in status bar`}
                checked={!hidden.includes(selected.id)}
                onCheckedChange={(show) => toggleVisibility(selected.id, show)}
              />
            </label>
          ) : hidden.length > 0 ? (
            <Button
              variant="quiet"
              size="sm"
              onClick={() => onHiddenChange([])}
            >
              Show all
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
