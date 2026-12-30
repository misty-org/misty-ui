import { Search, Volume2, VolumeX, X } from "lucide-react";
import {
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  createDwell,
  reorderIds,
  usePointerDropTarget,
  usePointerReorder,
} from "../hooks/use_pointer_reorder";
import { cn } from "../class_names";
import { IconButton } from "../controls/IconButton";
import { Pressable } from "../controls/Pressable";
import { RowTools } from "../controls/RowTools";
import { AgentPulse } from "../display/AgentPulse";
import type { AvatarTone } from "../display/Avatar";
import { Text } from "../display/Text";
import { SidewaysScroll } from "../layout/SidewaysScroll";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../overlays/Command";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "../overlays/ContextMenu";
import { MenuTrigger } from "../overlays/MenuTrigger";
import { Popover, PopoverContent } from "../overlays/Popover";
import { Tooltip } from "../overlays/Tooltip";
import { tabGroupTone, type TabStripGroup } from "./TabGroup";
import { afterTabs, TabMotion } from "./TabMotion";

export interface TabStripTab {
  id: string;
  label: string;
  /**
   * What the tab shows, as its own icon: the one its row in the sidebar wears, in a centered icon slot. A
   * person's face or an agent's face at the Avatar's `xs` size (no presence dot), an app's
   * `AppLogoImage` at `tab` with its `crop`, and a site's favicon trimmed to its art fill the box; a
   * place's glyph (`spaceIcons`), a channel's # or a file's icon keeps the standard glyph size.
   * Never a stand-in for a page it can't name, and never a state: leave it off instead. A glyph
   * takes the tab's own tone, muted, bright while the tab is open.
   */
  icon?: ReactNode;
  /** The whole name, shown in a tooltip when the label is cut. Defaults to the label. */
  full?: string;
  /** The closer's name and tooltip, e.g. "Close notes.md". Without it the tab can't be closed. */
  closeLabel?: string;
  /** The tab's actions as menu rows, on a right-click. */
  menu?: ReactNode;
  /** The id of the group in `groups` the tab belongs to. A group's tabs sit next to each other. */
  group?: string;
  /**
   * The tab's page is playing sound, as Chrome marks it: a speaker after the name, crossed out
   * while `muted`, that mutes or unmutes the page. Leave it off while the page is silent.
   */
  sound?: TabStripSound;
  /**
   * Agents working in the tab's page right now, in the order they started. The tab's fill pulses
   * in their own colors, one agent's on each pulse, on the clock every agent glow shares, and their
   * faces sit at the tab's end (three at most); the tooltip says what each is doing. Leave it off
   * while no agent works there.
   */
  working?: TabStripWorker[];
  /**
   * Space members currently looking at this tab's place (three faces at most, then +N).
   */
  people?: TabStripPerson[];
}

/** One Space member currently looking at a tab's place. */
export interface TabStripPerson {
  id: string;
  name: string;
  face: ReactNode;
}

/** One agent working in a tab's page. */
export interface TabStripWorker {
  id: string;
  name: string;
  /** Its face at the glyph size (`AgentFace size="glyph"`), as everywhere else. */
  face: ReactNode;
  /** Its own pastel, the one its face wears. */
  tone?: AvatarTone;
  /** What it is doing now, as one short line: "Adding the kick". */
  doing?: string;
}

/** A tab's sound mark: whether its page is muted, and the press that mutes or unmutes it. */
export interface TabStripSound {
  muted: boolean;
  onToggle(): void;
}

