import type {
  UsageDashboardModel,
  UsageDashboardReport,
} from "./usage_dashboard_types";
import {
  formatCount,
  formatDayShort,
  formatPercent,
  formatTokens,
  formatUsd,
} from "./usage_format";
import type { UsageChartMetric } from "./usage_chart";
import type { UsageRow } from "./usage_model";

/** What a period of the chart is called: its hour, or its day. */
export function periodLabel(period: string, full: boolean) {
  if (!period.includes("T")) return formatDayShort(period);
  return new Date(period).toLocaleString(undefined, {
    ...(full
      ? ({ month: "short", day: "numeric", timeZoneName: "short" } as const)
      : {}),
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Why a provider has no limits to show. */
export function emptyUsage(provider: Pick<UsageRow, "expired" | "note">) {
  if (provider.expired)
    return "The last limit reset. Waiting for a new CLI reading.";
  return provider.note || "Waiting for the first CLI reading.";
}

export const modelCost = (model: UsageDashboardModel) =>
  model.unpricedRecords === model.records
    ? "Unpriced"
    : formatUsd(model.costUsd);

/** What a report adds up to, in words, with the models that used the most first. */
export function usageSummary(
  { totals }: UsageDashboardReport,
  metric: UsageChartMetric,
) {
  const cost = metric === "cost";
  const models = [...totals.models].sort((a, b) =>
    cost
      ? b.costUsd - a.costUsd || b.totalTokens - a.totalTokens
      : b.totalTokens - a.totalTokens || b.costUsd - a.costUsd,
  );
  const unpriced = models.reduce((n, m) => n + m.unpricedRecords, 0);
  const priced = totals.records > unpriced;
  const tokens = formatCount(totals.totalTokens) + " tokens";
  return {
    models,
    priced,
    headline: cost ? (priced ? formatUsd(totals.costUsd) : "Unpriced") : tokens,
    beside: cost
      ? tokens
      : priced
        ? formatUsd(totals.costUsd) + " priced"
        : "Unpriced",
    runs: `${formatCount(totals.records)} ${totals.records === 1 ? "run" : "runs"}`,
    savings:
      totals.costQuality.cacheSavingsUsd > 0
        ? `${formatUsd(totals.costQuality.cacheSavingsUsd)} estimated cache savings`
        : undefined,
    unpricedNote: unpriced
      ? `${formatCount(unpriced)} ${unpriced === 1 ? "run has" : "runs have"} no price. Costs include only priced usage.`
      : undefined,
  };
}

/** What went into a model's tokens and what they cost. */
export function modelFacts(
  model: UsageDashboardModel,
): (readonly [label: string, value: string])[] {
  const { tokens } = model;
  const input =
    tokens.uncachedInputTokens +
    tokens.cachedInputTokens +
    tokens.cacheCreationTokens;
  const pricedTokens = model.totalTokens - model.unpricedTokens;
  const thinking = Math.min(tokens.outputTokens, tokens.reasoningTokens);
  return [
    ["Input", formatCount(tokens.uncachedInputTokens)],
    ["Cache read", formatCount(tokens.cachedInputTokens)],
    ["Cache write", formatCount(tokens.cacheCreationTokens)],
    ["Output", formatCount(tokens.outputTokens - thinking)],
    ["Reasoning", formatCount(thinking)],
    [
      "Cache hit rate",
      input ? formatPercent(tokens.cachedInputTokens / input) : "Unavailable",
    ],
    [
      "Cost per million",
      pricedTokens > 0
        ? formatUsd((model.costUsd / pricedTokens) * 1_000_000)
        : "Unpriced",
    ],
    ["Unpriced tokens", formatCount(model.unpricedTokens)],
  ];
}

/** What the chart says about one of its periods. */
export function periodSummary(
  { missing, priced }: Pick<UsageDashboardReport, "missing" | "priced">,
  period: string,
  total: number,
  metric: UsageChartMetric,
) {
  const incomplete = metric === "cost" && missing.has(period);
  const amount =
    incomplete && !priced.has(period)
      ? "Unpriced"
      : metric === "tokens"
        ? formatTokens(total) + " tokens"
        : formatUsd(total) + (incomplete ? " priced" : "");
  return periodLabel(period, true) + " · " + amount;
}
