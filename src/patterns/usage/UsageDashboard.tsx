// Adapted from T3 Code's UsagePage (3230a8a3), with Misty's local CLI limit controls.
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE.
import { useState } from "react";
import { ChevronDown, ChevronRight, RefreshCw } from "lucide-react";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../overlays/Dialog";
import { Details, LiveCheck } from "./UsageRosterPanel";
import { UsageModelBreakdown } from "./UsageModelBreakdown";
import { UsageHistoryChart, seriesTone } from "./UsageHistoryChart";
import { formatCount, formatUsd } from "./usage_format";
import {
  rosterRows,
  type UsageProvider,
  type UsageDisplay,
} from "./usage_model";
import type {
  UsageDashboardOptions,
  UsageDashboardReport,
} from "./usage_dashboard_types";

export type {
  UsageDashboardOptions,
  UsageDashboardReport,
} from "./usage_dashboard_types";

export interface UsageDashboardProps {
  shortcutRef?: React.Ref<HTMLDivElement>;
  providers: readonly UsageProvider[];
  display: UsageDisplay;
  options: UsageDashboardOptions;
  report?: UsageDashboardReport;
  onChange: (next: UsageDashboardOptions) => void;
  onClose: () => void;
  onRefresh: () => void;
  busy?: boolean;
  error?: string;
  truncated?: boolean;
}

