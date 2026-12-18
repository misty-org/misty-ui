// Adapted from Orca's Sidebar, SidebarSectionHeader and worktree-list.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { Tooltip } from "../../overlays/Tooltip";
import {
  WorkspaceCardBody,
  WorkspaceStatusLane,
  type WorkspaceCardProps,
} from "../workspaces/WorkspaceCard";
import { WorkspaceCardSessions } from "../workspaces/WorkspaceCardSessions";
import { usePointerReorder } from "../../hooks/use_pointer_reorder";
import { moveWorktreeIdsWithinGroup } from "./worktree_manual_order";
import { RowTools } from "../../controls/RowTools";
import {
  ArrowDown,
  ChevronDown,
  ChevronRight,
  ArrowUp,
  ChevronsDownUp,
  ChevronsUpDown,
  Crosshair,
  CircleX,
  ListFilter,
  Pin,
  PinOff,
  X,
} from "lucide-react";
import {
  useId,
  useImperativeHandle,
  type Ref,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { Button } from "../../controls/Button";
import { IconButton } from "../../controls/IconButton";
import { SearchField } from "../../controls/SearchField";
import { Text } from "../../display/Text";
import { DropdownMenu, DropdownMenuContent } from "../../overlays/DropdownMenu";
import {
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
} from "../../overlays/MenuItem";
import { MenuTrigger } from "../../overlays/MenuTrigger";
import { RowActions } from "../../overlays/RowActions";
import { NavRow, NavRowLabel } from "../NavRow";
import { Pressable } from "../../controls/Pressable";
import { cn } from "../../class_names";
import { SidebarBotsSplit, SidebarProjectsListSlot } from "./SidebarBotsSplit";
import { normalizeSidebarBotsHeight } from "./sidebar_bots_height";
import { mergeHeldOrder } from "./held_order";
import { indexText, matchIndexed, parseBotSearchQuery } from "./sidebar_search";
import { createSidebarTextComparator } from "./text_order";

export type WorkbenchRow = {
  id: string;
  title: string;
  detail?: string;
  keywords?: string;
  icon: ReactNode;
  content?: ReactNode;
  face?: ReactNode;
  workspaceCard?: WorkspaceCardProps;
  current?: boolean;
  updatedAt?: number;
  depth?: number;
  foldable?: { open: boolean; onToggle(): void };
  statusDot?: "running" | "waiting" | "done" | "idle";
  trailingBadge?: ReactNode;
  onOpen(event: MouseEvent<HTMLButtonElement>): void;
  actions?: () => ReactNode;
  projectPin?: {
    shortcut?: string;
    bind(row: HTMLButtonElement, toggle: () => void): () => void;
  };
};
export type WorkbenchSection = {
  id: string;
  title: string;
  rows: readonly WorkbenchRow[];
  tools?: ReactNode;
  empty?: ReactNode;
  notice?: ReactNode;
  /** Only the visible rows in this section may move. Pinned or filtered siblings stay in place. */
  onReorder?(before: readonly string[], after: readonly string[]): void;
};

export type WorkbenchListState = {
  sort: "default" | "name" | "recent";
  collapsed: string[];
  pinned: string[];
  botsHeight?: number | null;
};

export interface WorkbenchSidebarProps {
  /** Stable section and row identifiers allow pins to survive renaming. */
  sections: readonly WorkbenchSection[];
  state: WorkbenchListState;
  menu?: ReactNode;
  checklist?: ReactNode;
  /** Reveal the current local workspace without opening it. */
  focusWorkspacesRef?: Ref<() => void>;
  onChange(next: WorkbenchListState): void;
}

function toggle(list: string[], id: string) {
  return list.includes(id)
    ? list.filter((value) => value !== id)
    : [...list, id];
}

function WorkspaceRow({
  row,
  reorder,
  state,
  onChange,
}: Pick<WorkbenchSidebarProps, "state" | "onChange"> & {
  row: WorkbenchRow;
  reorder?: { up?: () => void; down?: () => void };
}) {
  const index = state.pinned.indexOf(row.id);
  const pinned = index >= 0;
  const togglePin = () =>
    onChange({ ...state, pinned: toggle(state.pinned, row.id) });
  const projectButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const node = projectButton.current;
    if (!node || !row.projectPin) return;
    return row.projectPin.bind(node, () => {
      const sidebar = node.closest<HTMLElement>(
        '[data-slot="workbench-sidebar"]',
      );
      if (sidebar) sidebar.dataset.focusAfterPin = row.id;
      onChange({ ...state, pinned: toggle(state.pinned, row.id) });
    });
  }, [row.id, row.projectPin, state, onChange]);
  const move = (by: number) => {
    const next = [...state.pinned];
    next.splice(index, 1);
    next.splice(index + by, 0, row.id);
    onChange({ ...state, pinned: next });
  };
  return (
    <div
      className="group/row relative flex min-w-0 items-center"
      data-workbench-row=""
      data-worktree-card-surface={
        row.workspaceCard
          ? row.workspaceCard.showStatus === false
            ? "compact"
            : "true"
          : undefined
      }
    >
      <Tooltip
        content={
          row.face || row.workspaceCard
            ? ""
            : [row.title, row.detail].filter(Boolean).join(", ")
        }
        side="right"
      >
        <NavRow
          data-project-entry={row.projectPin ? row.id : undefined}
          ref={projectButton}
          data-workspace-entry={row.workspaceCard ? row.id : undefined}
          data-reorder-handle={reorder ? "" : undefined}
          aria-keyshortcuts={
            reorder ? "Alt+Shift+ArrowUp Alt+Shift+ArrowDown" : undefined
          }
          current={row.current}
          className={cn("min-w-0 flex-1", row.projectPin && "pr-16")}
          style={row.depth ? { paddingLeft: `calc(var(--ui-control-inset) + ${row.depth * 14}px)` } : undefined}
          onClick={row.onOpen}
          aria-label={row.detail ? `${row.title}, ${row.detail}` : row.title}
        >
          {row.workspaceCard ? (
            <WorkspaceCardBody {...row.workspaceCard} />
          ) : (
            (row.face ?? (
              <>
                {row.foldable && (
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label={row.foldable.open ? `Collapse ${row.title}` : `Expand ${row.title}`}
                    aria-expanded={row.foldable.open}
                    className="grid size-4 shrink-0 place-items-center text-cream-muted hover:text-cream"
                    onClick={(event) => {
                      event.stopPropagation();
                      row.foldable?.onToggle();
                    }}
                  >
                    {row.foldable.open ? (
                      <ChevronDown className="size-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    )}
                  </span>
                )}
                <span className="grid size-(--ui-icon) shrink-0 place-items-center [&_svg]:size-(--ui-icon)">
                  {row.icon}
                </span>
                <NavRowLabel className="min-w-0 flex-1">
                  {row.title}
                </NavRowLabel>
                {row.statusDot && (
                  <span
                    data-status-dot={row.statusDot}
                    aria-label={row.statusDot}
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      row.statusDot === "running" && "bg-tone-green",
                      row.statusDot === "waiting" && "bg-tone-amber",
                      row.statusDot === "done" && "bg-tone-blue",
                      row.statusDot === "idle" && "bg-cream-muted/40",
                    )}
                  />
                )}
                {row.trailingBadge}
                {row.detail && (
                  <Text
                    size="caption"
                    tone="muted"
                    className="ml-auto hidden shrink-0 @[255px]/list:block"
                  >
                    {row.detail}
                  </Text>
                )}
              </>
            ))
          )}
        </NavRow>
      </Tooltip>
      {row.workspaceCard && row.workspaceCard.showStatus !== false && (
        <WorkspaceStatusLane {...row.workspaceCard} />
      )}
      {row.projectPin && (
        <IconButton
          className={cn(
            "absolute right-9",
            !pinned &&
              "opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:opacity-100",
          )}
          label={(pinned ? "Unpin " : "Pin ") + row.title}
          shortcut={row.projectPin.shortcut}
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            event.stopPropagation();
            togglePin();
          }}
        >
          {pinned ? <PinOff /> : <Pin />}
        </IconButton>
      )}
      <RowActions
        className="absolute right-1 top-1/2 -translate-y-1/2"
        label={`Actions for ${row.title}`}
      >
        {() => (
          <>
            <MenuItem
              icon={pinned ? PinOff : Pin}
              label={pinned ? "Unpin" : "Pin"}
              onSelect={togglePin}
            />
            {reorder?.up && (
              <MenuItem icon={ArrowUp} label="Move up" onSelect={reorder.up} />
            )}
            {reorder?.down && (
              <MenuItem
                icon={ArrowDown}
                label="Move down"
                onSelect={reorder.down}
              />
            )}
            {pinned && index > 0 && (
              <MenuItem
                icon={ArrowUp}
                label="Move up"
                onSelect={() => move(-1)}
              />
            )}
            {pinned && index < state.pinned.length - 1 && (
              <MenuItem
                icon={ArrowDown}
                label="Move down"
                onSelect={() => move(1)}
              />
            )}
            {row.actions && (
              <>
                <MenuSeparator />
                {row.actions()}
              </>
            )}
          </>
        )}
      </RowActions>
    </div>
  );
}

