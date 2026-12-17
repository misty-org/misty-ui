// Adapted from Orca new-workspace/composer/NewWorkspaceComposerCard,
// NewWorkspaceComposerAgentSection, NewWorkspaceComposerProjectSection,
// NewWorkspaceComposerAdvancedSection and the suggested-name flow.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useState, type ReactNode } from "react";
import {
  ChevronDown,
  FolderSearch,
  PanelsTopLeft,
  Shuffle,
  SquareTerminal,
} from "lucide-react";
import { WorkspaceAgentMark } from "./WorkspaceAgentMark";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { Button } from "../../controls/Button";
import { Field } from "../../controls/Field";
import { IconButton } from "../../controls/IconButton";
import { Input } from "../../controls/Input";
import { OptionSelect } from "../../controls/OptionSelect";
import {
  SearchablePicker,
  type SearchablePickerOption,
} from "../../overlays/SearchablePicker";
import { Text } from "../../display/Text";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogFooter,
} from "../../overlays/Dialog";
import {
  normalizeSuggestedName,
  selectSuggestedCreatureName,
} from "./workspace_suggestions";
import {
  workspaceStatus,
  workspaceStatuses,
  type WorkspaceDraft,
  type WorkspaceEntry,
  type WorkspaceProject,
} from "./workspace_model";

export interface WorkspaceComposerProps {
  entries: readonly WorkspaceEntry[];
  projects: readonly WorkspaceProject[];
  editing?: WorkspaceEntry;
  suggestedName?: string;
  initialProjectId?: string;
  initialStatus?: WorkspaceDraft["status"];
  onProjectChange?(id: string): void;
  location?: ReactNode;
  /** Shown only while creating. An agent is never launched by default. */
  start?: {
    value: string;
    linked: boolean;
    agents: readonly {
      id: string;
      name: string;
      installed: boolean;
      unavailable?: string;
    }[];
    error?: string;
    loading: boolean;
    onOpen(): void;
    onChange(value: string): void;
  };
  sourceName?: string;
  busy?: boolean;
  canSave?: boolean;
  saveLabel?: string;
  onSave(draft: WorkspaceDraft): void;
  onClose(): void;
}