export interface TabStripProps {
  /** The tab list's accessible name, e.g. "Open files". */
  label: string;
  tabs: ReadonlyArray<TabStripTab>;
  active: string | null;
  onSelect(id: string): void;
  /**
   * The pointer reached a tab, or the keyboard moved onto it: a hint that it may be picked next,
   * so the host can start loading what the tab shows before it is pressed.
   */
  onApproach?(id: string): void;
  /** Closes a tab, from its closer or a middle click. Only tabs with a `closeLabel` close. */
  onClose?(id: string): void;
  /**
   * Moves a dragged tab to `index`; without it tabs don't drag. With `groups`, `group` is the
   * group the tab lands in: one it was let go inside of, or null when it was let go outside any.
   */
  onReorder?(id: string, index: number, group?: string | null): void;
  /** After the last tab, such as a New tab button. In an inline toolbar it stays in reach. */
  after?: ReactNode;
  /** Controls at the row's far end that never scroll away. */
  end?: ReactNode;
  /** Actions on a right-click over empty space in the tab strip (e.g. New tab, Reopen closed). */
  stripMenu?: ReactNode;
  /** Compact content-fitted tabs for narrow side panels instead of full browser-width tabs. */
  compact?: boolean;
  /** A strip inside an existing toolbar. Share its gutters and available width. */
  inline?: boolean;
  /** Whether to draw a bottom hairline under the strip. Set false inside FramedPageColumn.header. Default true. */
  bordered?: boolean;
  /**
   * The window's own tab row, filled with the window's color over the inset panel (its own fill, so
   * it keeps that color while a native page makes the window behind it see-through): the window
   * header's height (`--ui-window-header`, level with the sidebar's title bar), padded at its
   * top by the panel's top margin (`--pane-seam-top`) so the tabs sit as far from the window's top
   * as from the panel under them, no hairline under it, and its ends set in by the panel's side
   * margin (`--pane-seam-left`/`-right`) or, where the panel meets the sidebar with none, by its
   * top margin, so the first tab always stands a gap in from the edge of the panel under it. A page's tab row keeps its hairline
   * and the page header's gutters.
   */
  windowEdge?: boolean;
  /**
   * What a dragged tab is to drop targets beyond the row, by scope (the window's tab carries its
   * page's view to the panes as `workspace-tabs`), so it can be dropped into a split.
   */
  dragCarries?(id: string): Record<string, string> | undefined;
  /**
   * A drag paused over a tab for a moment, while still held: the window opens that tab, so the
   * dragged page can be dropped into its panes. A tab makes room only once the dragged tab's
   * pointer has crossed all of it, so it stays under the pointer while the drag rests on it,
   * washed while it is the one the drag is over. Drags from
   * outside the row (a sidebar chat) that carry `workspace-tab-switch` pause the same way.
   */
  onDragDwell?(id: string): void;
  /**
   * Groups of tabs, as Chrome draws them: a chip in the group's color before its tabs (its name,
   * or a dot when unnamed), a faint line of that color under them, and a faint ring of it around the
   * open tab. Pressing a chip folds its tabs away or brings them back (`onToggleGroup`), sliding
   * them shut or open; a new tab slides in; a right-click opens the group's `menu`.
   */
  groups?: ReadonlyArray<TabStripGroup>;
  /** Folds or unfolds a group: from its chip, or when a dragged tab pauses over a folded chip. */
  onToggleGroup?(id: string): void;
  /** A dragged tab let go on another tab: in Chrome's way, the two go into one group. */
  onDropOnTab?(id: string, target: string): void;
  /** A dragged tab let go on a group's chip: it joins that group. */
  onDropOnGroup?(id: string, group: string): void;
  /**
   * A group dragged by its chip and let go: its tabs move, together, to just before `before`, or to
   * the end when it is null. Without it groups don't drag.
   */
  onMoveGroup?(group: string, before: string | null): void;
}

/** The scope a drag from outside a tab row carries to open tabs it pauses over. */
export const tabSwitchScope = "workspace-tab-switch";

const chipPrefix = "tab-group:";
const chipId = (group: string) => `${chipPrefix}${group}`;
const isChip = (id: string | undefined): boolean => Boolean(id?.startsWith(chipPrefix));
const chipGroup = (id: string) => id.slice(chipPrefix.length);

