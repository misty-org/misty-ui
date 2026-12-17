// Adapted from Orca's worktree-jump-palette-surface and empty-query routing.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useState } from "react";
import { WorktreeCardAgentMarkStack } from "./WorkspaceCard";
import {
  type WorkspaceActivityProps,
  sessionLabel,
  sessionStatus,
} from "./workspace_activity";
import { ArchiveRestore, Plus } from "lucide-react";
import {
  indexText,
  matchIndexed,
  parseBotSearchQuery,
} from "../workbench/sidebar_search";
import { normalizeSuggestedName } from "./workspace_suggestions";
import {
  Command,
  CommandInput,
  CommandList,
  CommandGroup,
  CommandItem,
} from "../../overlays/Command";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import {
  orderWorkspaceChoices,
  workspaceStatus,
  type WorkspaceEntry,
  type WorkspaceProject,
} from "./workspace_model";

export interface WorkspaceJumpPaletteProps extends WorkspaceActivityProps {
  entries: readonly WorkspaceEntry[];
  projects: readonly WorkspaceProject[];
  current?: string;
  onOpen(id: string): void;
  onRestore(id: string): void;
  onCreate(initialName: string): void;
  onClose(): void;
}

// Score explicit matches above creating a new workspace. Opaque ids should
// never match arbitrary fragments such as "a" or "local".
function matchWorkspace(
  value: string,
  search: string,
  keywords: string[] = [],
) {
  const parsed = parseBotSearchQuery(search);
  if (!parsed) return 1;
  if (value === "create-workspace") return 0.1;
  const name = indexText(keywords[0] ?? "");
  if (name.folded === parsed.phrase) return 1;
  if (matchIndexed(name, parsed)) return 0.8;
  return matchIndexed(indexText(keywords.join(" ")), parsed) ? 0.6 : 0;
}

/** Switch by last visit, find workspaces by project or status, or restore an archive. */
export function WorkspaceJumpPalette({
  entries,
  activity,
  onOpenSession,
  projects,
  current,
  onOpen,
  onRestore,
  onCreate,
  onClose,
}: WorkspaceJumpPaletteProps) {
  const [query, setQuery] = useState("");
  const names = new Map(projects.map((project) => [project.id, project.name]));
  const visible = orderWorkspaceChoices(
    entries,
    query.trim() ? undefined : current,
  );
  const running = entries.flatMap((entry) =>
    entry.archived
      ? []
      : (activity?.get(entry.id)?.sessions ?? []).map((session) => ({
          entry,
          session,
        })),
  );
  const archived = entries.filter((entry) => entry.archived);
  function row(entry: WorkspaceEntry) {
    const status = workspaceStatus(entry.status);
    const project = entry.projectId && names.get(entry.projectId);
    const branch = entry.archived ? undefined : activity?.get(entry.id)?.branch;
    return (
      <CommandItem
        key={entry.id}
        value={entry.id}
        icon={entry.archived ? ArchiveRestore : status.icon}
        label={entry.archived ? `Restore ${entry.name}` : entry.name}
        description={[project, branch, status.label]
          .filter(Boolean)
          .join(" · ")}
        keywords={[
          entry.name,
          project || "",
          branch || "",
          status.label,
          entry.archived ? "restore archived" : "",
        ]}
        onSelect={() =>
          entry.archived ? onRestore(entry.id) : onOpen(entry.id)
        }
      />
    );
  }
  const requestedName = query.trim().slice(0, 80);
  const duplicate = entries.some(
    (entry) =>
      normalizeSuggestedName(entry.name) ===
      normalizeSuggestedName(requestedName),
  );
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Switch workspace</DialogTitle>
        </DialogHeader>
        <Command label="Switch workspace" filter={matchWorkspace} loop>
          <CommandInput
            autoFocus
            placeholder="Search workspaces and projects"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            {visible.length > 0 && (
              <CommandGroup heading="Workspaces">
                {visible.map(row)}
              </CommandGroup>
            )}
            {running.length > 0 && onOpenSession && (
              <CommandGroup heading="Running sessions">
                {running.map(({ entry, session }) => {
                  const name = sessionLabel(session);
                  const status = sessionStatus(session);
                  return (
                    <CommandItem
                      key={entry.id + ":" + session.id}
                      value={"session:" + entry.id + ":" + session.id}
                      label={name}
                      icon={<WorktreeCardAgentMarkStack sessions={[session]} />}
                      description={entry.name + " · " + status}
                      keywords={[name, entry.name, session.agent || "", status]}
                      onSelect={() => onOpenSession(entry.id, session.id)}
                    />
                  );
                })}
              </CommandGroup>
            )}
            {!duplicate && (
              <CommandGroup heading="Actions">
                <CommandItem
                  icon={Plus}
                  value="create-workspace"
                  keywords={[query, "new workspace"]}
                  label={
                    requestedName
                      ? `New workspace “${requestedName}”`
                      : "New workspace"
                  }
                  onSelect={() => onCreate(requestedName)}
                />
              </CommandGroup>
            )}
            {archived.length > 0 && (
              <CommandGroup heading="Archived">
                {archived.map(row)}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
