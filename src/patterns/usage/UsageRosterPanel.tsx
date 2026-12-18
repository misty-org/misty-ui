// Adapted from Orca's UsageRosterPanel and ProviderDetailsMenu.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useState } from "react";
import { ArrowLeft, ChartNoAxesCombined, ChevronRight, RefreshCw, Settings } from "lucide-react";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { IconButton } from "../../controls/IconButton";
import { Switch } from "../../controls/Switch";
import { Text } from "../../display/Text";
import { Meter } from "../../feedback/Progress";
import { PopoverClose, PopoverHeader } from "../../overlays/Popover";
import type { StatusBarUsageAreaProps } from "./StatusBarUsageArea";
import {
  percentage,
  resetLabel,
  type UsageDisplay,
  type UsageRow,
} from "./usage_model";

function emptyMessage(provider: UsageRow) {
  if (provider.expired)
    return "The last limit reset. Waiting for a new CLI reading.";
  return provider.note || "Waiting for the first CLI reading.";
}

export function LiveCheck({ row, busy }: { row: UsageRow; busy?: boolean }) {
  const [review, setReview] = useState(false);
  const check = row.check;
  if (!check) return null;
  return review ? (
    <div
      className="grid gap-2"
      role="group"
      aria-label={`Check ${row.label} usage`}
    >
      <Text size="meta" wrap>
        {check.explanation}
      </Text>
      <div className="flex justify-end gap-2">
        <Button variant="quiet" onClick={() => setReview(false)}>
          Cancel
        </Button>
        <Button
          disabled={busy}
          onClick={() => {
            setReview(false);
            check.onConfirm();
          }}
        >
          Check usage
        </Button>
      </div>
    </div>
  ) : (
    <Button
      icon={RefreshCw}
      variant="secondary"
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
}: {
  row: UsageRow;
  display: UsageDisplay;
  now: number;
}) {
  return (
    <div className="grid gap-3">
      {row.error && (
        <Text role="alert" size="meta" tone="danger" wrap>
          {row.error}
        </Text>
      )}
      {!row.windows.length && !row.error && (
        <Text size="meta" tone="muted" wrap>
          {emptyMessage(row)}
        </Text>
      )}
      {row.plan && <Text size="meta">{row.plan}</Text>}
      {row.windows.map((limit) => {
        const value = percentage(limit.usedPercent, display);
        return (
          <div key={limit.id} className="grid gap-1">
            <div className="flex items-center justify-between gap-2">
              <Text size="meta">{limit.label}</Text>
              <Text size="meta" weight="medium" className="tabular-nums">
                {value}% {display}
              </Text>
            </div>
            <Meter
              label={`${row.label} ${limit.label} ${display}`}
              share={value / 100}
              progress={display === "remaining"}
              high={0.8}
            />
            {limit.blocked && (
              <Text size="caption" tone="danger">
                Limit reached
              </Text>
            )}
            {limit.resetsAt != null && (
              <Text size="caption" tone="muted" wrap>
                {resetLabel(limit.resetsAt, now)} ·{" "}
                {new Date(limit.resetsAt).toLocaleString()}
              </Text>
            )}
          </div>
        );
      })}
      {row.windows.length > 0 && row.note && (
        <Text size="meta" tone="muted" wrap>
          {row.note}
        </Text>
      )}
      {row.fetchedAt != null && (
        <Text size="caption" tone="muted" wrap>
          Last CLI report · {new Date(row.fetchedAt).toLocaleString()}
        </Text>
      )}
    </div>
  );
}

type RosterProps = Omit<StatusBarUsageAreaProps, "providers"> & {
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
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <PopoverHeader title={selected?.label ?? "Usage"} />
      {selected && (
        <Button
          icon={ArrowLeft}
          variant="quiet"
          size="sm"
          className="self-start"
          onClick={() => onSelect(undefined)}
        >
          All providers
        </Button>
      )}
      <ChoiceGroup
        label="Usage display"
        size="sm"
        fill
        value={display}
        onChange={onDisplayChange}
        options={[
          { value: "used", label: "Used" },
          { value: "remaining", label: "Remaining" },
        ]}
      />
      {error && (
        <Text role="alert" size="meta" tone="danger" wrap>
          {error}
        </Text>
      )}
      <div className="grid min-h-0 max-h-[50vh] gap-3 overflow-y-auto">
        {selected ? (
          <>
            <Details row={selected} display={display} now={now} />
            <LiveCheck key={selected.id} row={selected} busy={busy} />
          </>
        ) : (
          rows.map((row) => (
            <div key={row.id} className="grid min-w-0 gap-1">
              <div className="flex items-center gap-2">
                <Button
                  variant="quiet"
                  icon={row.icon}
                  iconEnd={ChevronRight}
                  justify="start"
                  className="flex-1"
                  shrink
                  onClick={() => onSelect(row.id)}
                >
                  <Text className="flex-1 text-left">{row.label}</Text>
                  {row.windows.length > 0 && (
                    <Text size="meta" className="tabular-nums">
                      {percentage(row.highest, display)}%
                    </Text>
                  )}
                </Button>
                <Switch
                  aria-label={`Show ${row.label} in status bar`}
                  checked={!hidden.includes(row.id)}
                  onCheckedChange={(show) =>
                    onHiddenChange(
                      show
                        ? hidden.filter((id) => id !== row.id)
                        : [...hidden, row.id],
                    )
                  }
                />
              </div>
              {row.error && (
                <Text size="caption" tone="danger" wrap>
                  {row.error}
                </Text>
              )}
              {!row.windows.length && !row.error && !busy && (
                <Text size="caption" tone="muted" wrap>
                  {emptyMessage(row)}
                </Text>
              )}
              {row.windows.length > 0 && (
                <Text size="caption" tone="muted" wrap>
                  {row.windows
                    .map(
                      (w) =>
                        `${w.label} ${percentage(w.usedPercent, display)}%`,
                    )
                    .join(" · ")}
                </Text>
              )}
            </div>
          ))
        )}
      </div>
      {onNetworkSettings && (
        <PopoverClose asChild>
          <Button
            variant="secondary"
            size="sm"
            icon={Settings}
            onClick={onNetworkSettings}
          >
            Network settings
          </Button>
        </PopoverClose>
      )}
      {onDashboard && (
        <PopoverClose asChild>
          <Button icon={ChartNoAxesCombined} variant="secondary" onClick={onDashboard}>
            Usage dashboard
          </Button>
        </PopoverClose>
      )}
      <div className="flex items-center justify-between gap-2">
        {onManage && (
          <PopoverClose asChild>
            <Button
              variant="quiet"
              size="sm"
              icon={Settings}
              onClick={onManage}
            >
              Manage CLIs
            </Button>
          </PopoverClose>
        )}
        <IconButton
          label={busy ? "Refreshing usage" : "Refresh usage"}
          disabled={busy}
          onClick={() => onRefresh()}
        >
          <RefreshCw
            className={busy ? "motion-safe:animate-spin" : undefined}
          />
        </IconButton>
      </div>
    </div>
  );
}