const tabClass = cn(
  "group/tab relative flex h-8 w-38 flex-initial snap-start items-center",
  "rounded-(--ui-control-radius) hover:bg-row-hover data-[selected]:bg-row-active",
  "data-[reorder-target]:bg-control-active data-[reorder-target]:ring-1 data-[reorder-target]:ring-inset data-[reorder-target]:ring-cream-muted",
  "transition-none",
  "data-[folded]:-ml-1 data-[folded]:w-0 data-[folded]:min-w-0 data-[folded]:opacity-0",
);

/**
 * The closer shows only while its tab is under the pointer, or while the keyboard is on it. At rest
 * its room goes to the name. A screen without a pointer to hover with always shows it.
 */
const closerAtRest = {
  given: "[@media(hover:hover)]:[&:not(:focus-within)]:group-[:not(:hover)]/tab:w-0",
  kept: "[@media(hover:hover)]:[&:not(:focus-within)]:group-[:not(:hover)]/tab:opacity-0",
};

/**
 * How narrow a tab may get, in spacing steps: down to its icon alone (40.5px) for a tab that has
 * one and isn't open, while the open tab and a tab with no icon keep room for their name.
 */
function tabTip(tab: TabStripTab): string {
  const name = tab.full ?? tab.label;
  const parts: string[] = [];
  const workers = tab.working ?? [];
  for (const worker of workers) {
    parts.push(worker.doing ? `${worker.name}: ${worker.doing}` : `${worker.name} is working here`);
  }
  const people = tab.people ?? [];
  if (people.length) {
    parts.push(`Here: ${people.map((person) => person.name).join(", ")}`);
  }
  return parts.length ? `${name}. ${parts.join(". ")}` : name;
}

const tabFloor = (tab: TabStripTab, selected: boolean) => (tab.icon && !selected ? 9 : 24);

/**
 * Every open tab in one searchable list, from a button at the row's end while the tabs don't all
 * fit, as Chrome's tab search: each tab with its own icon, the open one checked, its closer on
 * hover.
 */
