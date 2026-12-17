import type { WorkspaceCardSession } from "./WorkspaceCard";

export type WorkspaceActivity = ReadonlyMap<
  string,
  { branch?: string; sessions: readonly WorkspaceCardSession[] }
>;
export interface WorkspaceActivityProps {
  activity?: WorkspaceActivity;
  onOpenSession?(workspaceId: string, sessionId: string): void;
}

export function sessionLabel(session: WorkspaceCardSession) {
  return session.label || session.agent || "Terminal";
}

export function sessionStatus(active: WorkspaceCardSession) {
  return active.state === "blocked"
    ? "Needs input"
    : active.state === "working"
      ? "Working"
      : active.state === "idle"
        ? "Idle"
        : "Running";
}

export function workspaceActivityLabel(
  sessions?: readonly WorkspaceCardSession[],
) {
  if (!sessions?.length) return "";
  const active =
    sessions.find((session) => session.state === "blocked") ??
    sessions.find((session) => session.state === "working") ??
    sessions[0]!;
  return sessionStatus(active) + " · " + sessionLabel(active);
}
