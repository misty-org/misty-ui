// Adapted from Orca's WorkspaceKanbanDrawerHeader, WorkspaceKanbanStatusLane,
// WorkspaceKanbanCard and workspace-board-sheet-bounds. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { WorktreeCardAgentMarkStack } from "./WorkspaceCard";
import {
  type WorkspaceActivityProps,
  workspaceActivityLabel,
  sessionLabel,
} from "./workspace_activity";
import {
  Archive,
  Pencil,
  Pin,
  PinOff,
  Plus,
  SquareTerminal,
  X,
} from "lucide-react";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import { RowActions } from "../../overlays/RowActions";
import { MenuItem, MenuSeparator, MenuSubmenu } from "../../overlays/MenuItem";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "../../overlays/Sheet";
import { usePointerReorder } from "../../hooks/use_pointer_reorder";
import {
  workspaceStatuses,
  type WorkspaceEntry,
  type WorkspaceProject,
  type WorkspaceStatus,
} from "./workspace_model";
import {
  workspaceBoardLanes,
  resolveFullLaneDropIndex,
  WORKSPACE_BOARD_COLUMN_WIDTH_MIN,
  WORKSPACE_BOARD_COLUMN_WIDTH_MAX,
  WORKSPACE_BOARD_COLUMN_WIDTH_DEFAULT,
  type WorkspaceBoardMove,
} from "./workspace_board_model";
import { useWorkspacePanelBounds } from "./use_workspace_panel_bounds";
import { useWorkspaceKanbanColumnResize } from "./use_workspace_board_resize";

export interface WorkspaceBoardProps extends WorkspaceActivityProps {
  entries: readonly WorkspaceEntry[];
  projects: readonly WorkspaceProject[];
  current?: string;
  pinned: readonly string[];
  width?: number;
  onResize(width: number): void;
  onOpen(id: string): void;
  onCreate(status: WorkspaceStatus): void;
  onEdit(id: string): void;
  onPin(id: string): void;
  onArchive(id: string): void;
  onMove: WorkspaceBoardMove;
  onClose(): void;
}

type Lane = ReturnType<typeof workspaceBoardLanes>["lanes"][number];
type LaneProps = Pick<
  WorkspaceBoardProps,
  | "current"
  | "activity"
  | "onOpenSession"
  | "onCreate"
  | "onOpen"
  | "onArchive"
  | "onEdit"
  | "onPin"
  | "pinned"