function TabSearch(props: {
  label: string;
  tabs: ReadonlyArray<TabStripTab>;
  active: string | null;
  onSelect(id: string): void;
  onClose?(id: string): void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <MenuTrigger kind="popover" iconOnly label="Search tabs" icon={Search} />
      <PopoverContent align="end" kind="flush">
        <Command label={props.label}>
          <CommandInput placeholder="Search tabs" aria-label="Search tabs" />
          <CommandList>
            <CommandEmpty>No tabs match</CommandEmpty>
            <CommandGroup>
              {props.tabs.map((tab) => (
                <CommandItem
                  key={tab.id}
                  value={tab.id}
                  keywords={[tab.full ?? tab.label]}
                  icon={isValidElement(tab.icon) ? tab.icon : undefined}
                  label={tab.full ?? tab.label}
                  checked={tab.id === props.active}
                  className="group/row"
                  end={
                    tab.closeLabel && props.onClose ? (
                      <RowTools reveal="hover">
                        <IconButton
                          label={tab.closeLabel}
                          size="sm"
                          onClick={() => props.onClose?.(tab.id)}
                        >
                          <X />
                        </IconButton>
                      </RowTools>
                    ) : undefined
                  }
                  onSelect={() => {
                    setOpen(false);
                    props.onSelect(tab.id);
                  }}
                />
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/** The tab a key moves to from `index`, or -1 for a key the strip leaves alone. */
function nextTabIndex(key: string, index: number, count: number): number {
  if (key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowLeft") return (index + count - 1) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return -1;
}

type Entry =
  | { kind: "group"; group: TabStripGroup }
  | { kind: "tab"; tab: TabStripTab; group?: TabStripGroup; folded?: boolean };

const groupEdge = (group: TabStripGroup) => tabGroupTone(group.color);

function GroupLine(props: { group: TabStripGroup; first: boolean; last: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute",
        props.first ? "left-1 rounded-l-full" : "left-0",
        props.last && "rounded-r-full",
      )}
      style={{
        backgroundColor: groupEdge(props.group),
        height: "2px",
        bottom: "calc(-1 * (var(--spacing) + 2px))",
        right: props.last ? 0 : "calc(var(--spacing) * -1)",
      }}
    />
  );
}

/**
 * A row of tabs over a pane: 36px tabs with an icon and a label that fades when long, a closer
 * that shows only on hover, arrows and Home/End to move between them, a middle
 * click or the closer to close, a speaker on a tab whose page plays sound (`sound`) that mutes
 * it, dragging (or Alt+Shift and an arrow) to reorder, and the tab's
 * menu on a right-click. Tabs may sit in Chrome's tab groups (`groups`): a colored chip before
 * them that folds them away, a line of its color just under its tabs, a tab dropped on another
 * tab or on a chip going into that group, and a group dragged by its chip. A dragged tab slides:
 * the others
 * part as the pointer crosses their middle, leaving an outlined slot where it will land; only a
 * pause on a tab's near half joins that tab, which then takes a ring while the dragged tab shrinks
 * toward it, and moving on lets go of it again. Tabs share a moderate width and
 * shrink together once more tabs don't fit, never wrapping: the
 * closer goes first, then the name, down to the tab's icon alone, while the open tab and a tab with
 * no icon keep room for their name. Every tab names itself in a tooltip. Past that, the tabs and
 * `after` scroll sideways (a wheel or a swipe, with no scrollbar), resting on a tab's edge, the
 * open tab kept in view and the row's edge fading where tabs carry on past it; a Search tabs
 * button then shows at the row's end, listing every tab to pick or close. `after` holds a control
 * right after the last tab, and `end` controls at the far end that never scroll away. A tab that
 * opens or closes slides, and the row slides along with it.
 *
 * ```tsx
 * <TabStrip label="Terminals" tabs={tabs} active={activeId} onSelect={select} onClose={close}
 *   end={<IconButton label="New terminal" onClick={add}><Plus /></IconButton>} />
 * ```
 */
export function TabStrip(props: TabStripProps) {
  const strip = useRef<HTMLDivElement | null>(null);
  const list = useRef<HTMLDivElement | null>(null);
  const [overflowing, setOverflowing] = useState(false);
  const ids = props.tabs.map((tab) => tab.id);
  const groupsById = new Map((props.groups ?? []).map((group) => [group.id, group]));
  const groupOf = (tab: TabStripTab | undefined) =>
    tab?.group ? groupsById.get(tab.group) : undefined;

  const entries: Entry[] = [];
  let open: string | undefined;
  for (const tab of props.tabs) {
    const group = groupOf(tab);
    if (group && group.id !== open) entries.push({ kind: "group", group });
    open = group?.id;
    entries.push({ kind: "tab", tab, group, folded: group?.collapsed });
  }
  const shown = entries.flatMap((entry) =>
    entry.kind === "group" ? [chipId(entry.group.id)] : entry.folded ? [] : [entry.tab.id],
  );
  const visible = props.tabs.filter((tab) => !groupOf(tab)?.collapsed);
  const floors = visible.reduce((sum, tab) => sum + tabFloor(tab, tab.id === props.active), 0);
  const tabsOf = (group: string) => props.tabs.filter((tab) => tab.group === group);
  const shownTabsOf = (group: string) =>
    groupsById.get(group)?.collapsed ? [] : tabsOf(group).map((tab) => tab.id);
  const expand = (order: string[]) =>
    order.flatMap((id) =>
      isChip(id) && groupsById.get(chipGroup(id))?.collapsed
        ? [id, ...tabsOf(chipGroup(id)).map((tab) => tab.id)]
        : [id],
    );
  const groupAt = (id: string | undefined) => {
    if (!id) return undefined;
    if (isChip(id)) return chipGroup(id);
    return groupOf(props.tabs.find((tab) => tab.id === id))?.id;
  };

  const dropTab = (id: string, target: string, after: boolean) => {
    const order = reorderIds(shown, [id], target, after);
    const tabOrder = expand(order).filter((item) => !isChip(item));
    const at = order.indexOf(id);
    const previous = order[at - 1];
    const next = order[at + 1];
    const group =
      previous && isChip(previous)
        ? groupsById.get(chipGroup(previous))?.collapsed
          ? null
          : chipGroup(previous)
        : !isChip(next) && groupAt(previous) && groupAt(previous) === groupAt(next)
          ? groupAt(previous)!
          : null;
    props.onReorder?.(id, tabOrder.indexOf(id), props.groups ? group : undefined);
  };

  const dropGroup = (chip: string, target: string, after: boolean) => {
    const group = chipGroup(chip);
    const block = [chip, ...shownTabsOf(group)];
    const order = reorderIds(shown, block, target, after);
    const start = order.indexOf(chip);
    let at = start + block.length;
    const outside = groupAt(order[start - 1]);
    if (outside && !isChip(order[at]) && groupAt(order[at]) === outside)
      while (at < order.length && groupAt(order[at]) === outside) at++;
    const next = order[at];
    const before = next && isChip(next) ? tabsOf(chipGroup(next))[0]?.id : next;
    props.onMoveGroup?.(group, before ?? null);
  };

  const reorder = usePointerReorder({
    scope: useId(),
    axis: "x",
    animate: true,
    getDrag: (id) => {
      if (isChip(id)) {
        const group = groupsById.get(chipGroup(id));
        return props.onMoveGroup && group
          ? { id, label: group.label || "Group", ids: [id, ...shownTabsOf(group.id)] }
          : null;
      }
      const tab = props.tabs.find((candidate) => candidate.id === id);
      return props.onReorder && tab
        ? { id, label: tab.label, carries: props.dragCarries?.(id) }
        : null;
    },
    onDwell: (id) => {
      if (isChip(id)) {
        if (groupsById.get(chipGroup(id))?.collapsed) props.onToggleGroup?.(chipGroup(id));
        return;
      }
      if (id !== props.active) props.onDragDwell?.(id);
    },
    onDrop: (drag, target, after, onto) => {
      if (isChip(drag.id)) {
        if (!onto) dropGroup(drag.id, target, after);
        return;
      }
      if (onto && isChip(target)) return props.onDropOnGroup?.(drag.id, chipGroup(target));
      if (onto) return props.onDropOnTab?.(drag.id, target);
      dropTab(drag.id, target, after);
    },
    onKeyboardMove: (id, direction) => {
      if (isChip(id)) return;
      const target = ids[ids.indexOf(id) + direction];
      if (target) props.onReorder?.(id, reorderIds(ids, [id], target, direction === 1).indexOf(id));
    },
  });

  const dwell = useRef(createDwell());
  usePointerDropTarget(list, {
    scope: tabSwitchScope,
    hit(x, y) {
      const over = [
        ...(list.current?.querySelectorAll<HTMLElement>("[data-reorder-item]") ?? []),
      ].find((item) => {
        const rect = item.getBoundingClientRect();
        return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
      })?.dataset.reorderItem;
      dwell.current(over && !isChip(over) && over !== props.active ? over : null, (id) =>
        props.onDragDwell?.(id),
      );
      return null;
    },
    drop() {},
  });

  // The Search tabs button narrows a full row, which can push a compact strip's open tab past the edge.
  const narrowed = props.compact && overflowing;
  const showOpen = () => {
    if (!props.active) return;
    list.current
      ?.querySelector<HTMLElement>(`[data-tab-id="${CSS.escape(props.active)}"]`)
      ?.closest<HTMLElement>("[data-reorder-item]")
      ?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(showOpen, [props.active, props.tabs.length, narrowed]);

  const focusTab = (id: string) =>
    requestAnimationFrame(() =>
      list.current?.querySelector<HTMLElement>(`[data-tab-id="${CSS.escape(id)}"]`)?.focus(),
    );
  const onKeyDown = (event: KeyboardEvent, id: string) => {
    const next = nextTabIndex(
      event.key,
      visible.findIndex((tab) => tab.id === id),
      visible.length,
    );
    if (event.altKey || event.ctrlKey || event.metaKey || next < 0) return;
    event.preventDefault();
    const tab = visible[next]!;
    props.onSelect(tab.id);
    focusTab(tab.id);
  };

  const chip = (group: TabStripGroup, index: number) => {
    const last = entries[index + 1]?.kind !== "tab";
    const name = group.label || "Unnamed group";
    const body = (
      <div
        data-tab-motion={chipId(group.id)}
        data-reorder-item={chipId(group.id)}
        data-reorder-handle={props.onMoveGroup ? "" : undefined}
        data-reorder-preview=""
        className={cn(
          "relative flex h-8 flex-none snap-start items-center rounded-(--ui-control-radius) px-(--ui-control-inset)",
          "data-[reorder-target]:bg-control-active",
        )}
      >
        <Pressable
          aria-expanded={!group.collapsed}
          aria-label={group.collapsed ? `${name}, folded` : name}
          className={cn(
            "flex flex-none items-center justify-center",
            group.label ? "h-6 max-w-36 rounded-(--ui-control-radius) px-(--ui-control-inset)" : "size-3 rounded-full",
          )}
          style={{ backgroundColor: tabGroupTone(group.color), color: "var(--tone-group-ink)" }}
          onClick={() => props.onToggleGroup?.(group.id)}
        >
          {group.label ? (
            <Text size="caption" weight="semibold" className="min-w-0">
              {group.label}
            </Text>
          ) : null}
        </Pressable>
        {group.collapsed ? null : <GroupLine group={group} first last={last} />}
      </div>
    );
    return group.menu ? (
      <ContextMenu key={chipId(group.id)}>
        <ContextMenuTrigger asChild>{body}</ContextMenuTrigger>
        <ContextMenuContent width="sm" aria-label={`${name} actions`}>
          {group.menu}
        </ContextMenuContent>
      </ContextMenu>
    ) : (
      <div key={chipId(group.id)} className="contents">
        {body}
      </div>
    );
  };

  const tabView = (
    tab: TabStripTab,
    group: TabStripGroup | undefined,
    index: number,
    folded = false,
  ) => {
    const selected = tab.id === props.active;
    const closable = Boolean(tab.closeLabel && props.onClose);
    const next = entries[index + 1];
    const last = !(next?.kind === "tab" && next.group?.id === group?.id);
    const body = (
      <div
        data-slot="strip-tab"
        data-selected={selected || undefined}
        data-folded={folded || undefined}
        data-tab-motion={tab.id}
        data-reorder-item={folded ? undefined : tab.id}
        data-reorder-handle={props.onReorder && !folded ? "" : undefined}
        data-reorder-preview=""
        aria-hidden={folded || undefined}
        inert={folded || undefined}
        className={cn(
          tabClass,
          props.compact
            ? "w-auto max-w-44 min-w-0 shrink-0"
            : // Compact tabs take their width from their name, which a size container would ignore.
              cn("@container/tab", tabFloor(tab, selected) === 9 ? "min-w-9" : "min-w-24"),
        )}
        onAuxClick={(event) => {
          if (event.button === 1 && closable) props.onClose?.(tab.id);
        }}
      >
        <div className="relative flex h-full min-w-0 flex-1 items-center overflow-hidden rounded-(--ui-control-radius)">
          {tab.working?.length ? (
            <AgentPulse kind="wash" tones={tab.working.map((worker) => worker.tone ?? "blue")} />
          ) : null}
          <Tooltip content={tabTip(tab)} side="bottom">
            <Pressable
              role="tab"
              aria-selected={selected}
              aria-label={tab.full ?? tab.label}
              tabIndex={selected ? 0 : -1}
              data-tab-id={tab.id}
              className={cn(
                "flex h-full min-w-0 flex-1 items-center gap-(--ui-row-gap) px-(--ui-control-inset)",
                tab.icon && "@max-[4.5rem]/tab:justify-center @max-[4.5rem]/tab:px-0",
              )}
              onPointerDown={(event) => {
                if (
                  event.button === 0 &&
                  !event.metaKey &&
                  !event.ctrlKey &&
                  !event.shiftKey &&
                  !event.altKey &&
                  !selected
                ) {
                  props.onSelect(tab.id);
                }
              }}
              onClick={() => {
                if (!selected) props.onSelect(tab.id);
              }}
              onPointerEnter={() => props.onApproach?.(tab.id)}
              onFocus={() => props.onApproach?.(tab.id)}
              onKeyDown={(event) => onKeyDown(event, tab.id)}
            >
              {tab.icon ? (
                <Text
                  bare
                  aria-hidden="true"
                  tone={selected ? "bright" : "muted"}
                  className="grid size-[var(--ui-tab-icon-slot,var(--ui-icon))] flex-none place-items-center"
                >
                  {tab.icon}
                </Text>
              ) : null}
              <Text
                size="control"
                tone={selected ? "bright" : "muted"}
                className={cn("min-w-0 flex-1 text-left", tab.icon && "@max-[4.5rem]/tab:hidden")}
              >
                {tab.label}
              </Text>
            </Pressable>
          </Tooltip>
          {tab.working?.length ? (
            <span
              aria-hidden="true"
              className="flex flex-none items-center -space-x-1 pr-1 @max-[5rem]/tab:hidden"
            >
              {tab.working.slice(0, 3).map((worker) => (
                <span key={worker.id} className="flex rounded-full ring-2 ring-charcoal-bg">
                  {worker.face}
                </span>
              ))}
            </span>
          ) : null}
          {tab.people?.length ? (
            <span
              aria-hidden="true"
              className="flex flex-none items-center -space-x-1 pr-1 @max-[5rem]/tab:hidden"
            >
              {tab.people.slice(0, 3).map((person) => (
                <span key={person.id} className="flex rounded-full ring-2 ring-charcoal-bg">
                  {person.face}
                </span>
              ))}
              {tab.people.length > 3 ? (
                <Text as="span" bare size="meta" tone="muted" className="pl-1.5">
                  +{tab.people.length - 3}
                </Text>
              ) : null}
            </span>
          ) : null}
          {tab.sound ? (
            <span className="flex flex-none @max-[4rem]/tab:hidden">
              <IconButton
                label={tab.sound.muted ? "Unmute tab" : "Mute tab"}
                tooltipSide="right"
                size="sm"
                data-reorder-ignore=""
                onClick={tab.sound.onToggle}
              >
                {tab.sound.muted ? <VolumeX /> : <Volume2 />}
              </IconButton>
            </span>
          ) : null}
          {closable ? (
            <span
              className={cn(
                "flex flex-none overflow-hidden @max-[5.5rem]/tab:hidden",
                // A compact tab is as wide as what is in it, so its closer keeps its room.
                props.compact ? closerAtRest.kept : closerAtRest.given,
              )}
            >
              <IconButton
                label={tab.closeLabel!}
                data-tab-close=""
                tooltipSide="right"
                size="sm"
                className="mr-1"
                data-reorder-ignore=""
                onClick={() => props.onClose?.(tab.id)}
              >
                <X />
              </IconButton>
            </span>
          ) : null}
        </div>
        {group && !folded ? <GroupLine group={group} first={false} last={last} /> : null}
      </div>
    );
    return tab.menu ? (
      <ContextMenu key={tab.id}>
        <ContextMenuTrigger asChild>{body}</ContextMenuTrigger>
        <ContextMenuContent width="sm" aria-label={`${tab.label} actions`}>
          {tab.menu}
        </ContextMenuContent>
      </ContextMenu>
    ) : (
      <div key={tab.id} className="contents">
        {body}
      </div>
    );
  };

  const bordered = props.bordered !== false;
  const row = (
    <div
      ref={strip}
      data-window-tab-strip={props.windowEdge || undefined}
      className={cn(
        "flex h-(--tab-row) flex-none items-center gap-1",
        props.inline
          ? "min-w-0 flex-1 [--tab-row:var(--ui-header)]"
          : props.windowEdge
            ? "relative z-[var(--stack-above-2)] [--tab-row:var(--ui-window-header)] bg-[var(--misty-window-chrome,var(--misty-theme-workspace))] pt-[var(--pane-seam-top,0px)] pr-[max(var(--pane-seam-right,0px),var(--pane-seam-top,0px))] pl-[max(var(--pane-seam-left,0px),var(--pane-seam-top,0px))]"
            : cn("[--tab-row:var(--ui-header)] pl-(--ui-bar-inset) pr-(--ui-header-inset)", bordered && "border-b"),
      )}
    >
      <SidewaysScroll
        fade
        onOverflowChange={setOverflowing}
        className={cn(
          "flex-[0_1_auto] scroll-px-4 gap-1 self-stretch",
          // Snapping to a wide compact tab's start would cut off the open tab's end.
          !props.compact && "snap-x snap-mandatory",
          // Keep both rounded edges inside the scrollport, even when the
          // pane seam is a fraction taller than the control inset.
          props.windowEdge && "-my-[var(--pane-seam-top,0px)] py-[var(--pane-seam-top,0px)]",
          "[html[data-pointer-dragging=true]_&]:snap-none",
        )}
      >
        {entries.length > 0 ? (
          <div
            {...reorder}
            ref={(element) => {
              list.current = element;
              reorder.ref(element);
            }}
            role="tablist"
            aria-label={props.label}
            className={cn(
              "relative flex items-center gap-1",
              props.compact ? "flex-none" : "min-w-0 flex-[0_1_auto]",
              (!props.after || props.inline) && "snap-end",
            )}
            style={
              props.compact
                ? undefined
                : {
                    minWidth: `calc(${floors} * var(--spacing) + ${Math.max(0, visible.length - 1)} * var(--spacing))`,
                  }
            }
          >
            {entries.map((entry, index) =>
              entry.kind === "group"
                ? chip(entry.group, index)
                : tabView(entry.tab, entry.group, index, entry.folded),
            )}
          </div>
        ) : null}
        {props.after && !props.inline ? (
          <div data-tab-motion={afterTabs} className="flex flex-none snap-end items-center">
            {props.after}
          </div>
        ) : null}
      </SidewaysScroll>
      {props.inline && props.after ? (
        <div data-tab-motion={afterTabs} className="flex flex-none">
          {props.after}
        </div>
      ) : null}
      {overflowing || props.end ? (
        <div data-tab-tools="" className="ml-auto flex flex-none items-center gap-1">
          {overflowing ? (
            <TabSearch
              label={props.label}
              tabs={props.tabs}
              active={props.active}
              onSelect={props.onSelect}
              onClose={props.onClose}
            />
          ) : null}
          {props.end}
        </div>
      ) : null}
    </div>
  );
  return (
    <TabMotion root={strip} ids={shown} onSettled={showOpen}>
      {props.stripMenu ? (
        <ContextMenu>
          <ContextMenuTrigger asChild>{row}</ContextMenuTrigger>
          <ContextMenuContent width="sm" aria-label={`${props.label} actions`}>
            {props.stripMenu}
          </ContextMenuContent>
        </ContextMenu>
      ) : (
        row
      )}
    </TabMotion>
  );
}