/** Name a local workspace. The optional project is a reference, with no folder permissions. */
export function WorkspaceComposer({
  entries,
  projects,
  editing,
  suggestedName,
  initialStatus,
  initialProjectId,
  onProjectChange,
  location,
  start,
  sourceName,
  busy = false,
  canSave = true,
  saveLabel,
  onSave,
  onClose,
}: WorkspaceComposerProps) {
  const names = entries
    .filter((item) => item.id !== editing?.id)
    .map((item) => item.name);
  const [projectId, setProjectId] = useState(
    editing?.projectId ?? initialProjectId ?? "",
  );
  // Orca shouldApplyWorkspaceSourceAutoName keeps manual edits when the source changes.
  const [suggestion] = useState(() => selectSuggestedCreatureName(names));
  const [typed, setName] = useState<string>();
  const fromFolder = sourceName?.trim().slice(0, 80);
  const available =
    fromFolder &&
    !names.some(
      (item) =>
        normalizeSuggestedName(item) === normalizeSuggestedName(fromFolder),
    );
  const name =
    typed ??
    editing?.name ??
    (suggestedName?.trim() || (available ? fromFolder : suggestion));
  const [advancedOpen, setAdvancedOpen] = useState(
    !!editing || (!!initialStatus && initialStatus !== "todo"),
  );
  const [status, setStatus] = useState(
    editing?.status ?? initialStatus ?? "todo",
  );
  const duplicate = names.some(
    (existing) =>
      normalizeSuggestedName(existing) === normalizeSuggestedName(name),
  );
  const outdated =
    projectId && !projects.some((project) => project.id === projectId);
  const invalid =
    busy ||
    !canSave ||
    !name.trim() ||
    name.length > 80 ||
    duplicate ||
    !!(outdated && projectId !== editing?.projectId);
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit workspace" : "New workspace"}
          </DialogTitle>
        </DialogHeader>
        <form
          data-workspace-composer-root="true"
          data-workspace-composer-kind={editing ? "edit" : "new"}
          className="flex min-h-0 min-w-0 flex-1 flex-col gap-1 rounded-md"
          onSubmit={(event) => {
            event.preventDefault();
            if (!invalid)
              onSave({
                name: name.trim(),
                status,
                projectId: projectId || undefined,
              });
          }}
        >
          <div className="min-h-0 min-w-0 space-y-4 overflow-y-auto pt-3">
            {(projects.length > 0 || projectId) && (
              <Field label="Project">
                <OptionSelect
                  value={projectId}
                  disabled={busy}
                  onValueChange={(id) => {
                    setProjectId(id);
                    onProjectChange?.(id);
                  }}
                  options={[
                    { value: "", label: "No project" },
                    ...(outdated
                      ? [
                          {
                            value: projectId,
                            label: "Unavailable project",
                            disabled: true,
                          },
                        ]
                      : []),
                    ...projects.map((project) => ({
                      value: project.id,
                      label: project.name,
                    })),
                  ]}
                />
              </Field>
            )}
            <div className="flex min-w-0 items-end gap-1">
              <Field
                label="Workspace name"
                className="min-w-0 flex-1"
                error={
                  duplicate
                    ? "This name is already in use. Check archived workspaces, too."
                    : undefined
                }
              >
                <Input
                  disabled={busy}
                  autoFocus
                  maxLength={80}
                  value={name}
                  onFocus={(event) => event.target.select()}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
              {!editing && (
                <IconButton
                  disabled={busy}
                  label="Suggest another name"
                  onClick={() =>
                    setName(selectSuggestedCreatureName([...names, name]))
                  }
                >
                  <Shuffle />
                </IconButton>
              )}
            </div>
            {location}
            {start && (
              <>
                <div
                  className="min-w-0 space-y-1"
                  data-contextual-tour-target="workspace-creation-agent"
                >
                  <Field label="After creation" error={start.error}>
                    {start.linked ? (
                      <SearchablePicker
                        variant="field"
                        label="After creation"
                        searchLabel="Search actions and agents"
                        emptyLabel="No matching actions or agents"
                        disabled={busy}
                        value={start.value}
                        options={destinations(start)}
                        onOpen={start.onOpen}
                        onPick={start.onChange}
                      />
                    ) : (
                      <OptionSelect
                        value={start.value}
                        disabled={busy}
                        onValueChange={start.onChange}
                        options={destinations(start)}
                      />
                    )}
                  </Field>
                  {start.agents.some((agent) => agent.id === start.value) && (
                    <Text size="meta" tone="muted" wrap>
                      The selected CLI runs on this computer and can edit the
                      workspace files.
                    </Text>
                  )}
                </div>
                <div className="mb-2 flex items-center gap-2">
                  <Button
                    type="button"
                    variant="quiet"
                    disabled={busy}
                    aria-expanded={advancedOpen}
                    onClick={() => setAdvancedOpen(!advancedOpen)}
                    className="-ml-2"
                  >
                    Advanced
                    <ChevronDown
                      aria-hidden
                      className={
                        advancedOpen
                          ? "size-(--ui-icon-detail) rotate-180"
                          : "size-(--ui-icon-detail)"
                      }
                    />
                  </Button>
                </div>
              </>
            )}
            {(!start || advancedOpen) && (
              <Field label="Status">
                <OptionSelect
                  value={status}
                  disabled={busy}
                  onValueChange={(id) => setStatus(workspaceStatus(id).id)}
                  options={workspaceStatuses.map(({ id, label, icon }) => ({
                    value: id,
                    label,
                    icon,
                  }))}
                />
              </Field>
            )}
            {!location && (
              <Text size="meta" tone="muted" wrap>
                This workspace stays on this computer. You can open a folder or
                start a terminal later.
              </Text>
            )}
          </div>
          <DialogFooter className="shrink-0 pt-2.5">
            <Button
              type="button"
              disabled={busy}
              variant="quiet"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={invalid} shrink>
              <OverflowFadeText full>
                {saveLabel ?? (editing ? "Save changes" : "Create workspace")}
              </OverflowFadeText>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Preserve the local actions while loading the installed CLI rows. All choices
// require the separate Create action before anything starts.
function destinations(
  start: NonNullable<WorkspaceComposerProps["start"]>,
): SearchablePickerOption[] {
  return [
    {
      value: "workspace",
      label: "Open workspace",
      icon: PanelsTopLeft,
    },
    {
      value: "terminal",
      label: start.linked ? "Open workspace terminal" : "Open private terminal",
      icon: SquareTerminal,
    },
    {
      value: "files",
      label: "Browse files",
      icon: FolderSearch,
      disabled: !start.linked,
      reason: "Link a folder first.",
    },
    ...(start.loading
      ? [
          {
            value: "checking",
            label: "Finding installed agents…",
            disabled: true,
          },
        ]
      : []),
    ...start.agents.map((agent) => ({
      value: agent.id,
      keywords: [agent.id],
      label: agent.name + " · Terminal",
      icon: <WorkspaceAgentMark id={agent.id} name={agent.name} />,
      disabled: !start.linked || !agent.installed || !!agent.unavailable,
      reason: !start.linked
        ? "Link a folder first."
        : !agent.installed
          ? "Install this CLI on this computer."
          : agent.unavailable,
    })),
  ];
}
