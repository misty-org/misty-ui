// Adapted from Orca's ResourceUsageStatusSegment, resource-usage-status-trigger
// ResourcePtyGroupRow and resource-usage-chat-row. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useState, type ReactNode } from "react";
import {
  Activity,
  Bot,
  ChevronRight,
  RefreshCw,
  Sparkles,
  SquareTerminal,
  X,
} from "lucide-react";
import { Button } from "../../controls/Button";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { IconButton } from "../../controls/IconButton";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import { Meter } from "../../feedback/Progress";
import { useConfirmDelete } from "../../overlays/ConfirmDeleteDialog";
import {
  Popover,
  PopoverContent,
  PopoverText,
  PopoverTrigger,
} from "../../overlays/Popover";
import { Tooltip } from "../../overlays/Tooltip";
import {
  resourceSessionsByWorkspace,
  type ResourcePtyGroup,
  type ResourceSession,
} from "./resource_pty_groups";

export type { ResourceSession } from "./resource_pty_groups";

type ResourcePage = "resources" | "ptys" | "cleanup";

export interface ResourceManagerProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  host?: {
    cpuPercent: number;
    cpuCount: number;
    memoryShare: number;
    memoryLabel: string;
  };
  storage?: ReactNode;
  sessions?: readonly ResourceSession[];
  /** Locally executing agent threads. Only the thread itself may stop an agent. */
  chats?: readonly {
    id: string;
    title: string;
    agent?: string;
    onOpen(): void;
  }[];
  busy?: boolean;
  readingSessions?: boolean;
  onRefresh(): void;
  onDashboard?(): void;
  onReveal(session: ResourceSession): Promise<void>;
  onEnd(session: ResourceSession): Promise<void>;
}

const pages = [
  { value: "resources", label: "Resources", icon: Activity },
  { value: "ptys", label: "PTYs", icon: SquareTerminal },
  { value: "cleanup", label: "Cleanup", icon: Sparkles },
] as const;

const status = {
  idle: "Idle",
  blocked: "Waiting",
  working: "Working",
  unknown: "Running",
};

