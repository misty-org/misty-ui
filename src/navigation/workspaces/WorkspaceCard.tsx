import { Tooltip } from "../../overlays/Tooltip";
import { Bot, SquareTerminal } from "lucide-react";
import { Text } from "../../display/Text";
import { glyphSize } from "../../icons/glyph_size";
import { AgentLogo } from "../../icons/AgentLogo";
import { hasMark } from "../../icons/Mark";
import {
  type WorkspaceStatus,
} from "./workspace_model";
import type { ResourceSession } from "../../patterns/resources/resource_pty_groups";

export type WorkspaceCardSession = Pick<
  ResourceSession,
  "agent" | "state" | "id"
> &
  Partial<Pick<ResourceSession, "label" | "binding" | "folder">>;

export interface WorkspaceCardProps {
  title: string;
  status: WorkspaceStatus;
  showStatus?: boolean;
  project?: string;
  branch?: string;
  parent?: string;
  foldedCount?: number;
  sleeping?: boolean;
  sessions?: readonly WorkspaceCardSession[];
  onOpenSession?(id: string): void;
  onCopySessionId?(id: string): void;
  onStopSession?(id: string): Promise<void>;
  onStatusChange(status: WorkspaceStatus): void;
}

export function WorktreeCardAgentMarkStack({
  sessions = [],
  showHints = true,
}: Pick<WorkspaceCardProps, "sessions"> & { showHints?: boolean }) {
  if (!sessions.length) return null;
  const marks = sessions.slice(0, 3);
  return (
    <span
      data-worktree-agent-mark-stack=""
      className="group/agent-stack inline-flex shrink-0 items-center gap-0.5"
    >
      {marks.map(({ id, agent, state }) => {
        const busy = state === "working";
        const needs = state === "blocked";
        return (
          <Tooltip
            key={id}
            content={showHints ? (agent || "Terminal") + ", " + state : ""}
          >
            <span className="relative inline-flex size-3.5 shrink-0 items-center justify-center">
              {agent && (hasMark("engine:" + agent) || id.startsWith("mode-terminal-agent-")) ? (
                <AgentLogo
                  agent={agent}
                  size={glyphSize.detail}
                  className="shrink-0 grayscale contrast-125 opacity-75 group-hover/agent-stack:opacity-100"
                />
              ) : id.startsWith("mode-terminal-agent-") ? (
                <Bot aria-hidden className="size-(--ui-icon-detail) shrink-0" />
              ) : (
                <SquareTerminal
                  aria-hidden
                  className="size-(--ui-icon-detail) shrink-0"
                />
              )}
              {(busy || needs) && (
                <span
                  data-agent-mark-badge={needs ? "needs" : "working"}
                  className={
                    "absolute -right-0.5 -top-0.5 size-1.5 rounded-full " +
                    (needs ? "bg-state-waiting" : "bg-state-working")
                  }
                />
              )}
            </span>
          </Tooltip>
        );
      })}
      {sessions.length > marks.length && (
        <Text size="caption" tone="muted">
          +{sessions.length - marks.length}
        </Text>
      )}
    </span>
  );
}