/**
 * The Workbench list with a pinned section, search, section folding, natural and
 * recent order, and a shortcut back to the current row. Providers supply the
 * destinations and the actions that apply to each one.
 */
export function WorkbenchSidebar({
  sections,
  state,
  onChange,
  menu,
  checklist,
  focusWorkspacesRef,
}: WorkbenchSidebarProps) {
  const [query, setQuery] = useState("");
  const [requestedFilter, setFilter] = useState("all");
  // Grouping changes and archiving the last row can remove a selected group.
  const filter = sections.some((section) => section.id === requestedFilter)
    ? requestedFilter
    : "all";
  const [engaged, setEngaged] = useState(false);
  const root = useRef<HTMLElement>(null);
  // Moving the focused project into or out of Pinned remounts the row.
  useLayoutEffect(() => {
    const sidebar = root.current;
    const id = sidebar?.dataset.focusAfterPin;
    if (!sidebar || !id) return;
    delete sidebar.dataset.focusAfterPin;
    const target =
      Array.from(
        sidebar.querySelectorAll<HTMLButtonElement>("[data-project-entry]"),
      ).find((button) => button.dataset.projectEntry === id) ??
      sidebar.querySelector<HTMLInputElement>("[data-workbench-search] input");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: "nearest" });
  }, [state.pinned]);
  const previous = useRef(new Map<string, string[]>());
  const parsed = parseBotSearchQuery(query);
  const compare = createSidebarTextComparator();
  const pinned = new Map<string, WorkbenchRow>();
  const nextOrders = new Map<string, string[]>();
  const groups = sections.map((group) => {
    const matched = group.rows.filter((row) => {
      if (
        parsed &&
        !matchIndexed(
          indexText(
            [row.title, row.detail, row.keywords].filter(Boolean).join(" "),
          ),
          parsed,
        )
      )
        return false;
      if (state.pinned.includes(row.id) && filter === "all") {
        pinned.set(row.id, row);
        return false;
      }
      return true;
    });
    if (state.sort === "name")
      matched.sort((a, b) => compare(a.title, b.title));
    if (state.sort === "recent")
      matched.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
    const ids = matched.map((r) => r.id);
    const prior = previous.current.get(group.id);
    const order =
      engaged && state.sort === "recent" && prior
        ? mergeHeldOrder(prior, ids)
        : ids;
    nextOrders.set(group.id, order);
    const byId = new Map(matched.map((r) => [r.id, r]));
    return { ...group, rows: order.map((id) => byId.get(id)!) };
  });
  useLayoutEffect(() => {
    previous.current = nextOrders;
  });
  const all: WorkbenchSection[] = [
    ...(pinned.size
      ? [
          {
            id: "pinned",
            title: "Pinned",
            rows: state.pinned.flatMap((id) => pinned.get(id) ?? []),
          },
        ]
      : []),
    ...groups,
  ];
  const visible = all.filter(
    (group) =>
      (filter === "all" || group.id === filter) &&
      (group.id !== "tabs" || filter === "tabs" || !!parsed) &&
      (group.rows.length ||
        (!parsed && (group.tools || group.empty || group.notice))),
  );
  // Orca's worktree reveal clears filters and expands only the target group.
  // Wait for the controlled state to render before moving keyboard focus.
  const [focusRequest, setFocusRequest] = useState(0);
  const focusedRequest = useRef(0);
  useImperativeHandle(focusWorkspacesRef, () => () => {
    const groupsWithWorkspaces = sections.flatMap((group) =>
      group.rows
        .filter((row) => row.workspaceCard)
        .map((row) => ({
          ...row,
          groupId: state.pinned.includes(row.id) ? "pinned" : group.id,
        })),
    );
    const target =
      groupsWithWorkspaces.find((row) => row.current) ??
      groupsWithWorkspaces.find(
        (row) => !state.collapsed.includes(row.groupId),
      ) ??
      groupsWithWorkspaces[0];
    setQuery("");
    setFilter("all");
    if (target && state.collapsed.includes(target.groupId))
      onChange({
        ...state,
        collapsed: state.collapsed.filter((id) => id !== target.groupId),
      });
    setFocusRequest((request) => request + 1);
  });
  useLayoutEffect(() => {
    if (focusedRequest.current === focusRequest) return;
    focusedRequest.current = focusRequest;
    const node = root.current;
    const row =
      node?.querySelector<HTMLElement>(
        '[data-workspace-entry][aria-current="page"]',
      ) ??
      node?.querySelector<HTMLElement>("[data-workspace-entry]") ??
      node?.querySelector<HTMLElement>("[data-workbench-search] input");
    row?.focus({ preventScroll: true });
    row?.scrollIntoView?.({ block: "nearest" });
  }, [focusRequest]);
  const reveal = () => {
    setQuery("");
    const onlyTab =
      sections.find((g) => g.id === "tabs" && g.rows.some((r) => r.current)) &&
      !sections.some((g) => g.id !== "tabs" && g.rows.some((r) => r.current));
    setFilter(onlyTab ? "tabs" : "all");
    const active = sections.flatMap((group) =>
      group.rows
        .filter((r) => r.current)
        .map((r) => (state.pinned.includes(r.id) ? "pinned" : group.id)),
    );
    onChange({
      ...state,
      collapsed: state.collapsed.filter((id) => !active.includes(id)),
    });
    requestAnimationFrame(() => {
      // A bot and one of its expanded threads can both be current.
      const row =
        root.current?.querySelector<HTMLElement>(
          '[data-slot="nav-branch"] [aria-current="page"]',
        ) ?? root.current?.querySelector<HTMLElement>('[aria-current="page"]');
      row?.scrollIntoView?.({ block: "nearest" });
      row?.focus({ preventScroll: true });
    });
  };
  const closed = visible.every((group) => state.collapsed.includes(group.id));
  return (
    <section
      ref={root}
      aria-label="Workbench tabs"
      data-slot="workbench-sidebar"
      className="@container/list flex min-h-0 flex-1 flex-col"
      onPointerEnter={() => setEngaged(true)}
      onPointerLeave={() => setEngaged(false)}
      onKeyDown={(event) => {
        const target = event.target as HTMLElement;
        if (
          !root.current?.contains(target) ||
          event.ctrlKey ||
          event.altKey ||
          event.metaKey
        )
          return;
        if (event.key === "Escape" && (query || filter !== "all")) {
          setQuery("");
          setFilter("all");
          event.stopPropagation();
          return;
        }
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key))
          return;
        const fromSearch =
          target.matches("[data-workbench-search] input") &&
          event.key === "ArrowDown";
        const buttons = Array.from(
          root.current.querySelectorAll<HTMLButtonElement>(
            "[data-workbench-row] > button:first-child:enabled, [data-workbench-row] button[data-nav-row]:enabled",
          ),
        );
        if (!buttons.length) return;
        const current = buttons.indexOf(target as HTMLButtonElement);
        // Let menus, rename inputs and other tools keep their own key bindings.
        if (current < 0 && !fromSearch) return;
        const index =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? buttons.length - 1
              : (current +
                  (event.key === "ArrowDown" ? 1 : -1) +
                  buttons.length) %
                buttons.length;
        event.preventDefault();
        buttons[index]?.focus();
      }}
    >
      <div
        className="group/search relative mx-2 mb-1 flex shrink-0 items-center"
        data-workbench-search=""
      >
        <SearchField
          aria-label="Search workspaces and tabs"
          placeholder="Search"
          value={query}
          containerClassName="min-w-0 flex-1"
          className="min-w-0 flex-1"
          onChange={(event) => setQuery(event.target.value)}
        />
        <div data-search-actions="" className="flex shrink-0 items-center">
          <DropdownMenu>
            <MenuTrigger iconOnly icon={ListFilter} label="Filter and sort" />
            <DropdownMenuContent aria-label="Filter and sort">
              <MenuRadioGroup value={filter} onValueChange={setFilter}>
                <MenuRadioItem label="All sections" value="all" />
                {sections.map((group) => (
                  <MenuRadioItem
                    key={group.id}
                    label={group.title}
                    value={group.id}
                  />
                ))}
              </MenuRadioGroup>
              <MenuSeparator />
              <MenuRadioGroup
                value={state.sort}
                onValueChange={(value) => {
                  if (
                    value === "default" ||
                    value === "recent" ||
                    value === "name"
                  ) {
                    setEngaged(false);
                    onChange({ ...state, sort: value });
                  }
                }}
              >
                <MenuRadioItem label="Default order" value="default" />
                <MenuRadioItem label="Name" value="name" />
                <MenuRadioItem label="Recent first" value="recent" />
              </MenuRadioGroup>
              <MenuSeparator />
              <MenuItem
                icon={closed ? ChevronsUpDown : ChevronsDownUp}
                label={closed ? "Expand all" : "Collapse all"}
                onSelect={() =>
                  onChange({
                    ...state,
                    collapsed: closed ? [] : all.map((g) => g.id),
                  })
                }
              />
            </DropdownMenuContent>
          </DropdownMenu>
          <IconButton
            data-workbench-reveal=""
            label="Reveal current"
            onClick={reveal}
          >
            <Crosshair />
          </IconButton>
          {menu}
        </div>
      </div>
      {filter !== "all" && (
        <div className="flex items-center justify-between gap-2 pl-2">
          <Text size="meta">
            {sections.find((g) => g.id === filter)?.title}
          </Text>
          <IconButton
            label="Clear section filter"
            onClick={() => setFilter("all")}
          >
            <X />
          </IconButton>
        </div>
      )}
      {!parsed && filter === "all" && checklist && (
        <div className="mx-2 mb-3.5 empty:hidden">{checklist}</div>
      )}
      <div
        data-workbench-scroll=""
        className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto"
      >
        <WorkbenchSections
          visible={visible}
          state={state}
          onChange={onChange}
          parsed={!!parsed}
        />
        {!visible.length && (
          /* Orca sidebar/worktree-list/listing/EmptyState */
          <div
            data-worktree-sidebar-container=""
            className="flex flex-col items-center gap-2 px-4 py-6 text-center"
          >
            <Text size="caption" tone="muted" wrap>
              No matching items
            </Text>
            {(parsed || filter !== "all") && (
              <Button
                size="sm"
                variant="secondary"
                icon={CircleX}
                onClick={() => {
                  setFilter("all");
                  setQuery("");
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

// Port of components/sidebar/SidebarSectionHeader.tsx, including the full-width
// fold target, hover chevron, action slot, and pointer focus release.
function SidebarSectionHeader({
  group,
  open,
  disabled,
  onToggle,
}: {
  group: WorkbenchSection;
  open: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  const sectionId = group.id;
  return (
    <div
      data-sidebar-section-header={sectionId}
      className="group/sidebar-header mt-2 flex h-8 min-w-0 shrink-0 items-center justify-between gap-1.5 px-2"
    >
      <div className="group/section-header relative flex h-full min-w-0 flex-1 items-center gap-1">
        <Pressable
          className="peer absolute inset-0 rounded-md enabled:cursor-pointer"
          aria-label={`${open ? "Collapse" : "Expand"} ${group.title}`}
          aria-expanded={open}
          disabled={disabled}
          data-sidebar-section-fold={sectionId}
          onClick={(event) => {
            onToggle();
            if (event.detail > 0) event.currentTarget.blur();
          }}
        />
        <Text
          className="pointer-events-none min-w-0 pr-0.5 pl-(--ui-icon-inset) select-none"
          data-sidebar-section-title={sectionId}
          size="caption"
          weight="semibold"
          tone="muted"
        >
          {group.title}
        </Text>
        {!disabled && (
          <ChevronDown
            aria-hidden
            className={cn(
              "pointer-events-none size-(--ui-icon-detail) text-cream-muted",
              open
                ? "opacity-0 group-hover/sidebar-header:opacity-100 peer-focus-visible:opacity-100"
                : "-rotate-90",
            )}
          />
        )}
        {!open && (
          <Text size="caption" tone="muted">
            {group.rows.length}
          </Text>
        )}
      </div>
      {group.tools && (
        <div className="flex shrink-0 items-center gap-1" data-section-tools="">
          <RowTools reveal="always">{group.tools}</RowTools>
        </div>
      )}
    </div>
  );
}

function WorkbenchSections({
  visible,
  state,
  onChange,
  parsed,
}: Pick<WorkbenchSidebarProps, "state" | "onChange"> & {
  visible: WorkbenchSection[];
  parsed: boolean;
}) {
  const bots = visible.find((group) => group.id === "agents");
  const projects = visible.filter((group) => group !== bots);
  const section = (group: WorkbenchSection) => {
    const open = Boolean(parsed) || !state.collapsed.includes(group.id);
    return (
      <section
        key={group.id}
        aria-label={group.title}
        data-sidebar-section={group.id}
      >
        <SidebarSectionHeader
          group={group}
          open={open}
          disabled={!!parsed}
          onToggle={() =>
            onChange({ ...state, collapsed: toggle(state.collapsed, group.id) })
          }
        />
        {open && (
          <>
            {group.notice}
            <WorkbenchSectionRows
              group={group}
              state={state}
              onChange={onChange}
            />
            {!group.rows.length &&
              group.empty &&
              (typeof group.empty === "string" ? (
                <Text size="meta" tone="muted" className="px-2" wrap>
                  {group.empty}
                </Text>
              ) : (
                group.empty
              ))}
          </>
        )}
      </section>
    );
  };
  if (!bots || !projects.length) return visible.map(section);
  return (
    <>
      <SidebarBotsSplit
        savedHeight={normalizeSidebarBotsHeight(state.botsHeight)}
        collapsed={!parsed && state.collapsed.includes(bots.id)}
        setSidebarBotsHeight={(height) =>
          onChange({ ...state, botsHeight: height })
        }
      >
        <div className="min-h-0 overflow-x-hidden overflow-y-auto">
          {section(bots)}
        </div>
      </SidebarBotsSplit>
      <SidebarProjectsListSlot botsShown>
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          {projects.map(section)}
        </div>
      </SidebarProjectsListSlot>
    </>
  );
}

function WorkbenchSectionRows({
  group,
  state,
  onChange,
}: Pick<WorkbenchSidebarProps, "state" | "onChange"> & {
  group: WorkbenchSection;
}) {
  const enabled =
    !!group.onReorder &&
    state.sort === "default" &&
    group.rows.length > 1 &&
    group.rows.every((row) => !row.content);
  const ids = group.rows.map((row) => row.id);
  function move(id: string, at: number) {
    if (!enabled || at < 0 || at > ids.length) return;
    const next = moveWorktreeIdsWithinGroup(ids, [id], at);
    if (next.some((item, index) => item !== ids[index]))
      group.onReorder?.(ids, next);
  }
  function step(id: string, direction: -1 | 1) {
    const index = ids.indexOf(id);
    if (index >= 0) move(id, index + (direction === 1 ? 2 : -1));
  }
  const reorder = usePointerReorder({
    scope: useId(),
    axis: "y",
    getDrag: (id) => ({
      id,
      label: group.rows.find((row) => row.id === id)?.title ?? id,
    }),
    onDrop: ({ id }, target, after) => {
      const index = ids.indexOf(target);
      if (index >= 0) move(id, index + Number(after));
    },
    onKeyboardMove: step,
  });
  return (
    <div className="px-2" data-workbench-list="" {...(enabled ? reorder : {})}>
      {group.rows.map((row, index) => (
        <div key={row.id} data-reorder-item={enabled ? row.id : undefined}>
          {row.content ? (
            <div data-workbench-row="" data-workbench-session="">
              {row.content}
            </div>
          ) : (
            <WorkspaceRow
              row={row}
              state={state}
              onChange={onChange}
              reorder={
                enabled
                  ? {
                      up: index > 0 ? () => step(row.id, -1) : undefined,
                      down:
                        index < ids.length - 1
                          ? () => step(row.id, 1)
                          : undefined,
                    }
                  : undefined
              }
            />
          )}
          {row.workspaceCard && (
            <WorkspaceCardSessions {...row.workspaceCard} />
          )}
        </div>
      ))}
    </div>
  );
}