function ResourcePtyGroupRow({
  group,
  reveal,
  end,
}: {
  group: ResourcePtyGroup;
  reveal(session: ResourceSession): void;
  end(session: ResourceSession): void;
}) {
  const [expanded, setExpanded] = useState(true);
  const name =
    group.kind === "unbound" ? "Not in a tab" : (group.name ?? "Unassigned");
  return (
    <div className="min-w-0">
      <Pressable
        wash="control"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        className="flex h-8 w-full min-w-0 items-center gap-1 rounded-md px-1.5 text-left"
      >
        <ChevronRight
          aria-hidden
          className={expanded ? "rotate-90" : undefined}
        />
        <Text size="meta" weight="medium" className="min-w-0 flex-1" full>
          {name}
        </Text>
        <Text size="meta" tone="muted">
          {group.rows.length}
          <span className="sr-only">
            {group.rows.length === 1 ? " PTY" : " PTYs"}
          </span>
        </Text>
      </Pressable>
      {expanded &&
        group.rows.map(({ session }) => (
          <div
            key={session.id}
            className="flex min-w-0 items-center gap-1 pl-3"
          >
            <Pressable
              wash="control"
              aria-label={`Open ${session.label} in Terminal`}
              className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 text-left"
              onClick={() => reveal(session)}
            >
              <SquareTerminal aria-hidden />
              <Text
                size="control"
                className="min-w-0 flex-1"
                full={session.folder || session.workspace}
              >
                {session.label}
              </Text>
              <Text
                size="meta"
                tone={session.state === "blocked" ? "waiting" : "muted"}
                full
              >
                {[session.agent, status[session.state]]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </Pressable>
            <IconButton
              size="sm"
              label={`End ${session.label}`}
              onClick={() => end(session)}
            >
              <X />
            </IconButton>
          </div>
        ))}
    </div>
  );
}

function cleanupCandidate(session: ResourceSession) {
  return (
    !session.agent &&
    (session.state === "idle" ||
      (session.state === "unknown" && session.binding === "unbound"))
  );
}

/** Resource usage, live terminal panes, and a review queue for manual cleanup. */
export function ResourceManager({
  open,
  onOpenChange,
  host,
  storage,
  sessions,
  chats,
  busy,
  readingSessions,
  onRefresh,
  onDashboard,
  onReveal,
  onEnd,
}: ResourceManagerProps) {
  const [page, setPage] = useState<ResourcePage>("resources");
  const [failure, setFailure] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const { confirm, dialog } = useConfirmDelete();
  const cpu = host ? Math.round(host.cpuPercent) : 0;
  const label = host
    ? `${cpu}% CPU, ${Math.round(host.memoryShare * 100)}% RAM`
    : "Resources";
  const description =
    `This computer, ${label}` +
    (sessions
      ? `, ${sessions.length} running ${sessions.length === 1 ? "terminal" : "terminals"}`
      : "");
  const unbound = sessions?.filter((s) => s.binding === "unbound").length ?? 0;
  const cleanup = sessions?.filter(cleanupCandidate);
  const groups = resourceSessionsByWorkspace(
    (page === "cleanup" ? cleanup : sessions) ?? [],
  );
  async function reveal(session: ResourceSession) {
    setFailure(undefined);
    try {
      await onReveal(session);
      onOpenChange(false);
    } catch (error) {
      setFailure(
        error instanceof Error ? error.message : "Couldn’t open that terminal.",
      );
      onRefresh();
    }
  }
  async function end(session: ResourceSession) {
    setFailure(undefined);
    setConfirming(true);
    const ended = await confirm({
      title: `End “${session.label}”?`,
      what: `This stops the terminal in ${session.folder || "its private folder"} and its running commands. Unsaved work may be lost. This can’t be undone.`,
      confirmLabel: "End terminal",
      onConfirm: () => onEnd(session),
    });
    setConfirming(false);
    if (ended) onRefresh();
  }
  return (
    <>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setFailure(undefined);
          onOpenChange(next);
        }}
      >
        <Tooltip content={description}>
          <PopoverTrigger asChild>
            <Button
              icon={Activity}
              variant="quiet"
              data-resource-manager-trigger=""
              data-status-bar-context-menu-exempt=""
              aria-label={description}
            >
              {sessions?.length ?? label}
              {unbound > 0 && (
                <Text tone="waiting" bare>
                  ({unbound})
                </Text>
              )}
            </Button>
          </PopoverTrigger>
        </Tooltip>
        <PopoverContent
          side="top"
          align="end"
          sideOffset={8}
          data-status-bar-context-menu-exempt=""
          aria-label="Resource usage"
          style={{
            width: "min(26rem, calc(100vw - 2rem))",
            maxHeight:
              "min(40rem, var(--radix-popover-content-available-height))",
            display: "flex",
            flexDirection: "column",
          }}
          onInteractOutside={(event) => {
            if (confirming) event.preventDefault();
          }}
        >
          <div className="flex min-w-0 items-center gap-1">
            <div className="min-w-0 flex-1">
              <ChoiceGroup<ResourcePage>
                fill
                track="tabs"
                label="Resource manager"
                options={pages}
                value={page}
                onChange={(next) => {
                  setPage(next);
                  setFailure(undefined);
                }}
              />
            </div>
            <IconButton
              label="Refresh"
              disabled={page === "resources" ? busy : readingSessions}
              onClick={onRefresh}
            >
              <RefreshCw />
            </IconButton>
          </div>
          <div className="mt-2 grid min-h-0 min-w-0 gap-2 overflow-y-auto">
            {failure && (
              <Text tone="danger" role="alert" size="meta" wrap>
                {failure}
              </Text>
            )}
            {page === "resources" ? (
              <>
                {host ? (
                  <>
                    <Text size="control">
                      CPU {cpu}% across {host.cpuCount} logical cores
                    </Text>
                    <Meter label="CPU usage" share={host.cpuPercent / 100} />
                    <Text size="control">RAM {host.memoryLabel}</Text>
                    <Meter label="Memory usage" share={host.memoryShare} />
                  </>
                ) : busy ? (
                  <PaneLoading inline label="Reading resource usage" />
                ) : (
                  <PopoverText>Resource usage is unavailable.</PopoverText>
                )}
                {storage}
                {onDashboard && (
                  <Button
                    variant="quiet"
                    icon={Bot}
                    iconEnd={ChevronRight}
                    onClick={() => {
                      onOpenChange(false);
                      onDashboard();
                    }}
                  >
                    Agent dashboard
                  </Button>
                )}
                {sessions && (
                  <Button
                    variant="quiet"
                    icon={SquareTerminal}
                    iconEnd={ChevronRight}
                    onClick={() => setPage("ptys")}
                  >
                    {sessions.length} running{" "}
                    {sessions.length === 1 ? "terminal" : "terminals"}
                  </Button>
                )}
                {!!chats?.length && (
                  <section aria-label="Active agent threads">
                    <Text as="h3" size="meta" weight="medium" tone="muted">
                      Running on this computer
                    </Text>
                    {chats.map((chat) => (
                      <Pressable
                        key={chat.id}
                        wash="control"
                        aria-label={"Open agent thread " + chat.title}
                        className="flex h-8 w-full min-w-0 items-center gap-2 rounded-md px-1.5 text-left"
                        onClick={chat.onOpen}
                      >
                        <Bot aria-hidden className="size-3.5 shrink-0" />
                        <Text size="meta" full className="min-w-0 flex-1">
                          {chat.title}
                        </Text>
                        {chat.agent && chat.title !== chat.agent && (
                          <Text
                            size="meta"
                            tone="muted"
                            className="max-w-[38%]"
                          >
                            {chat.agent}
                          </Text>
                        )}
                        <ChevronRight
                          aria-hidden
                          className="size-3.5 shrink-0"
                        />
                      </Pressable>
                    ))}
                  </section>
                )}
              </>
            ) : !sessions ? (
              readingSessions ? (
                <PaneLoading inline label="Reading terminals" />
              ) : (
                <PopoverText>Terminal information is unavailable.</PopoverText>
              )
            ) : (
              <>
                <PopoverText>
                  {page === "cleanup"
                    ? "Review idle or unattached shells. Commands may still be running."
                    : "Local shell sessions in this workspace. Select one to open it in Terminal."}
                </PopoverText>
                {groups.length === 0 ? (
                  <PopoverText>
                    {page === "cleanup"
                      ? "No shells need review."
                      : "No terminals are running."}
                  </PopoverText>
                ) : (
                  groups.map((group) => (
                    <ResourcePtyGroupRow
                      key={group.key}
                      group={group}
                      reveal={reveal}
                      end={end}
                    />
                  ))
                )}
              </>
            )}
          </div>
        </PopoverContent>
      </Popover>
      {dialog}
    </>
  );
}
