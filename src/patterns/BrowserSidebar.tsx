import { Check, Plus, X } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { IconButton } from "../controls/IconButton";
import { Pressable } from "../controls/Pressable";
import { Spinner } from "../feedback/Spinner";
import { cn } from "../class_names";
import { reorderIds, usePointerReorder } from "../hooks/use_pointer_reorder";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { NavList, NavRow, NavRowLabel } from "../navigation/NavRow";
import {
  tabGroupColorName,
  tabGroupColors,
  tabGroupTone,
  type TabGroupColor,
} from "../navigation/TabGroup";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "../overlays/ContextMenu";
import "./browser_sidebar.css";

/** One open web page, as its row in the Browser's sidebar. */
export interface BrowserSidebarTab {
  id: string;
  label: string;
  /** The site's favicon, or a globe while it has none. */
  icon: ReactNode;
  /** The id of the group in `groups` the tab sits in. */
  group?: string;
  loading?: boolean;
  /** The tab's actions as menu rows, on a right-click. */
  menu?: ReactNode;
}

/** Tabs kept together under a name in a color. */
export interface BrowserSidebarGroup {
  id: string;
  label: string;
  color: TabGroupColor;
  collapsed?: boolean;
}

/** A site kept at the top of the sidebar as its icon alone. */
export interface BrowserSidebarFavorite {
  id: string;
  label: string;
  icon: ReactNode;
  current?: boolean;
  menu?: ReactNode;
}

/** Where a dragged tab was let go: before another tab, or at the end when `before` is null. */
export interface BrowserTabPlace {
  before: string | null;
  group?: string;
}

const GROUP = "group:";
const groupStyle = (color: TabGroupColor) =>
  ({ "--browser-group": tabGroupTone(color) }) as CSSProperties;

function WithMenu({ menu, label, children }: { menu?: ReactNode; label: string; children: ReactNode }) {
  if (!menu) return children;
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent width="sm" aria-label={`${label} actions`}>
        {menu}
      </ContextMenuContent>
    </ContextMenu>
  );
}

/**
 * The Browser's sidebar: its head, the address, favorites, the open tabs, and tools at the foot.
 *
 * ```tsx
 * <BrowserSidebarFrame toggle={toggle} travel={buttons} foot={downloads}>
 *   <BrowserSidebarAddress site="github.com" onOpen={search}>{menu}</BrowserSidebarAddress>
 *   <BrowserSidebarFavorites favorites={favorites} onOpen={open} />
 *   <BrowserSidebarTabs tabs={tabs} groups={groups} active={id} {...actions} />
 * </BrowserSidebarFrame>
 * ```
 */
export function BrowserSidebarFrame({
  toggle,
  travel,
  foot,
  children,
  ...props
}: {
  /** Optional button that hides the sidebar when not hosted in the window title bar. */
  toggle?: ReactNode;
  /** Optional back, forward and reload controls when not hosted in the window title bar. */
  travel?: ReactNode;
  foot?: ReactNode;
  children: ReactNode;
  "data-browser-shortcuts"?: string;
}) {
  return (
    <div {...props} data-browser-sidebar="">
      {toggle || travel ? (
        <div data-browser-head="">
          <div>{toggle}</div>
          <div>{travel}</div>
        </div>
      ) : null}
      {children}
      {foot ? <div data-browser-foot="">{foot}</div> : null}
    </div>
  );
}

/**
 * Where the open page lives, by its site alone. Pressing it opens the search panel over it, and
 * the page's own buttons sit inside its end.
 */
