// Adapted from Orca sidebar/workspace-card/activity/worktree-card-compact-agents,
// worktree-card-compact-agent-row and AgentRowMenuItems. MIT, Copyright (c) 2026 Lovecast Inc.
import { Tooltip } from "../../overlays/Tooltip";
import {
  ChevronDown,
  ChevronRight,
  Copy,
  SquareArrowOutUpRight,
  Square,
} from "lucide-react";
import { useState } from "react";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import { MenuItem } from "../../overlays/MenuItem";
import { RowActions } from "../../overlays/RowActions";
import { isAgent, WorkspaceSessionStop } from "./WorkspaceSessionList";
import {
  WorktreeCardAgentMarkStack,
  type WorkspaceCardProps,
  type WorkspaceCardSession,
} from "./WorkspaceCard";

function activity(session: WorkspaceCardSession) {
  switch (session.state) {
    case "blocked":
      return "Needs input";
    case "working":
      return "Working";
    case "idle":
      return "Idle";
    default:
      return session.binding === "bound" ? "Resume" : "Reconnect";
  }
}

function CompactAgentRow({
  session,
  onOpen,
  onCopy,
  onStop,
}: {
  session: WorkspaceCardSession;
  onOpen(id: string): void;
  onCopy?(id: string): void;
  onStop?(id: string): Promise<void>;
}) {
  const [target, setTarget] = useState<WorkspaceCardSession>();
  const label = session.label || session.agent || "Terminal";
  const status = activity(session);
  const open = () => onOpen(session.id);
  const action = session.binding === "bound" ? "Resume" : "Reconnect";
  return (
    <div
      className="group/row relative flex min-w-0 items-center"
      data-worktree-session-row=""
    >
      <Tooltip
        side="right"
        content={[label, session.agent, status].filter(Boolean).join(", ")}
      >
        <Pressable
          data-nav-row=""
          wash="row"
          aria-label={[action + " " + label, status === action ? null : status]
            .filter(Boolean)
            .join(", ")}
          onClick={open}
          className={
            "flex h-7 min-w-0 flex-1 items-center gap-(--ui-row-gap) rounded-(--ui-control-radius) px-(--ui-control-inset) text-left" +
            (onCopy ? " pr-7" : "")
          }
        >
          <WorktreeCardAgentMarkStack sessions={[session]} showHints={false} />
          <Text size="caption" className="min-w-0 flex-1">
            {label}
          </Text>
          <Text
            size="caption"
            tone={
              session.state === "blocked"
                ? "waiting"
                : session.state === "working"
                  ? "working"
                  : "muted"
            }
            className="hidden shrink-0 @[225px]/list:block"
          >
            {status}
          </Text>
        </Pressable>
      </Tooltip>
      {onCopy && (
        <RowActions
          className="absolute right-0.5 top-1/2 -translate-y-1/2"
          label={"Session actions for " + label}
        >
          {() => (
            <>
              <MenuItem
                icon={SquareArrowOutUpRight}
                label={action}
                onSelect={open}
              />
              <MenuItem
                icon={Copy}
                label="Copy session ID"
                onSelect={() => onCopy(session.id)}
              />
              {onStop && (
                <MenuItem
                  icon={Square}
                  label={isAgent(session) ? "Stop agent" : "Stop terminal"}
                  danger
                  onSelect={() => setTarget(session)}
                />
              )}
            </>
          )}
        </RowActions>
      )}
      {target && onStop && (
        <WorkspaceSessionStop
          target={target}
          sessions={[session]}
          onCancel={() => setTarget(undefined)}
          onStop={() => onStop(target.id)}
        />
      )}
    </div>
  );
}

export function WorkspaceCardSessions({
  title,
  sessions = [],
  onOpenSession,
  onCopySessionId,
  onStopSession,
}: WorkspaceCardProps) {
  const [expanded, setExpanded] = useState(false);
  if (!sessions.length || !onOpenSession) return null;
  const many = sessions.length > 1;
  const summary = sessions.length + " sessions";
  return (
    <div
      data-workbench-row=""
      data-reorder-ignore=""
      className="mb-1 ml-6 min-w-0"
    >
      {many && (
        <div className="flex min-w-0">
          <Pressable
            wash="row"
            data-nav-row=""
            data-worktree-agent-summary=""
            aria-expanded={expanded}
            aria-label={
              (expanded ? "Collapse " : "Expand ") + summary + " in " + title
            }
            onClick={() => setExpanded((value) => !value)}
            className="flex h-7 min-w-0 flex-1 items-center gap-(--ui-row-gap) rounded-(--ui-control-radius) px-(--ui-control-inset) text-left"
          >
            <span className="grid size-3.5 shrink-0 place-items-center">
              {expanded ? (
                <ChevronDown aria-hidden className="size-(--ui-icon-detail)" />
              ) : (
                <ChevronRight aria-hidden className="size-(--ui-icon-detail)" />
              )}
            </span>
            <Text full size="caption" tone="muted" className="min-w-0 flex-1">
              {summary}
            </Text>
            {!expanded && <WorktreeCardAgentMarkStack sessions={sessions} />}
          </Pressable>
        </div>
      )}
      {(!many || expanded) &&
        sessions.map((session) => (
          <CompactAgentRow
            key={session.id}
            session={session}
            onOpen={onOpenSession}
            onCopy={onCopySessionId}
            onStop={onStopSession}
          />
        ))}
    </div>
  );
}
