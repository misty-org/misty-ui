// Adapted from Orca automations/runs/automation-runs-dashboard-model.ts.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
export type AutomationRunOutcome =
  "reply" | "failed" | "active" | "stopped" | "unavailable";

// Misty can verify an agent reply, not task success. Missing threads and
// intentionally stopped requests are distinct from dispatch failures.
export function countAutomationRunOutcomes(
  entries: readonly { at: number; outcome: AutomationRunOutcome }[],
  now: number,
) {
  const dayAgo = now - 24 * 60 * 60 * 1000;
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const counts = { replies24h: 0, failed24h: 0, replies7d: 0, failed7d: 0 };
  for (const entry of entries) {
    if (entry.at > now) continue;
    const replied = entry.outcome === "reply";
    const failed = entry.outcome === "failed";
    if (entry.at >= weekAgo) {
      counts.replies7d += replied ? 1 : 0;
      counts.failed7d += failed ? 1 : 0;
    }
    if (entry.at >= dayAgo) {
      counts.replies24h += replied ? 1 : 0;
      counts.failed24h += failed ? 1 : 0;
    }
  }
  return counts;
}
