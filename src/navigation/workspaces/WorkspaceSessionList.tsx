import { Tooltip } from "../../overlays/Tooltip";
import { Copy, Play, RefreshCw, Square } from "lucide-react";
import { useState } from "react";
import { IconButton } from "../../controls/IconButton";
import { Pressable } from "../../controls/Pressable";
import { RowItem } from "../../display/RowItem";
import { Text } from "../../display/Text";
import { ConfirmDeleteDialog } from "../../overlays/ConfirmDeleteDialog";
import { MenuItem } from "../../overlays/MenuItem";
import { RowActions } from "../../overlays/RowActions";
import type { ResourceSession } from "../../patterns/resources/resource_pty_groups";
import { NavRowLabel } from "../NavRow";
import {
  type WorkspaceCardSession,
  WorktreeCardAgentMarkStack,
} from "./WorkspaceCard";

type Session = ResourceSession;

export interface WorkspaceSessionListProps {
  sessions: readonly Session[];
  busy: boolean;
  onRefresh(): void;
  onResume(session: Session): void;
  onStop(session: Session): Promise<void>;
  onCopyId(session: Session): void;
}

export function isAgent(session: WorkspaceCardSession) {
  return !!session.agent || session.id.startsWith("mode-terminal-agent-");
}
function sameSession(
  current: WorkspaceCardSession,
  target: WorkspaceCardSession,
) {
  return (
    current.id === target.id &&
    current.folder === target.folder &&
    current.label === target.label &&
    current.state === target.state &&
    current.binding === target.binding &&
    current.agent === target.agent
  );
}
function sessionActivity(session: Session) {
  switch (session.state) {
    case "blocked":
      return "Needs input";
    case "working":
      return "Working";
    case "idle":
      return "Idle";
    default:
      return isAgent(session) ? "Agent" : "Terminal";
  }
}

export function WorkspaceSessionList({
  sessions,
  busy,
  onResume,
  onStop,
  onCopyId,
  onRefresh,
}: WorkspaceSessionListProps) {
  const [target, setTarget] = useState<Session>();
  return (
    <>
      <div className="flex h-8 min-w-0 items-center justify-between gap-2">
        <Text as="h3" bare size="control" tone="muted" className="m-0 flex-none">
          Running sessions
        </Text>
        <IconButton
          label="Refresh running sessions"
          size="sm"
          className="-mr-1"
          disabled={busy}
          onClick={onRefresh}
        >
          <RefreshCw />
        </IconButton>
      </div>
      {sessions.map((session) => {
        const action =
          session.binding === "unbound" || session.binding === "pending"
            ? "Reconnect"
            : "Resume";
        const activity = sessionActivity(session);
        return (
          <RowItem
            key={session.id}
            hover="row"
            tone="chrome"
            className="group/nav-row -mx-(--ui-row-inset)"
          >
            <Tooltip
              content={[
                session.label,
                activity,
                session.folder || "Private terminal",
              ].join(", ")}
            >
              <Pressable
                type="button"
                className="flex min-w-0 flex-1 items-center gap-(--ui-row-gap) self-stretch text-left text-control after:absolute after:inset-0 after:rounded-md after:content-['']"
                disabled={busy}
                aria-label={action + " " + session.label + ", " + activity}
                onClick={() => onResume(session)}
              >
                <WorktreeCardAgentMarkStack
                  sessions={[session]}
                  showHints={false}
                />
                <NavRowLabel className="min-w-0 flex-1">
                  {session.label}
                </NavRowLabel>
                <Text
                  size="caption"
                  tone="muted"
                  className="hidden shrink-0 @[400px]/landing:block"
                >
                  {activity}
                </Text>
                <Text size="meta" tone="muted" className="shrink-0">
                  {action}
                </Text>
              </Pressable>
            </Tooltip>
            <span className="relative flex shrink-0 items-center gap-0.5">
              <RowActions label={"Actions for " + session.label}>
              {() => (
                <>
                  <MenuItem
                    icon={Play}
                    label={action}
                    disabled={busy}
                    onSelect={() => onResume(session)}
                  />
                  <MenuItem
                    icon={Copy}
                    label="Copy session ID"
                    onSelect={() => onCopyId(session)}
                  />
                  <MenuItem
                    icon={Square}
                    label={isAgent(session) ? "Stop agent" : "Stop terminal"}
                    danger
                    disabled={busy}
                    onSelect={() => setTarget(session)}
                  />
                </>
              )}
            </RowActions>
            <IconButton
              size="sm"
              label={"Stop " + session.label}
              disabled={busy}
              onClick={() => setTarget(session)}
            >
              <Square />
            </IconButton>
            </span>
          </RowItem>
        );
      })}
      {target && (
        <WorkspaceSessionStop
          target={target}
          sessions={sessions}
          busy={busy}
          onCancel={() => setTarget(undefined)}
          onStop={() => onStop(target)}
        />
      )}
    </>
  );
}

export function WorkspaceSessionStop({
  target,
  sessions,
  busy,
  onCancel,
  onStop,
}: {
  target: WorkspaceCardSession;
  sessions: readonly WorkspaceCardSession[];
  busy?: boolean;
  onCancel(): void;
  onStop(): Promise<void>;
}) {
  const changed = !sessions.some((session) => sameSession(session, target));
  return (
    <ConfirmDeleteDialog
      open
      title={"Stop “" + target.label + "”?"}
      what={
        "This ends the session in " +
        (target.folder || "its private folder") +
        " and its running commands. Unsaved work may be lost."
      }
      confirmLabel="Stop"
      confirmDisabled={busy || changed}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      onConfirm={onStop}
    >
      {changed && (
        <Text role="alert" tone="muted" wrap>
          This session changed. Cancel and review it before stopping.
        </Text>
      )}
    </ConfirmDeleteDialog>
  );
}
