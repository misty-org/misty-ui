// Adapted from Orca's workspace-status-defaults, worktree-group-keys and
// order-empty-query-worktrees. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { Circle, CircleCheck, CircleDot, CircleDashed } from "lucide-react";
import { compareSidebarText } from "../workbench/text_order";

export const workspaceStatuses = [
  { id: "todo", label: "Todo", icon: Circle },
  { id: "in-progress", label: "In progress", icon: CircleDot },
  { id: "in-review", label: "In review", icon: CircleDashed },
  { id: "completed", label: "Done", icon: CircleCheck },
] as const;
export type WorkspaceStatus = (typeof workspaceStatuses)[number]["id"];
export type WorkspaceGrouping = "none" | "workspace-status" | "project";
export type WorkspaceDraft = {
  name: string;
  status: WorkspaceStatus;
  projectId?: string;
};
export type WorkspaceEntry = WorkspaceDraft & {
  id: string;
  lastActivityAt: number;
  visitedAt?: number;
  archived?: boolean;
};
export type WorkspaceProject = { id: string; name: string };
export function workspaceStatus(id: string) {
  return (
    workspaceStatuses.find((status) => status.id === id) ?? workspaceStatuses[0]
  );
}

/** Current is excluded from quick switch, and available via explicit search. */
export function orderWorkspaceChoices(
  visible: readonly WorkspaceEntry[],
  current?: string,
) {
  const switchable = visible.filter(
    (item) => item.id !== current && !item.archived,
  );
  return switchable.sort((a, b) => {
    const aVisited = a.visitedAt;
    const bVisited = b.visitedAt;
    if (aVisited != null && bVisited != null) {
      if (bVisited !== aVisited) return bVisited - aVisited;
    } else if (aVisited != null) return -1;
    else if (bVisited != null) return 1;
    else if (b.lastActivityAt !== a.lastActivityAt)
      return b.lastActivityAt - a.lastActivityAt;
    return compareSidebarText(a.name, b.name) || a.id.localeCompare(b.id);
  });
}

export function groupWorkspaceEntries(
  entries: readonly WorkspaceEntry[],
  groupBy: WorkspaceGrouping,
  projects: readonly WorkspaceProject[],
) {
  const groups = new Map<
    string,
    { key: string; title: string; rows: WorkspaceEntry[] }
  >();
  const names = new Map(projects.map((project) => [project.id, project.name]));
  for (const entry of entries) {
    if (entry.archived) continue;
    const status = workspaceStatus(entry.status);
    const project = entry.projectId && names.get(entry.projectId);
    const [key, title] =
      groupBy === "workspace-status"
        ? (["status:" + status.id, status.label] as const)
        : groupBy === "project"
          ? project
            ? (["project:" + entry.projectId, project] as const)
            : (["no-project", "No project"] as const)
          : (["all", "Workspaces"] as const);
    const group = groups.get(key) ?? {
      key,
      title,
      rows: [] as WorkspaceEntry[],
    };
    group.rows.push(entry);
    groups.set(key, group);
  }
  const result = Array.from(groups.values());
  if (groupBy === "workspace-status")
    result.sort(
      (a, b) =>
        workspaceStatuses.findIndex((s) => "status:" + s.id === a.key) -
        workspaceStatuses.findIndex((s) => "status:" + s.id === b.key),
    );
  if (groupBy === "project")
    result.sort(
      (a, b) =>
        Number(a.key === "no-project") - Number(b.key === "no-project") ||
        compareSidebarText(a.title, b.title),
    );
  return result;
}

/** Next and previous follow the same pinned, grouped and sorted rows as Workbench. */
export function workspaceNavigationOrder(
  entries: readonly WorkspaceEntry[],
  groupBy: WorkspaceGrouping,
  projects: readonly WorkspaceProject[],
  {
    pinned,
    sort,
  }: { pinned: readonly string[]; sort: "default" | "recent" | "name" },
) {
  const byRow = new Map<string, WorkspaceEntry>();
  const pinIds = new Set(pinned);
  const remaining = groupWorkspaceEntries(entries, groupBy, projects).flatMap(
    ({ rows }) => {
      const unpinned = rows.filter((item) => {
        const id = "local:" + item.id;
        if (!pinIds.has(id)) return true;
        byRow.set(id, item);
        return false;
      });
      if (sort === "name")
        unpinned.sort((a, b) => compareSidebarText(a.name, b.name));
      if (sort === "recent")
        unpinned.sort((a, b) => b.lastActivityAt - a.lastActivityAt);
      return unpinned;
    },
  );
  return [...pinned.flatMap((id) => byRow.get(id) ?? []), ...remaining];
}
