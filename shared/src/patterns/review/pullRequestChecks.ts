import { assignUniqueListKeys } from "./details-list-keys";
import { sortChecksBySeverity } from "./pr-check-severity-order";
import { getCheckStatusLabel } from "./pr-check-status-label";
import {
  classifyCheckOutcome,
  getProviderChecksLabel,
  getProviderChecksOutcome,
  summarizeProviderChecks,
} from "./provider-check-summary";
import type { PRCheckDetail } from "./types";

export type PullRequestCheck = {
  name: string;
  status: string;
  providerStatus?: string | null;
  url?: string | null;
};

// Native clients prior to providerStatus return pass / fail / pending.
function detail(check: PullRequestCheck): PRCheckDetail {
  const state = (check.providerStatus || check.status).toLowerCase();
  let conclusion: PRCheckDetail["conclusion"];
  switch (state) {
    case "successful":
    case "success":
    case "pass":
      conclusion = "success";
      break;
    case "failed":
    case "failure":
    case "fail":
    case "error":
    case "stale":
    case "startup_failure":
      conclusion = "failure";
      break;
    case "stopped":
    case "canceled":
    case "cancelled":
      conclusion = "cancelled";
      break;
    case "manual":
    case "action_required":
      conclusion = "action_required";
      break;
    case "timed_out":
    case "skipped":
    case "neutral":
      conclusion = state;
      break;
    case "completed":
      conclusion = "neutral";
      break;
    default:
      conclusion = "pending";
  }
  const status =
    conclusion !== "pending"
      ? "completed"
      : state === "queued"
        ? "queued"
        : "in_progress";
  return { name: check.name, status, conclusion, url: check.url ?? null };
}

// Checks fix prompt helper, using the
// same provider aliases and human-readable statuses as the visible rows.
export function brokenPullRequestChecks(checks: readonly PullRequestCheck[]) {
  return checks
    .map(detail)
    .filter((check) => classifyCheckOutcome(check) === "failed")
    .map((check) => ({
      name: check.name,
      status: getCheckStatusLabel(check),
      url: check.url,
    }));
}

const tones = { success: "green", failure: "red", pending: "amber" } as const;

/** Every check with the worst first, and what they come to together. */
export function checkList(checks: readonly PullRequestCheck[]) {
  const list = checks.map(detail);
  const summary = summarizeProviderChecks(list);
  const outcome = getProviderChecksOutcome(summary);
  return {
    summary,
    tone: outcome === "success" || outcome === "failure" || outcome === "pending" ? tones[outcome] : undefined,
    label: getProviderChecksLabel(summary),
    rows: assignUniqueListKeys(sortChecksBySeverity(list), (check) => JSON.stringify([check.name, check.url])),
  };
}
