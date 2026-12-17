// Orca workspace-cleanup-rule-preview-well and workspace-cleanup-workspace-line.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "../../controls/Button";
import { Checkbox } from "../../controls/Checkbox";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { ChoiceGroup } from "../../controls/ChoiceGroup";
import { Text } from "../../display/Text";
import { PaneLoading } from "../../feedback/PaneLoading";
import { Progress } from "../../feedback/Progress";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../overlays/Dialog";
import {
  count,
  describeMaintenance,
  type MaintenanceAction,
  type MaintenanceEntry,
  type MaintenanceRunRow,
  type MaintenanceSelectionItem,
  type StaleWorktreeItem,
} from "./workspace_maintenance";

export {
  defaultMaintenanceAction,
  describeMaintenance,
  type MaintenanceAction,
  type MaintenanceEntry,
  type MaintenanceGit,
  type MaintenanceRunRow,
  type MaintenanceSelectionItem,
  type StaleWorktreeItem,
} from "./workspace_maintenance";

type Filter = "all" | "warnings" | "inactive";
type Described = ReturnType<typeof describeMaintenance>;

interface Props {
  rows: readonly MaintenanceEntry[];
  staleWorktrees?: readonly StaleWorktreeItem[];
  now: number;
  busy: boolean;
  run?: readonly MaintenanceRunRow[];
  running?: boolean;
  onRefresh(): void;
  onOpen(id: string): void;
  onRun?(items: readonly MaintenanceSelectionItem[]): void;
  onCancel?(): void;
  onClearRun?(): void;
  onInspector?(): void;
  onStorage?(): void;
  onBoard(): void;
  onClose(): void;
}

const ACTION_LABEL: Record<MaintenanceAction, string> = {
  "remove-worktree": "Remove linked worktree",
  archive: "Archive workspace",
  "prune-stale": "Prune stale worktree registration",
};

const RUN_RANK: Record<MaintenanceRunRow["status"], number> = {
  failed: 0,
  kept: 1,
  cancelled: 2,
  running: 3,
  pending: 4,
  done: 5,
};

const STATUS_LABEL: Record<MaintenanceRunRow["status"], string> = {
  pending: "Queued",
  running: "Running",
  done: "Cleaned up",
  kept: "Kept",
  failed: "Failed",
  cancelled: "Cancelled",
};

function groupRows(rows: readonly Described[]) {
  const names = new Set(rows.map((r) => r.project ?? "Unassigned"));
  if (names.size <= 1) return [{ label: null as string | null, items: rows }];
  const map = new Map<string, Described[]>();
  for (const row of rows) {
    const label = row.project ?? "Unassigned";
    const list = map.get(label) ?? [];
    list.push(row);
    map.set(label, list);
  }
  return [...map.entries()].map(([label, items]) => ({
    label: label as string | null,
    items,
  }));
}

