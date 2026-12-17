// Adapted from Orca at 298e0587. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
export type PRCheckDetail = {
  name: string;
  status: "queued" | "in_progress" | "completed";
  conclusion:
    | "success"
    | "failure"
    | "cancelled"
    | "timed_out"
    | "neutral"
    | "skipped"
    | "pending"
    // Manual-approval suites may have no check run/rollup row yet block auto-merge as unstable; expose them separately.
    | "action_required"
    | null;
  url: string | null;
  gitlabAllowedFailure?: boolean;
};
export type CheckStatus = "pending" | "success" | "failure" | "neutral";

export type ProviderCheckSummary = {
  state: "success" | "failure" | "pending" | "neutral" | "none";
  total: number;
  passed: number;
  failed: number;
  /** Subset of failed; absent when cancellation detail is unavailable. */
  cancelled?: number;
  pending: number;
  /** Subset of pending waiting on a human (e.g. workflow approval); absent when none. */
  actionRequired?: number;
  neutral: number;
  /** 'pipeline' when the state is a GitLab pipeline's own verdict, so its counts are not check counts. */
  scope?: "pipeline";
};