> & {
  scope: string;
  lane: Lane;
  filtered: boolean;
  names: Map<string, string>;
  resize: ReturnType<typeof useWorkspaceKanbanColumnResize>;
  selection: ReadonlySet<string>;
  toggle(id: string): void;
  move(id: string, status: WorkspaceStatus, before: string | null): void;
};
function WorkspaceLane({
  scope,
  lane,
  filtered,
  names,
  resize,
  selection,
  toggle,
  move,
  current,
  pinned,
  activity,
  onOpenSession,
  onCreate,
  onOpen,
  onEdit,
  onArchive,
  onPin,
}: LaneProps) {
  const { status, all, rows } = lane;
  const ids = rows.map((item) => item.id);
  const reorder = usePointerReorder({
    scope,
    axis: "y",
    getDrag: (id, element) => ({
      id,
      label:
        selection.has(id) && selection.size > 1
          ? selection.size + " workspaces"
          : (element.dataset.workspaceName ?? id),
    }),
    onDrop: (drag, target, after) => {
      if (target === drag.id) return;
      const edge = target ? ids.indexOf(target) + Number(after) : ids.length;
      const index = resolveFullLaneDropIndex({
        fullLaneIds: all.map((item) => item.id),
        renderedIds: ids,
        filteredDropIndex: edge,
      });
      move(drag.id, status.id, all[index]?.id ?? null);
    },
    onKeyboardMove: (id, delta) => {
      const from = ids.indexOf(id),
        to = from + delta;
      if (from < 0 || to < 0 || to >= ids.length) return;
      const index = resolveFullLaneDropIndex({
        fullLaneIds: all.map((item) => item.id),
        renderedIds: ids,
        filteredDropIndex: to + Number(delta > 0),
      });
      move(id, status.id, all[index]?.id ?? null);
    },
  });
  const isFiltered = filtered && all.length > 0;
  const createLabel = "New workspace in " + status.label;
  return (
    <section
      data-workspace-status={status.id}
      aria-label={status.label}
      className="relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-md border border-t-2 border-charcoal-border bg-charcoal-bg"
    >
      <div
        role="separator"
        tabIndex={0}
        aria-label={"Resize workspace board columns from " + status.label}
        aria-orientation="vertical"
        aria-valuemin={WORKSPACE_BOARD_COLUMN_WIDTH_MIN}
        aria-valuemax={WORKSPACE_BOARD_COLUMN_WIDTH_MAX}
        aria-valuenow={resize.columnWidth}
        className="absolute right-0 top-0 h-9 w-2 cursor-col-resize hover:bg-charcoal-hover focus-visible:bg-charcoal-hover"
        onPointerDown={resize.onColumnResizeStart}
        onKeyDown={resize.onColumnResizeKeyDown}
      />
      <div className="flex h-9 shrink-0 items-center gap-1.5 border-b border-charcoal-border pl-3 pr-2">
        <status.icon
          aria-hidden
          className="size-3.5 shrink-0 text-cream-muted"
        />
        <Text as="h3" size="meta" weight="semibold">
          {status.label}
        </Text>
        <Text
          tone="muted"
          size="micro"
          className="mr-auto rounded-full bg-charcoal-hover px-1.5 py-0.5"
        >
          {isFiltered ? rows.length + " / " + all.length : rows.length}
        </Text>
        <IconButton
          size="sm"
          label={createLabel}
          onClick={() => onCreate(status.id)}
        >
          <Plus />
        </IconButton>
      </div>
      <div
        {...reorder}
        role="list"
        className="misty-scrollbar-rounded flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overflow-x-hidden px-1.5 py-2"
      >
        {!rows.length && (
          <Text
            tone="muted"
            size="meta"
            className="flex h-20 shrink-0 items-center justify-center rounded-md border border-dashed border-charcoal-border"
          >
            {isFiltered ? "No matches" : "Empty"}
          </Text>
        )}
        {rows.map((item) => {
          const project = item.projectId && names.get(item.projectId);
          const pin = pinned.includes(item.id);
          const detail = [project, activity?.get(item.id)?.branch]
            .filter(Boolean)
            .join(" · ");
          const sessions = activity?.get(item.id)?.sessions ?? [];
          return (
            <div
              key={item.id}
              role="listitem"
              data-reorder-item={item.id}
              data-workspace-name={item.name}
              className="group/row relative flex min-w-0 shrink-0"
            >
              <Pressable
                wash="card"
                data-reorder-handle
                aria-label={item.name}
                aria-pressed={selection.has(item.id)}
                aria-current={item.id === current ? "page" : undefined}
                className="flex min-w-0 flex-1 items-center gap-(--ui-row-gap) rounded-(--ui-control-radius) border border-charcoal-border bg-charcoal-card py-2 pl-(--ui-control-inset) pr-8 text-left text-cream aria-pressed:bg-charcoal-hover aria-current:border-charcoal-border-strong"
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey)
                    toggle(item.id);
                  else onOpen(item.id);
                }}
                onKeyDown={(event) => {
                  if (event.key === " ") {
                    event.preventDefault();
                    toggle(item.id);
                    return;
                  }
                  if (
                    !event.altKey ||
                    !event.shiftKey ||
                    event.ctrlKey ||
                    event.metaKey
                  )
                    return;
                  const delta =
                    event.key === "ArrowLeft"
                      ? -1
                      : event.key === "ArrowRight"
                        ? 1
                        : 0;
                  if (!delta) return;
                  event.preventDefault();
                  event.stopPropagation();
                  const neighbor =
                    workspaceStatuses[
                      workspaceStatuses.indexOf(status) + delta
                    ];
                  if (neighbor) move(item.id, neighbor.id, null);
                }}
              >
                {pin && (
                  <Pin
                    aria-label="Pinned"
                    className="size-3.5 shrink-0 text-cream-muted"
                  />
                )}
                <span className="flex min-w-0 flex-1 flex-col">
                  <Text full size="control" weight="medium">
                    {item.name}
                  </Text>
                  {detail && (
                    <Text full tone="muted" size="meta">
                      {detail}
                    </Text>
                  )}
                  {!!sessions.length && (
                    <span className="mt-1 flex min-w-0 items-center gap-1.5">
                      <WorktreeCardAgentMarkStack sessions={sessions} />
                      <Text
                        full
                        tone="muted"
                        size="caption"
                        className="min-w-0 flex-1"
                      >
                        {workspaceActivityLabel(sessions)}
                      </Text>
                    </span>
                  )}
                </span>
              </Pressable>
              <div data-reorder-ignore className="absolute right-1 top-1">
                <RowActions label={"Actions for " + item.name}>
                  {() => (
                    <>
                      <MenuItem
                        label="Edit workspace"
                        icon={Pencil}
                        onSelect={() => onEdit(item.id)}
                      />
                      <MenuItem
                        label={pin ? "Unpin" : "Pin"}
                        icon={pin ? PinOff : Pin}
                        onSelect={() => onPin(item.id)}
                      />
                      {!!sessions.length && onOpenSession && (
                        <MenuSubmenu
                          label="Running sessions"
                          icon={SquareTerminal}
                        >
                          {sessions.map((session) => (
                            <MenuItem
                              key={session.id}
                              label={sessionLabel(session)}
                              onSelect={() =>
                                onOpenSession(item.id, session.id)
                              }
                            />
                          ))}
                        </MenuSubmenu>
                      )}
                      <MenuSubmenu
                        label={
                          selection.has(item.id) && selection.size > 1
                            ? "Move selected"
                            : "Move to"
                        }
                      >
                        {workspaceStatuses.map((option) => (
                          <MenuItem
                            key={option.id}
                            label={option.label}
                            icon={option.icon}
                            onSelect={() => move(item.id, option.id, null)}
                          />
                        ))}
                      </MenuSubmenu>
                      <MenuSeparator />
                      <MenuItem
                        label="Archive workspace"
                        icon={Archive}
                        onSelect={() => onArchive(item.id)}
                      />
                    </>
                  )}
                </RowActions>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Organize local Workbench cards while leaving every project and its files in place. */
export function WorkspaceBoard(props: WorkspaceBoardProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const scope = useId();
  const grid = useRef<HTMLDivElement>(null);
  const focusAfterMove = useRef<string | null>(null);
  const bounds = useWorkspacePanelBounds();
  const resize = useWorkspaceKanbanColumnResize(
    props.width ?? WORKSPACE_BOARD_COLUMN_WIDTH_DEFAULT,
    props.onResize,
  );
  const { lanes, filtered, names, tooLarge } = useMemo(
    () =>
      workspaceBoardLanes(props.entries, props.projects, query, props.activity),
    [props.entries, props.projects, query, props.activity],
  );
  const count = lanes.reduce((sum, lane) => sum + lane.rows.length, 0);
  const total = lanes.reduce((sum, lane) => sum + lane.all.length, 0);
  const selection = new Set(
    selected.filter((id) =>
      lanes.some((lane) => lane.rows.some((item) => item.id === id)),
    ),
  );
  const toggle = useCallback(
    (id: string) =>
      setSelected((items) =>
        items.includes(id)
          ? items.filter((item) => item !== id)
          : [...items, id],
      ),
    [],
  );
  useLayoutEffect(() => {
    const id = focusAfterMove.current;
    if (!id) return;
    focusAfterMove.current = null;
    grid.current
      ?.querySelector<HTMLElement>(
        '[data-reorder-item="' + CSS.escape(id) + '"] [data-reorder-handle]',
      )
      ?.focus();
  });
  function move(id: string, to: WorkspaceStatus, before: string | null) {
    focusAfterMove.current = id;
    const ids = selection.has(id) ? Array.from(selection) : [id];
    props.onMove(ids, to, before);
    setSelected([]);
  }
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <SheetContent
        side="left"
        className="flex w-full max-w-full flex-col gap-0 bg-charcoal-bg p-0 sm:max-w-none"
        style={bounds}
        showCloseButton={false}
        onEscapeKeyDown={(event) => {
          if (query) {
            event.preventDefault();
            setQuery("");
          } else if (selection.size) {
            event.preventDefault();
            setSelected([]);
          }
        }}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2 border-b border-charcoal-border px-4 py-3">
          <SheetTitle>Workspace board</SheetTitle>
          <SheetDescription className="sr-only">
            Open a card or move it with Alt, Shift and the arrow keys. Select
            cards with Space.
          </SheetDescription>
          {!!selection.size && (
            <Text size="meta" tone="muted">
              {selection.size} selected
            </Text>
          )}
          <SearchField
            autoFocus
            aria-label="Search workspace board"
            placeholder="Search workspaces"
            value={query}
            containerClassName="min-w-0 flex-1"
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected([]);
            }}
          />
          <Text size="meta" tone="muted" aria-live="polite">
            {tooLarge
              ? "Search too long"
              : filtered
                ? count + " / " + total
                : total}
          </Text>
          <IconButton label="Close workspace board" onClick={props.onClose}>
            <X />
          </IconButton>
        </div>
        <div
          ref={grid}
          className="misty-scrollbar-rounded grid min-h-0 min-w-0 flex-1 grid-flow-col grid-rows-[minmax(0,1fr)] gap-[12px] overflow-x-auto p-3"
          style={{ gridAutoColumns: resize.columnWidth + "px" }}
        >
          {lanes.map((lane) => (
            <WorkspaceLane
              key={lane.status.id}
              lane={lane}
              names={names}
              scope={scope}
              filtered={filtered}
              resize={resize}
              selection={selection}
              toggle={toggle}
              move={move}
              current={props.current}
              pinned={props.pinned}
              onOpen={props.onOpen}
              activity={props.activity}
              onOpenSession={props.onOpenSession}
              onCreate={props.onCreate}
              onArchive={props.onArchive}
              onEdit={props.onEdit}
              onPin={props.onPin}
            />
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