export function WorkspaceMaintenance(props: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [step, setStep] = useState<"review" | "confirm">("review");
  const [selectedWorkspaces, setSelectedWorkspaces] = useState<
    Record<string, boolean>
  >({});
  const [selectedStale, setSelectedStale] = useState<Record<string, boolean>>(
    {},
  );

  const all = props.rows.map((r) => describeMaintenance(r, props.now));
  const warnings = all.filter((row) => row.warnings);
  const inactive = all
    .filter((row) => row.inactive)
    .sort((a, b) => a.last - b.last);
  const search = query.trim().toLocaleLowerCase();
  const rows = (
    filter === "all" ? all : filter === "warnings" ? warnings : inactive
  ).filter((row) =>
    [row.entry.name, row.details, row.warnings].some((value) =>
      value.toLocaleLowerCase().includes(search),
    ),
  );
  const stale = (props.staleWorktrees ?? []).filter((item) =>
    [item.name, item.project ?? ""].some((value) =>
      value.toLocaleLowerCase().includes(search),
    ),
  );
  const worktrees = props.rows.filter(
    (r) => typeof r.git === "object" && r.git.worktree,
  ).length;
  const changed = props.rows.filter(
    (r) => typeof r.git === "object" && r.git.changed > 0,
  ).length;
  const unknown = props.rows.filter(
    (r) =>
      r.git === "unknown" || r.sessions === "unknown" || r.ports === "unknown",
  ).length;
  const attached = props.rows.filter(
    (r) =>
      typeof r.sessions === "object" &&
      r.sessions.shells + r.sessions.agents + r.sessions.clients > 0,
  ).length;

  const eligible = all.filter((r) => r.defaultAction !== null);
  const selectedItems: MaintenanceSelectionItem[] = [];
  for (const row of eligible) {
    if (selectedWorkspaces[row.entry.id] && row.defaultAction) {
      selectedItems.push({
        kind: "workspace",
        id: row.entry.id,
        action: row.defaultAction,
      });
    }
  }
  for (const item of props.staleWorktrees ?? []) {
    if (selectedStale[item.id]) {
      selectedItems.push({
        kind: "stale",
        id: item.id,
        action: "prune-stale",
      });
    }
  }

  const runRows = props.run && props.run.length > 0 ? props.run : undefined;
  const isRunning = Boolean(props.running);
  const settledCount = runRows
    ? runRows.filter((r) => r.status !== "pending" && r.status !== "running")
        .length
    : 0;
  const progressValue = runRows
    ? Math.round((settledCount / runRows.length) * 100)
    : 0;
  const orderedRun = runRows
    ? isRunning
      ? runRows
      : [...runRows].sort((a, b) => RUN_RANK[a.status] - RUN_RANK[b.status])
    : [];

  const groups = groupRows(rows);
  const canCleanup = Boolean(props.onRun);
  const entryById = new Map(all.map((r) => [r.entry.id, r]));
  const staleById = new Map(
    (props.staleWorktrees ?? []).map((item) => [item.id, item]),
  );

  const toggleWorkspace = (id: string, checked: boolean) =>
    setSelectedWorkspaces((prev) => ({ ...prev, [id]: checked }));
  const toggleStale = (id: string, checked: boolean) =>
    setSelectedStale((prev) => ({ ...prev, [id]: checked }));

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !isRunning) props.onClose();
      }}
    >
      <DialogContent
        size="lg"
        layout="scroll"
        onEscapeKeyDown={(event) => {
          if (isRunning) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (isRunning) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {runRows
              ? isRunning
                ? "Cleaning up workspaces"
                : "Workspace cleanup summary"
              : step === "confirm"
                ? "Confirm workspace cleanup"
                : "Review workspace cleanup"}
          </DialogTitle>
          <DialogDescription>
            {runRows
              ? isRunning
                ? "Rechecking each selected item before applying local cleanup."
                : "Review what was cleaned up and what was kept."
              : step === "confirm"
                ? "Each item is rechecked immediately before cleanup. Workspaces with changes, active sessions, or open ports will be kept."
                : canCleanup
                  ? "Select eligible local workspaces or stale worktree registrations to clean up. Protected items stay unchecked."
                  : "Read-only preview for this window. No workspaces, files or sessions will be changed."}
          </DialogDescription>
        </DialogHeader>

        {runRows ? (
          <>
            <DialogBody className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Text as="div" size="meta" tone="muted">
                  {settledCount} of {runRows.length} complete
                </Text>
                <Progress
                  value={progressValue}
                  aria-label="Workspace cleanup progress"
                />
              </div>
              <div className="divide-y divide-charcoal-border">
                {orderedRun.map((item) => (
                  <div
                    key={item.kind + ":" + item.id}
                    className="flex min-w-0 items-start justify-between gap-2 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <Text as="div" className="font-medium" full>
                        {item.name}
                      </Text>
                      <Text as="div" size="meta" tone="muted" wrap>
                        {ACTION_LABEL[item.action]}
                      </Text>
                      {item.reason && (
                        <Text
                          as="div"
                          size="meta"
                          tone={item.status === "failed" ? "danger" : "waiting"}
                          wrap
                        >
                          {item.reason}
                        </Text>
                      )}
                    </div>
                    <Text
                      size="meta"
                      tone={
                        item.status === "failed"
                          ? "danger"
                          : item.status === "kept" ||
                              item.status === "cancelled"
                            ? "waiting"
                            : "muted"
                      }
                    >
                      {STATUS_LABEL[item.status]}
                    </Text>
                  </div>
                ))}
              </div>
            </DialogBody>
            <DialogFooter>
              {isRunning ? (
                <Button variant="secondary" onClick={props.onCancel}>
                  Cancel
                </Button>
              ) : (
                <>
                  {props.onClearRun && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSelectedWorkspaces({});
                        setSelectedStale({});
                        setStep("review");
                        props.onClearRun?.();
                      }}
                    >
                      Back to review
                    </Button>
                  )}
                  <Button variant="primary" onClick={props.onClose}>
                    Done
                  </Button>
                </>
              )}
            </DialogFooter>
          </>
        ) : step === "confirm" ? (
          <>
            <DialogBody className="flex flex-col gap-3">
              <Text as="div" size="meta" tone="muted" wrap>
                {count(selectedItems.length, "item")} queued for local cleanup.
              </Text>
              <div className="divide-y divide-charcoal-border">
                {selectedItems.map((item) => {
                  const name =
                    item.kind === "workspace"
                      ? (entryById.get(item.id)?.entry.name ?? item.id)
                      : (staleById.get(item.id)?.name ?? item.id);
                  return (
                    <div
                      key={item.kind + ":" + item.id}
                      className="flex min-w-0 items-center justify-between gap-2 py-2"
                    >
                      <Text as="div" className="font-medium" full>
                        {name}
                      </Text>
                      <Text size="meta" tone="muted">
                        {ACTION_LABEL[item.action]}
                      </Text>
                    </div>
                  );
                })}
              </div>
            </DialogBody>
            <DialogFooter>
              <Button
                variant="secondary"
                autoFocus
                onClick={() => setStep("review")}
              >
                Back
              </Button>
              <Button
                variant="danger"
                disabled={selectedItems.length === 0 || props.busy}
                onClick={() => {
                  setStep("review");
                  props.onRun?.(selectedItems);
                }}
              >
                Confirm cleanup
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogBody className="flex flex-col gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Text as="div" className="min-w-0 flex-1" size="meta" wrap>
                  {count(all.length, "workspace")} · {worktrees} with linked
                  worktrees · {changed} with Git changes · {attached} with
                  sessions
                  {unknown > 0 && " · " + unknown + " with incomplete checks"}
                </Text>
                <IconButton
                  label="Refresh workspace review"
                  disabled={props.busy}
                  onClick={props.onRefresh}
                >
                  <RefreshCw />
                </IconButton>
              </div>
              {all.length > 0 && (
                <>
                  <ChoiceGroup<Filter>
                    track="tabs"
                    fill
                    label="Workspace review filter"
                    value={filter}
                    onChange={setFilter}
                    options={[
                      { value: "all", label: "All (" + all.length + ")" },
                      {
                        value: "warnings",
                        label: "Warnings (" + warnings.length + ")",
                      },
                      {
                        value: "inactive",
                        label: "Idle 30d (" + inactive.length + ")",
                      },
                    ]}
                  />
                  <SearchField
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Filter workspace review"
                    placeholder="Search workspaces, projects and warnings"
                  />
                </>
              )}
              {props.busy && (
                <PaneLoading row label="Inspecting local workspaces" />
              )}
              {!rows.length && !stale.length && !props.busy && (
                <Text tone="muted" wrap>
                  {!all.length
                    ? "No workspaces in this window."
                    : "No workspaces match this filter."}
                </Text>
              )}
              {groups.map((group) => (
                <div
                  key={group.label ?? "__single"}
                  className="flex flex-col gap-1"
                >
                  {group.label && (
                    <Text as="div" size="meta" tone="muted" className="font-medium">
                      {group.label}
                    </Text>
                  )}
                  <div className="divide-y divide-charcoal-border">
                    {group.items.map(
                      ({ entry, details, warnings, defaultAction }) => (
                        <div
                          key={entry.id}
                          className="flex min-w-0 items-center gap-2 py-2"
                        >
                          {canCleanup && (
                            <Checkbox
                              aria-label={"Select workspace " + entry.name}
                              disabled={defaultAction === null || props.busy}
                              checked={
                                defaultAction !== null &&
                                Boolean(selectedWorkspaces[entry.id])
                              }
                              onCheckedChange={(checked) =>
                                toggleWorkspace(entry.id, checked === true)
                              }
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <Text as="div" className="font-medium" full>
                              {entry.name}
                            </Text>
                            <Text as="div" size="meta" tone="muted" wrap>
                              {details}
                              {canCleanup && defaultAction
                                ? " · " + ACTION_LABEL[defaultAction]
                                : ""}
                            </Text>
                            {warnings && (
                              <Text as="div" size="meta" tone="waiting" wrap>
                                {warnings}
                              </Text>
                            )}
                          </div>
                          {!entry.archived && (
                            <Button
                              size="sm"
                              variant="secondary"
                              aria-label={"Open workspace " + entry.name}
                              onClick={() => props.onOpen(entry.id)}
                            >
                              Open
                            </Button>
                          )}
                        </div>
                      ),
                    )}
                  </div>
                </div>
              ))}
              {stale.length > 0 && (
                <div className="flex flex-col gap-1">
                  <Text as="div" size="meta" tone="muted" className="font-medium">
                    Stale worktree registrations
                  </Text>
                  <div className="divide-y divide-charcoal-border">
                    {stale.map((item) => (
                      <div
                        key={item.id}
                        className="flex min-w-0 items-center gap-2 py-2"
                      >
                        {canCleanup && (
                          <Checkbox
                            aria-label={"Select stale worktree " + item.name}
                            disabled={props.busy}
                            checked={Boolean(selectedStale[item.id])}
                            onCheckedChange={(checked) =>
                              toggleStale(item.id, checked === true)
                            }
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <Text as="div" className="font-medium" full>
                            {item.name}
                          </Text>
                          <Text as="div" size="meta" tone="muted" wrap>
                            {item.project ? item.project + " · " : ""}
                            Missing folder · Prune registration
                          </Text>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <Text tone="muted" size="meta" wrap>
                Git counts use local tracking data and exclude ignored files and
                submodule contents. Shared folders can appear in more than one
                workspace.
              </Text>
            </DialogBody>
            <DialogFooter>
              {props.onStorage && (
                <Button variant="secondary" onClick={props.onStorage}>
                  Disk usage
                </Button>
              )}
              {props.onInspector && (
                <Button variant="secondary" onClick={props.onInspector}>
                  Inspect terminals
                </Button>
              )}
              <Button variant="secondary" onClick={props.onBoard}>
                Workspace board
              </Button>
              {canCleanup && selectedItems.length > 0 && (
                <Button
                  variant="danger"
                  disabled={props.busy}
                  onClick={() => setStep("confirm")}
                >
                  Review cleanup ({selectedItems.length})
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
