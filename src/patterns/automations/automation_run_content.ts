// Adapted from Orca shared/automations/history/automation-run-content.ts,
// renderer/src/components/automations/runs/automation-usage-model.ts and
// renderer/src/lib/compact-count-format.ts. Copyright (c) 2026 Lovecast Inc.
// MIT, see NOTICE. Misty only displays usage actually recorded with the reply.
export type AutomationRunOutputData = {
  prompt: string;
  promptChanged: boolean;
  state: "running" | "stopped" | "failed" | "completed" | "waiting";
  outputSnapshot?: { content: string };
  error?: string;
  model?: string;
  durationMs?: number;
  input?: number;
  output?: number;
  costUsd?: number;
};

export type AutomationRunInspection = {
  key: string;
  current(): boolean;
  onInvalidate(clear: () => void): () => void;
  read(signal: AbortSignal): Promise<AutomationRunOutputData>;
};
export function getAutomationRunContent(
  run: AutomationRunOutputData,
  noOutputContent = "No output content available.",
): string {
  const savedOutput = run.outputSnapshot?.content.trim();
  if (savedOutput) {
    return run.outputSnapshot?.content ?? savedOutput;
  }
  return run.error ?? noOutputContent;
}
// Expects value >= 1000; callers format smaller values themselves.
function formatCompactThousandsAndUp(
  value: number,
  millionSuffix: "m" | "M",
): string {
  // Why: pick the unit after rounding, so 999,500 reads 1.0m (not 1000k) and 999,500,000 reads 1.0B (not 1000M).
  const billionSuffix = millionSuffix === "M" ? "B" : "b";
  if (Math.round(value / 1_000_000) >= 1000) {
    return `${(value / 1_000_000_000).toFixed(Math.round(value / 100_000_000) >= 100 ? 0 : 1)}${billionSuffix}`;
  }
  if (Math.round(value / 1000) >= 1000) {
    return `${(value / 1_000_000).toFixed(Math.round(value / 100_000) >= 100 ? 0 : 1)}${millionSuffix}`;
  }
  return `${(value / 1000).toFixed(Math.round(value / 100) >= 100 ? 0 : 1)}k`;
}
export function formatAutomationTokens(
  value: number | null | undefined,
  intlLocale?: string,
): string {
  if (!value) {
    return "0";
  }
  if (value >= 1_000) {
    return formatCompactThousandsAndUp(value, "M");
  }
  return value.toLocaleString(intlLocale);
}
export function formatAutomationCost(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  if (value > 0 && value < 0.01) {
    return `$${value.toFixed(4)}`;
  }
  return `$${value.toFixed(2)}`;
}
