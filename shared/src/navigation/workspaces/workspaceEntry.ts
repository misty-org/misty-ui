/** Where a workspace stands, in the order work moves. */
export const workspaceStatusNames = [
  { id: "todo", label: "Todo" },
  { id: "in-progress", label: "In progress" },
  { id: "in-review", label: "In review" },
  { id: "completed", label: "Done" },
] as const;
export type WorkspaceStatus = (typeof workspaceStatusNames)[number]["id"];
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

/** The status with this ID. Anything else counts as work that hasn't started. */
export function workspaceStatusId(id: unknown): WorkspaceStatus {
  return (
    workspaceStatusNames.find((status) => status.id === id) ??
    workspaceStatusNames[0]
  ).id;
}
