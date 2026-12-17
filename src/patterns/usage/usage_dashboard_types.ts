import type { UsageModelPriceOverride } from "./usage_price_form";

export interface UsageDashboardOptions {
  metric: "limits" | "tokens" | "cost";
  windowDays: 1 | 7 | 30 | 90;
  hiddenProviders: string[];
  overrides: Record<string, UsageModelPriceOverride>;
}
export interface UsageDashboardModel {
  model: string;
  provider: string;
  totalTokens: number;
  costUsd: number;
  records: number;
  unpricedRecords: number;
  unpricedTokens: number;
  tokens: {
    uncachedInputTokens: number;
    cachedInputTokens: number;
    cacheCreationTokens: number;
    outputTokens: number;
    reasoningTokens: number;
  };
}
export interface UsageDashboardReport {
  providers: readonly string[];
  periods: readonly string[];
  byPeriod: ReadonlyMap<
    string,
    {
      byProvider: ReadonlyMap<string, { totalTokens: number; costUsd: number }>;
    }
  >;
  missing: ReadonlySet<string>;
  priced: ReadonlySet<string>;
  totals: {
    totalTokens: number;
    costUsd: number;
    records: number;
    models: readonly UsageDashboardModel[];
    costQuality: { cacheSavingsUsd: number };
  };
}
