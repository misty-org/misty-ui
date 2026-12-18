// Adapted from Orca sidebar/workspace-card/surface/worktree-card-surface,
// worktree-card-status-lane and activity/WorktreeCardAgentMarkStack.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { Tooltip } from "../../overlays/Tooltip";
import { Bot, FolderGit2, GitBranch, SquareTerminal } from "lucide-react";
import { IconButton } from "../../controls/IconButton";
import { Text } from "../../display/Text";
import { glyphSize } from "../../icons/glyph_size";
import { Mark, hasMark } from "../../icons/Mark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../../overlays/DropdownMenu";
import { MenuRadioGroup, MenuRadioItem } from "../../overlays/MenuItem";
import { NavRowLabel } from "../NavRow";
import {
  workspaceStatus,
  workspaceStatuses,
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
        const kind = "engine:" + agent;
        const busy = state === "working";
        const needs = state === "blocked";
        return (
          <Tooltip
            key={id}
            content={showHints ? (agent || "Terminal") + ", " + state : ""}
          >
            <span className="relative inline-flex size-3.5 shrink-0 items-center justify-center">
              {agent && hasMark(kind) ? (
                <Mark
                  of={kind}
                  label={agent}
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

export function WorkspaceCardBody({
  title,
  parent,
  foldedCount,
  sleeping,
  project,
  branch,
  status,
  showStatus = true,
  sessions,
  onOpenSession,
}: WorkspaceCardProps) {
  const label = workspaceStatus(status).label;
  const subtitle = branch || project || (showStatus ? label : undefined);
  const active = sessions?.filter((row) => row.state === "working").length;
  const needs = sessions?.filter((row) => row.state === "blocked").length;
  const activity = needs ? "Needs input" : active ? "Working" : undefined;
  return (
    <span
      data-worktree-card-v2=""
      className="flex min-w-0 flex-1 flex-col gap-0.5 text-left"
    >
      <span className="flex min-w-0 items-center gap-2">
        <NavRowLabel full className="min-w-0 flex-1 font-medium">
          {parent && <span className="text-cream-muted">{parent} / </span>}
          {title}
        </NavRowLabel>
        {(sleeping || foldedCount) && (
          <Text size="caption" tone="muted">
            {sleeping ? "Sleeping" : "+" + foldedCount}
          </Text>
        )}
        {!onOpenSession && <WorktreeCardAgentMarkStack sessions={sessions} />}
      </span>
      {(subtitle || activity) && (
        <span className="flex min-w-0 items-center gap-1 text-cream-muted">
          {branch ? (
            <GitBranch aria-hidden className="size-(--ui-icon-detail) shrink-0" />
          ) : project ? (
            <FolderGit2
              aria-hidden
              className="size-(--ui-icon-detail) shrink-0"
            />
          ) : null}
          {subtitle && (
            <Text size="caption" tone="muted" full className="min-w-0 flex-1">
              {subtitle}
            </Text>
          )}
          {activity ? (
            <Text size="caption" tone={needs ? "waiting" : "working"}>
              {activity}
            </Text>
          ) : branch && project && branch !== project ? (
            <Text
              size="caption"
              tone="muted"
              full
              className="hidden min-w-0 max-w-[42%] @[255px]/list:block"
            >
              {project}
            </Text>
          ) : null}
        </span>
      )}
    </span>
  );
}

export function WorkspaceStatusLane({
  title,
  status,
  onStatusChange,
}: WorkspaceCardProps) {
  const current = workspaceStatus(status);
  return (
    <div
      data-worktree-card-status-lane=""
      className="absolute left-0.5 top-1/2 -translate-y-1/2"
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton
            size="sm"
            label={"Status of " + title + ", " + current.label}
          >
            <current.icon aria-hidden />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <MenuRadioGroup
            value={status}
            onValueChange={(value) => {
              const next = workspaceStatuses.find(
                (choice) => choice.id === value,
              );
              if (next) onStatusChange(next.id);
            }}
          >
            {workspaceStatuses.map((item) => (
              <MenuRadioItem
                key={item.id}
                icon={item.icon}
                label={item.label}
                value={item.id}
              />
            ))}
          </MenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
