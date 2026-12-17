// Adapted from Orca workspace-last-active, workspace-cleanup-evaluation and
// workspace-cleanup-policy. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import type { WorkspaceEntry } from "./workspace_model";

export interface StaleWorktreeItem {
  id: string;
  name: string;
  repoRoot: string;
  path: string;
  project?: string;
}

export type MaintenanceAction = "remove-worktree" | "archive" | "prune-stale";

export interface MaintenanceSelectionItem {
  kind: "workspace" | "stale";
  id: string;
  action: MaintenanceAction;
}

export interface MaintenanceRunRow {
  id: string;
  kind: "workspace" | "stale";
  name: string;
  action: MaintenanceAction;
  status: "pending" | "running" | "done" | "kept" | "failed" | "cancelled";
  reason?: string;
}

export interface MaintenanceGit {
  worktree: boolean;
  changed: number;
  untracked: number;
  conflicts: number;
  detached: boolean;
  ahead: number | null;
  operation: boolean;
  locked?: boolean;
  branch?: string | null;
  head?: string | null;
  isProjectRoot?: boolean;
  writable?: boolean;
  staleWorktrees?: readonly { name: string; path: string }[];
}

export interface MaintenanceEntry {
  entry: WorkspaceEntry;
  project?: string;
  active: boolean;
  pinned: boolean;
  shared: boolean;
  git: MaintenanceGit | "unlinked" | "folder" | "unknown" | "pending";
  drafts: number;
  chatDraft: boolean;
  sessions:
    { shells: number; agents: number; clients: number } | "pending" | "unknown";
  ports?: number | "pending" | "unknown";
  hasChildren?: boolean;
}

const DAY_MS = 86_400_000;
// Orca's default inactive threshold. Only a review filter, never a deletion rule.
const afterDays = 30;
const finite = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) ? value : 0;

export function describeMaintenance(row: MaintenanceEntry, now: number) {
  const { entry, git, sessions } = row;
  const last = Math.max(finite(entry.lastActivityAt), finite(entry.visitedAt));
  const elapsed = now - last;
  const days = Math.floor(Math.max(0, elapsed) / DAY_MS);
  const inactive = last > 0 && elapsed >= afterDays * DAY_MS && !row.active;
  const activity = row.active
    ? "Open now"
    : last <= 0
      ? "Activity unknown"
      : days === 0
        ? "Active today"
        : days === 1
          ? "Active yesterday"
          : "Last active " + days + " days ago";

  const details = [
    row.project,
    entry.archived && "Archived",
    activity,
    row.pinned && "Pinned",
  ];
  const reasons: string[] = [];
  if (typeof git === "object") {
    details.push(git.worktree ? "Linked worktree" : "Primary checkout");
    if (git.detached) details.push("Detached HEAD");
  } else if (git === "folder") details.push("Folder without Git");
  else if (git === "unlinked") details.push("No linked folder");

  // Preserve Orca's protection ordering but expose every warning in the
  // preview. Unknown status is never presented as clean or safe to remove.
  const blockers: string[] = [];
  if (row.active) blockers.push("Open now");
  if (row.pinned) blockers.push("Pinned");
  if (typeof sessions === "object") {
    if (sessions.agents) reasons.push(count(sessions.agents, "agent terminal"));
    if (sessions.shells) reasons.push(count(sessions.shells, "running shell"));
    if (sessions.clients) reasons.push(count(sessions.clients, "Herdr client"));
    if (sessions.agents + sessions.shells + sessions.clients > 0)
      blockers.push("Active terminal sessions");
  } else if (sessions === "unknown") {
    reasons.push("Session status unavailable");
    blockers.push("Session status unavailable");
  } else if (sessions === "pending") {
    blockers.push("Checking sessions");
  }
  if (row.ports === "unknown") {
    reasons.push("Port status unavailable");
    blockers.push("Port status unavailable");
  } else if (row.ports === "pending") {
    blockers.push("Checking listening ports");
  } else if (typeof row.ports === "number" && row.ports > 0) {
    const label = count(row.ports, "listening port");
    reasons.push(label);
    blockers.push(label);
  }
  if (row.shared) {
    reasons.push("Shared checkout");
    blockers.push("Shared checkout");
  }
  if (row.drafts) {
    const label = count(row.drafts, "unsaved file");
    reasons.push(label);
    blockers.push(label);
  }
  if (row.chatDraft) {
    reasons.push("Unsaved chat editor changes");
    blockers.push("Unsaved chat editor changes");
  }
  if (typeof git === "object") {
    if (!git.worktree) blockers.push("Primary checkout");
    if (git.isProjectRoot) blockers.push("Linked project root");
    if (git.locked) {
      reasons.push("Worktree locked");
      blockers.push("Worktree locked");
    }
    if (git.writable === false) {
      reasons.push("Folder not writable");
      blockers.push("Folder not writable");
    }
    if (git.operation) {
      reasons.push("Git operation in progress");
      blockers.push("Git operation in progress");
    }
    if (git.conflicts) {
      const label = count(git.conflicts, "conflict");
      reasons.push(label);
      blockers.push(label);
    }
    if (git.changed) {
      reasons.push(
        count(git.changed, "changed file") +
          (git.untracked ? " (" + git.untracked + " untracked)" : ""),
      );
      blockers.push(count(git.changed, "changed file"));
    } else details.push("No local Git changes");
    if (git.ahead === null) {
      reasons.push("Upstream status unknown");
      blockers.push("Upstream status unknown");
    } else if (git.ahead) {
      const label = count(git.ahead, "commit") + " ahead";
      reasons.push(label);
      blockers.push(label);
    }
  } else if (git === "unknown") {
    reasons.push("Git status unavailable");
    blockers.push("Git status unavailable");
  } else if (git === "pending") {
    blockers.push("Checking Git status");
  }

  const canRemoveWorktree =
    typeof git === "object" && git.worktree && blockers.length === 0;
  const portsSafe = row.ports === undefined || row.ports === 0;
  const sessionsSafe =
    typeof sessions === "object" &&
    sessions.agents + sessions.shells + sessions.clients === 0;
  const canArchive =
    !entry.archived &&
    !row.active &&
    !row.pinned &&
    row.drafts === 0 &&
    !row.chatDraft &&
    sessionsSafe &&
    portsSafe;
  const defaultAction: MaintenanceAction | null = canRemoveWorktree
    ? "remove-worktree"
    : canArchive
      ? "archive"
      : null;

  return {
    entry,
    project: row.project,
    inactive,
    last,
    details: details.filter(Boolean).join(" · "),
    warnings: reasons.join(" · "),
    blockers,
    canRemoveWorktree,
    canArchive,
    defaultAction,
  };
}

export function defaultMaintenanceAction(
  row: MaintenanceEntry,
  now: number,
): MaintenanceAction | null {
  return describeMaintenance(row, now).defaultAction;
}

export function count(n: number, unit: string) {
  return n + " " + unit + (n === 1 ? "" : "s");
}