export function BrowserSidebarAddress({
  anchorRef,
  site,
  onOpen,
  children,
}: {
  anchorRef?: Ref<HTMLDivElement>;
  /** Empty while no page is open. */
  site: string;
  onOpen(): void;
  /** Site information and the browser menu. */
  children?: ReactNode;
}) {
  return (
    <div
      ref={anchorRef}
      data-browser-address=""
      className={cn(
        "flex h-[calc(var(--ui-control-size)+4px)] min-w-0 flex-none items-center gap-(--ui-row-gap) rounded-(--ui-control-radius) border border-transparent bg-cream/5 pl-2 pr-[5px] transition-colors hover:bg-cream/8",
      )}
    >
      <Pressable
        aria-label={site ? `Address, ${site}` : "Search or enter address"}
        aria-haspopup="dialog"
        data-empty={site ? undefined : ""}
        className="h-full min-w-0 flex-1 text-left text-control text-cream-bright data-[empty]:text-cream-muted"
        onClick={onOpen}
      >
        <OverflowFadeText>{site || "Search or enter URL"}</OverflowFadeText>
      </Pressable>
      {children ? (
        <div data-search-actions="" className="flex shrink-0 items-center">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** The person's favorite sites, four across in one tray. */
export function BrowserSidebarFavorites({
  favorites,
  onOpen,
  onMove,
}: {
  favorites: readonly BrowserSidebarFavorite[];
  onOpen(id: string): void;
  onMove?(ids: string[]): void;
}) {
  const ids = favorites.map((favorite) => favorite.id);
  const reorder = usePointerReorder({
    scope: useId(),
    axis: "x",
    getDrag: (id) => {
      const favorite = favorites.find((item) => item.id === id);
      return onMove && favorite ? { id, label: favorite.label } : null;
    },
    onDrop: (drag, target, after) => onMove?.(reorderIds(ids, [drag.id], target, after)),
    onKeyboardMove: (id, direction) => {
      const target = ids[ids.indexOf(id) + direction];
      if (target) onMove?.(reorderIds(ids, [id], target, direction === 1));
    },
  });
  if (!favorites.length) return null;
  return (
    <div
      {...reorder}
      role="toolbar"
      aria-label="Favorites"
      data-browser-favorites=""
      className="grid flex-none grid-cols-4 gap-1 rounded-md bg-cream/5 p-1"
    >
      {favorites.map((favorite) => (
        <WithMenu key={favorite.id} menu={favorite.menu} label={favorite.label}>
          <div data-reorder-item={favorite.id} data-reorder-handle={onMove ? "" : undefined}>
            <Pressable
              wash="row"
              selected={favorite.current}
              aria-label={favorite.label}
              aria-current={favorite.current ? "page" : undefined}
              data-browser-favorite=""
              className="grid h-(--ui-control-size) w-full place-items-center rounded-md data-[state=open]:bg-row-hover aria-[current=page]:bg-row-active"
              onClick={() => onOpen(favorite.id)}
            >
              {favorite.icon}
            </Pressable>
          </div>
        </WithMenu>
      ))}
    </div>
  );
}

/**
 * The Browser's open pages down its sidebar: New Tab, then groups and the rest. Tabs
 * drag among them, and a group folds its tabs away when its label is pressed.
 */
export function BrowserSidebarTabs({
  tabs,
  groups,
  active,
  onSelect,
  onClose,
  onMove,
  onNew,
  onToggleGroup,
  onEditGroup,
}: {
  tabs: readonly BrowserSidebarTab[];
  groups: readonly BrowserSidebarGroup[];
  active: string | null;
  onSelect(id: string): void;
  onClose(id: string): void;
  onMove(id: string, place: BrowserTabPlace): void;
  onNew(): void;
  onToggleGroup(id: string): void;
  /** A right-click on a group's label. */
  onEditGroup(id: string): void;
}) {
  const list = useRef<HTMLDivElement | null>(null);
  const groupOf = new Map(groups.map((group) => [group.id, group]));
  const groupAt = (id: string | undefined) => tabs.find((tab) => tab.id === id)?.group;
  const order: string[] = [];
  tabs.forEach((tab, index) => {
    const group = tab.group ? groupOf.get(tab.group) : undefined;
    if (group && tabs[index - 1]?.group !== group.id) order.push(GROUP + group.id);
    if (!group?.collapsed) order.push(tab.id);
  });
  const shown = order.filter((id) => !id.startsWith(GROUP));

  const place = (id: string, target: string, after: boolean) => {
    const next = reorderIds(order, [id], target, after);
    const at = next.indexOf(id);
    const before = next[at - 1];
    const opened = before?.startsWith(GROUP) ? before.slice(GROUP.length) : undefined;
    const group =
      opened && !groupOf.get(opened)?.collapsed
        ? opened
        : groupAt(before) && groupAt(before) === groupAt(next[at + 1])
          ? groupAt(before)
          : undefined;
    const following = next
      .slice(at + 1)
      .map((item) =>
        item.startsWith(GROUP) ? tabs.find((tab) => tab.group === item.slice(GROUP.length)) : tabs.find((tab) => tab.id === item),
      )
      .find((tab) => tab && tab.id !== id);
    onMove(id, { before: following?.id ?? null, group });
  };
  const reorder = usePointerReorder({
    scope: useId(),
    axis: "y",
    getDrag: (id) => {
      const tab = tabs.find((item) => item.id === id);
      return tab ? { id, label: tab.label } : null;
    },
    onDwell: (id) => {
      const group = id.startsWith(GROUP) ? groupOf.get(id.slice(GROUP.length)) : undefined;
      if (group?.collapsed) onToggleGroup(group.id);
    },
    onDrop: (drag, target, after) => place(drag.id, target, after),
    onKeyboardMove: (id, direction) => {
      const target = order[order.indexOf(id) + direction];
      if (target) place(id, target, direction === 1);
    },
  });
  const bind = (element: HTMLDivElement | null) => {
    list.current = element;
    reorder.ref(element);
  };

  useEffect(() => {
    if (!active) return;
    list.current
      ?.querySelector<HTMLElement>(`[data-tab-id="${CSS.escape(active)}"]`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [active, tabs.length]);

  const onKeyDown = (event: KeyboardEvent, id: string) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const at = shown.indexOf(id);
    const next =
      event.key === "ArrowDown"
        ? shown[(at + 1) % shown.length]
        : event.key === "ArrowUp"
          ? shown[(at + shown.length - 1) % shown.length]
          : event.key === "Home"
            ? shown[0]
            : event.key === "End"
              ? shown.at(-1)
              : undefined;
    if (!next) return;
    event.preventDefault();
    onSelect(next);
    requestAnimationFrame(() =>
      list.current?.querySelector<HTMLElement>(`[data-tab-id="${CSS.escape(next)}"]`)?.focus(),
    );
  };

  return (
    <NavList
      {...reorder}
      ref={bind}
      role="tablist"
      aria-label="Window tabs"
      aria-orientation="vertical"
      data-browser-tabs=""
      className="flex min-h-0 min-w-0 flex-1 flex-col gap-0.5 overflow-x-hidden overflow-y-auto pb-3"
    >
      <NavRow data-browser-new-tab="" onClick={onNew}>
        <Plus aria-hidden className="size-(--ui-icon) flex-none" />
        <NavRowLabel>New Tab</NavRowLabel>
      </NavRow>
      {tabs.flatMap((tab, index) => {
        const group = tab.group ? groupOf.get(tab.group) : undefined;
        const first = Boolean(group) && tabs[index - 1]?.group !== group?.id;
        const last = Boolean(group) && tabs[index + 1]?.group !== group?.id;
        const selected = tab.id === active;
        const name = group?.label || "Unnamed group";
        return [
          group && first ? (
            <div
              key={GROUP + group.id}
              data-browser-group={group.id}
              data-reorder-item={GROUP + group.id}
              style={groupStyle(group.color)}
            >
              <Pressable
                aria-label={name}
                aria-expanded={!group.collapsed}
                data-unnamed={group.label ? undefined : ""}
                onClick={() => onToggleGroup(group.id)}
                onContextMenu={(event) => {
                  event.preventDefault();
                  onEditGroup(group.id);
                }}
              >
                {group.label ? <OverflowFadeText>{group.label}</OverflowFadeText> : null}
              </Pressable>
            </div>
          ) : null,
          group?.collapsed ? null : (
            <WithMenu key={tab.id} menu={tab.menu} label={tab.label}>
              <div
                data-browser-tab=""
                data-active={selected ? "" : undefined}
                data-member={group ? "" : undefined}
                data-first={first ? "" : undefined}
                data-last={last ? "" : undefined}
                data-reorder-item={tab.id}
                data-reorder-handle=""
                data-reorder-preview=""
                style={group ? groupStyle(group.color) : undefined}
                className="group/browser-tab relative flex min-w-0 flex-none items-center rounded-md"
                onAuxClick={(event) => {
                  if (event.button === 1) onClose(tab.id);
                }}
              >
                <NavRow
                  role="tab"
                  hover="fill"
                  selected={selected}
                  aria-selected={selected}
                  tabIndex={selected || (!active && tab.id === shown[0]) ? 0 : -1}
                  data-tab-id={tab.id}
                  onClick={() => onSelect(tab.id)}
                  onKeyDown={(event) => onKeyDown(event, tab.id)}
                  className={cn(
                    "overflow-hidden",
                    !selected && "group-hover/browser-tab:bg-row-hover",
                  )}
                >
                  <span aria-hidden data-browser-tab-icon="" className="grid size-(--ui-icon) flex-none place-items-center">
                    {tab.loading ? <Spinner size="sm" label={false} /> : tab.icon}
                  </span>
                  <NavRowLabel
                    bright={selected}
                    data-browser-tab-title=""
                    className="min-w-0 flex-1 group-hover/browser-tab:text-[var(--workspace-tab-text)]"
                  >
                    {tab.label}
                  </NavRowLabel>
                </NavRow>
                <span data-browser-tab-close="" data-reorder-ignore="">
                  <IconButton size="sm" label={`Close ${tab.label}`} onClick={() => onClose(tab.id)}>
                    <X />
                  </IconButton>
                </span>
              </div>
            </WithMenu>
          ),
        ];
      })}
    </NavList>
  );
}

/** A row of every tab group color to pick one from, as round swatches. */
export function TabGroupSwatches({
  value,
  onChange,
}: {
  value: TabGroupColor;
  onChange(color: TabGroupColor): void;
}) {
  return (
    <div role="radiogroup" aria-label="Group color" className="flex justify-between">
      {tabGroupColors.map((color) => (
        <Pressable
          key={color}
          role="radio"
          aria-label={tabGroupColorName(color)}
          aria-checked={color === value}
          data-browser-swatch=""
          style={{ backgroundColor: tabGroupTone(color) }}
          onClick={() => onChange(color)}
        >
          {color === value ? <Check aria-hidden /> : null}
        </Pressable>
      ))}
    </div>
  );
}