function History({
  providers,
  options,
  report,
  onChange,
  truncated,
}: UsageDashboardProps & { report: UsageDashboardReport }) {
  const [expanded, setExpanded] = useState<string>();
  const cost = options.metric === "cost";
  const label = (id: string) => providers.find((p) => p.id === id)?.label ?? id;
  const visible = report.providers.filter(
    (id) => !options.hiddenProviders.includes(id),
  );
  const { totals } = report;
  const models = [...totals.models].sort((a, b) =>
    cost
      ? b.costUsd - a.costUsd || b.totalTokens - a.totalTokens
      : b.totalTokens - a.totalTokens || b.costUsd - a.costUsd,
  );
  const unpriced = models.reduce((n, m) => n + m.unpricedRecords, 0);
  const priced = totals.records > unpriced;
  const savings = totals.costQuality.cacheSavingsUsd;
  return (
    <>
      <Text size="meta" tone="muted" wrap>
        This view counts local Misty runs for the current account, profile and
        Space. History starts when this build records its first usage report.
      </Text>
      {truncated && (
        <Text role="status" size="meta" tone="waiting" wrap>
          Showing the latest 50,000 runs in the last 90 days.
        </Text>
      )}
      {!report.providers.length ? (
        <Text size="body" wrap>
          No local usage recorded for this period.
        </Text>
      ) : (
        <div
          className="flex flex-wrap gap-1"
          role="group"
          aria-label="Filter usage by provider"
        >
          {report.providers.map((id, i) => {
            const active = visible.includes(id);
            return (
              <Button
                key={id}
                size="sm"
                variant={active ? "secondary" : "quiet"}
                aria-pressed={active}
                icon={
                  <span aria-hidden className={seriesTone(i)}>
                    <span className="block size-2 rounded-full bg-current" />
                  </span>
                }
                onClick={() =>
                  onChange({
                    ...options,
                    hiddenProviders: active
                      ? [...options.hiddenProviders, id]
                      : options.hiddenProviders.filter((p) => p !== id),
                  })
                }
              >
                {label(id)}
              </Button>
            );
          })}
        </div>
      )}
      {report.providers.length > 0 && !visible.length && (
        <Button
          variant="secondary"
          onClick={() => onChange({ ...options, hiddenProviders: [] })}
        >
          Show all providers
        </Button>
      )}
      {totals.records > 0 && (
        <>
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 tabular-nums">
            <Text size="title" weight="semibold">
              {cost
                ? priced
                  ? formatUsd(totals.costUsd)
                  : "Unpriced"
                : formatCount(totals.totalTokens) + " tokens"}
            </Text>
            <Text size="body" tone="muted">
              {cost
                ? formatCount(totals.totalTokens) + " tokens"
                : priced
                  ? formatUsd(totals.costUsd) + " priced"
                  : "Unpriced"}
            </Text>
            <Text size="body" tone="muted">
              {formatCount(totals.records)}{" "}
              {totals.records === 1 ? "run" : "runs"}
            </Text>
            {savings > 0 && (
              <Text size="meta" tone="added">
                {formatUsd(savings)} estimated cache savings
              </Text>
            )}
          </div>
          {unpriced > 0 && (
            <Text size="meta" tone="muted" wrap>
              {formatCount(unpriced)} {unpriced === 1 ? "run has" : "runs have"}{" "}
              no price. Costs include only priced usage.
            </Text>
          )}
          {(!cost || priced) && (
            <UsageHistoryChart
              report={report}
              providers={visible}
              metric={cost ? "cost" : "tokens"}
              label={label}
            />
          )}
          <section aria-label="Model breakdown" className="min-w-0">
            <Text weight="medium" size="body">
              Models
            </Text>
            <div className="mt-2 divide-y divide-charcoal-border border-y border-charcoal-border">
              {models.map((model) => {
                const key = JSON.stringify([model.provider, model.model]);
                const open = expanded === key;
                const price = Object.hasOwn(options.overrides, model.model)
                  ? options.overrides[model.model]
                  : undefined;
                const amount =
                  model.unpricedRecords === model.records
                    ? "Unpriced"
                    : formatUsd(model.costUsd);
                return (
                  <div key={key} className="min-w-0 py-1">
                    <Button
                      className="w-full"
                      variant="quiet"
                      justify="between"
                      aria-expanded={open}
                      aria-label={model.model + " on " + label(model.provider)}
                      icon={open ? ChevronDown : ChevronRight}
                      onClick={() => setExpanded(open ? undefined : key)}
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        <Text className="min-w-0 flex-1 text-left" size="meta">
                          {model.model}
                        </Text>
                        <Text
                          className="hidden @lg/usage-dashboard:block"
                          size="caption"
                          tone="muted"
                        >
                          {label(model.provider)}
                        </Text>
                        <Text size="meta" className="tabular-nums">
                          {formatCount(model.totalTokens)} tokens
                        </Text>
                        <Text
                          size="meta"
                          className="min-w-20 text-right tabular-nums"
                        >
                          {amount}
                        </Text>
                      </span>
                    </Button>
                    {open && (
                      <UsageModelBreakdown
                        model={model}
                        price={price}
                        onSave={(next) => {
                          const overrides = {
                            ...options.overrides,
                            [model.model]: next,
                          };
                          if (!next) delete overrides[model.model];
                          onChange({
                            ...options,
                            overrides:
                              overrides as UsageDashboardOptions["overrides"],
                          });
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <Text size="caption" tone="muted" wrap>
              Open a model for its token breakdown and custom rates. Costs use
              CLI reports or your saved estimates.
            </Text>
          </section>
        </>
      )}
    </>
  );
}

export function UsageDashboard(props: UsageDashboardProps) {
  const {
    providers,
    options,
    display,
    onClose,
    onChange,
    onRefresh,
    busy,
    error,
    report,
  } = props;
  const now = Date.now();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        ref={props.shortcutRef}
        size="xl"
        layout="scroll"
        tone="page"
      >
        <DialogHeader>
          <DialogTitle>Usage dashboard</DialogTitle>
          <DialogDescription className="sr-only">
            Review CLI limits and local Misty token and cost history.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <div className="@container/usage-dashboard grid min-w-0 gap-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ChoiceGroup
                label="Usage metric"
                value={options.metric}
                options={[
                  { label: "Limits", value: "limits" },
                  { label: "Tokens", value: "tokens" },
                  { label: "Cost", value: "cost" },
                ]}
                onChange={(metric) => onChange({ ...options, metric })}
              />
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {options.metric !== "limits" && (
                  <ChoiceGroup
                    label="Usage period"
                    value={String(options.windowDays)}
                    options={[
                      { value: "1", label: "24h" },
                      { value: "7", label: "7d" },
                      { value: "30", label: "30d" },
                      { value: "90", label: "90d" },
                    ]}
                    onChange={(days) =>
                      onChange({
                        ...options,
                        windowDays: Number(
                          days,
                        ) as UsageDashboardOptions["windowDays"],
                      })
                    }
                  />
                )}
                <IconButton
                  label="Refresh dashboard"
                  disabled={busy}
                  onClick={onRefresh}
                >
                  <RefreshCw
                    className={busy ? "motion-safe:animate-spin" : undefined}
                  />
                </IconButton>
              </div>
            </div>
            {error && (
              <Text role="alert" tone="danger" size="meta" wrap>
                {error}
              </Text>
            )}
            {options.metric === "limits" ? (
              <>
                <Text size="meta" tone="muted" wrap>
                  These limits apply to CLI accounts on this device across all
                  Spaces.
                </Text>
                <div className="grid min-w-0 gap-5 @xl/usage-dashboard:grid-cols-2">
                  {rosterRows(providers, now).map((row) => (
                    <section
                      key={row.id}
                      aria-label={row.label}
                      className="grid min-w-0 content-start gap-3 border-t border-charcoal-border pt-3"
                    >
                      <div className="flex items-center gap-2">
                        {row.icon}
                        <Text weight="medium">{row.label}</Text>
                      </div>
                      <Details row={row} display={display} now={now} />
                      <LiveCheck row={row} busy={busy} />
                    </section>
                  ))}
                </div>
              </>
            ) : report ? (
              <History {...props} report={report} />
            ) : (
              !error && (
                <Text role="status" size="body">
                  Reading local usage…
                </Text>
              )
            )}
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
