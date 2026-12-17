// Adapted from Orca's resource-pty-view-model. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { qualifyDuplicateWorkspaceNames } from "./resource_pty_group_names";

export interface ResourceSession {
  id: string;
  folder: string;
  workspace: string;
  label: string;
  agent: string | null;
  state: "idle" | "working" | "blocked" | "unknown";
  /** Unbound is only established after the terminal layout is loaded. */
  binding: "bound" | "unbound" | "pending";
  project?: string;
  lastActivityAt?: number;
}

export interface ResourcePtyRow {
  session: ResourceSession;
  workspace: string;
  workspaceId: string;
  workspacePath: string;
  project?: string;
  lastActivityAt: number;
  sortName: string;
  binding: ResourceSession["binding"];
}
export interface ResourcePtyGroup {
  key: string;
  kind: "workspace" | "unbound";
  name: string | null;
  rows: ResourcePtyRow[];
}

export function resourceSessionsByWorkspace(
  sessions: readonly ResourceSession[],
) {
  return groupResourcePtyRows(
    sessions.map((session) => ({
      session,
      workspace: session.workspace,
      workspaceId: session.folder,
      workspacePath: session.folder,
      project: session.project,
      lastActivityAt: session.lastActivityAt ?? 0,
      sortName: session.label.trim().toLocaleLowerCase(),
      binding: session.binding,
    })),
  );
}

export const UNBOUND_RESOURCE_PTY_GROUP_KEY = "unbound";

export function resourcePtyGroupKey(row: ResourcePtyRow): string {
  return row.binding === "unbound"
    ? UNBOUND_RESOURCE_PTY_GROUP_KEY
    : `workspace:${row.workspaceId ?? ""}`;
}

export function groupResourcePtyRows(
  rows: readonly ResourcePtyRow[],
): ResourcePtyGroup[] {
  const unbound: ResourcePtyGroup = {
    key: UNBOUND_RESOURCE_PTY_GROUP_KEY,
    kind: "unbound",
    name: null,
    rows: [],
  };
  const workspaces = new Map<
    string,
    ResourcePtyGroup & { sortName: string; lastActivityAt: number; id: string }
  >();
  for (const row of rows) {
    if (row.binding === "unbound") {
      unbound.rows.push(row);
      continue;
    }
    const id = row.workspaceId ?? "";
    let workspace = workspaces.get(id);
    if (!workspace) {
      workspace = {
        key: resourcePtyGroupKey(row),
        kind: "workspace",
        id,
        name: row.workspace,
        sortName: row.workspace?.trim().toLocaleLowerCase() ?? "\uffff",
        lastActivityAt: 0,
        rows: [],
      };
      workspaces.set(id, workspace);
    }
    workspace.rows.push(row);
    workspace.lastActivityAt = Math.max(
      workspace.lastActivityAt,
      row.lastActivityAt,
    );
  }
  const byName = (a: ResourcePtyRow, b: ResourcePtyRow): number =>
    a.sortName.localeCompare(b.sortName) ||
    a.session.id.localeCompare(b.session.id);
  const groups: ResourcePtyGroup[] = [...workspaces.values()].sort(
    (a, b) =>
      b.lastActivityAt - a.lastActivityAt ||
      a.sortName.localeCompare(b.sortName) ||
      a.id.localeCompare(b.id),
  );
  for (const group of groups) {
    group.rows.sort(byName);
  }
  qualifyDuplicateWorkspaceNames(groups);
  if (unbound.rows.length > 0) {
    unbound.rows.sort(byName);
    // Why first: PTYs no tab owns are the cleanup target, so they stay one click away.
    groups.unshift(unbound);
  }
  return groups;
}
