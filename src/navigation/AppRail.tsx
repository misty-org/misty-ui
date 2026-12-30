import * as React from "react";
import {
  ArrowLeft,
  Ellipsis,
  Eye,
  EyeOff,
  GripVertical,
  PanelLeftDashed,
  PanelRightDashed,
  PinOff,
  SlidersHorizontal,
} from "lucide-react";
import { cssLengthPx } from "../lib/ui_scale";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Pressable } from "../controls/Pressable";
import { Switch } from "../controls/Switch";
import { AppRailFrame } from "./rail/AppRailFrame";
import {
  APP_RAIL_GAP_PX,
  APP_RAIL_SLOT_PX,
  APP_RAIL_TRAY_PX,
  appRailSlotCapacity,
  partitionAppRail,
} from "./rail/app_rail_overflow";
import { RailContextMenu } from "./rail/RailContextMenu";
import { ContextMenuContent } from "../overlays/ContextMenu";
import { CountMark } from "../display/CountMark";
import { RowItem } from "../display/RowItem";
import { Text } from "../display/Text";
import { reorderIds, usePointerReorder } from "../hooks/use_pointer_reorder";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../overlays/DropdownMenu";
import {
  MenuCheckItem,
  MenuItem,
  MenuSeparator,
  MenuSubmenu,
} from "../overlays/MenuItem";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../overlays/Popover";

export type AppRailItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  /** A panel toggle, independent of the selected destination. */
  pressed?: boolean;
  shortcut?: string;
  hint?: string;
  count?: number;
  /** Destinations that belong together. The first group stands in the Space's tray when there is one. */
  group?: string;
  /** Direct clicks supply modifier keys. Menu selections have no click context. */
  onSelect: (event?: Pick<MouseEvent, "ctrlKey" | "metaKey">) => void;
};

export type AppRailOption = {
  id: string;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

export type AppRailProps = {
  /** The window edge. Menus and tooltips open toward the workspace. */
  side: "left" | "right";
  /** One mode trigger above the destinations. */
  start?: React.ReactNode;
  /** The open Space's picture. It heads a tray that holds the first group, like a folder. */
  space?: React.ReactNode;
  /** Whether the tray is open. Folded, only the Space's picture shows. */
  spaceOpen?: boolean;
  /** The Space's picture or gradient as a CSS `background-image`. The open tray wears it, blurred. */
  spaceTint?: string;
  /** One settings or account trigger against the bottom edge. */
  end?: React.ReactNode;
  /** Optional lower controls that move into More only at extremely short heights. */
  bottomItems?: readonly AppRailItem[];
  /** Float above workspace content on edge hover and keyboard focus. */
  autoHide?: boolean;
  onAutoHideChange?: (enabled: boolean) => void;
  /** Additional window options at the bottom of More and of the right-click menus. */
  moreOptions?: React.ReactNode;
  /** Toggle options shown in the interactive More / Customize panel and right-click menus. */
  options?: readonly AppRailOption[];
  /** All destinations in default display order, including unpinned ones. */
  items: readonly AppRailItem[];
  /** Optional display order of destination IDs; unlisted items append in default order. */
  order?: readonly string[];
  /** Enables active reordering on the rail and inside the More / Customize panel. */
  onOrderChange?: (next: string[]) => void;
  /** Resets the rail order and pinned items to their defaults. */
  onReset?: () => void;
  /** Always keep the More icon visible so users can customize the rail at any time. */
  alwaysShowMore?: boolean;
  /** IDs to show while space permits. Resizing never changes this preference. */
  pinned: readonly string[];
  onPinnedChange: (next: string[]) => void;
};

function nextAppRailFocusIndex(
  key: string,
  current: number,
  count: number,
): number | null {
  if (count === 0) return null;
  switch (key) {
    case "ArrowDown":
      return (current + 1) % count;
    case "ArrowUp":
      return (current - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}

// Include the caller's composed menu triggers without rewriting children or their refs.
function controls(root: HTMLElement) {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:enabled, a[href], [role="button"]',
    ),
  ).filter(
    (node) =>
      node.getAttribute("aria-disabled") !== "true" && !node.closest("[inert]"),
  );
}

function setTabStop(buttons: HTMLElement[], target: HTMLElement | null) {
  for (const button of buttons) button.tabIndex = button === target ? 0 : -1;
}

// A destination can move focus to its editor. Only restore the trigger when the
// click that dismissed the menu has left focus on the document itself.
function restoreMenuFocus(event: Event, trigger: HTMLElement | null) {
  if (!trigger) return;
  const doc = trigger.ownerDocument;
  const active = doc.activeElement;
  if (active && active !== doc.body && active.isConnected) {
    event.preventDefault();
  }
  doc.defaultView?.requestAnimationFrame(() => {
    if (doc.activeElement === doc.body && trigger.isConnected) {
      trigger.focus({ preventScroll: true });
    }
  });
}

/** Whether an item is the first of its group, with another group before it. */
const startsGroup = (list: readonly AppRailItem[], index: number) =>
  index > 0 && list[index]!.group !== list[index - 1]!.group;

/**
 * A vertical toolbar with evenly spaced controls for the window's destinations. Arrow keys move through both
 * fixed triggers and visible pins. With groups, the first one stands in the Space's tray, which folds like
 * a folder, and the rest follow right under it. Only the account stands at the bottom. More shows only
 * while it holds a destination, one that is hidden or doesn't fit. A right-click on a destination, or on
 * the free room, chooses what the rail shows. The caller owns navigation, pin storage, whether the tray is
 * open and any sidebar behavior.
 */
export function AppRail({
  side,
  start,
  space,
  spaceOpen = true,
  spaceTint,
  end,
  moreOptions,
  options,
  items: rawItems,
  order,
  onOrderChange,
  onReset,
  alwaysShowMore = false,
  pinned,
  onPinnedChange,
  bottomItems = [],
  autoHide = false,
  onAutoHideChange,
}: AppRailProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const more = React.useRef<HTMLButtonElement>(null);
  const lastFocused = React.useRef<HTMLElement | null>(null);
  const hadFocus = React.useRef(false);
  const [slotPx, setSlotPx] = React.useState(APP_RAIL_SLOT_PX);
  const [height, setHeight] = React.useState(Infinity);
  const foot = React.useRef<HTMLDivElement>(null);
  const [footHeight, setFootHeight] = React.useState(0);
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [moreView, setMoreView] = React.useState<"destinations" | "customize">(
    "destinations",
  );
  const [menuTop, setMenuTop] = React.useState<number | null>(null);
  const [offset, setOffset] = React.useState(0);
  const inward = side === "left" ? "right" : "left";
  const railReorderScope = React.useId();
  const panelReorderScope = React.useId();

  const all = React.useMemo(() => {
    if (!order?.length) return rawItems;
    const byId = new Map(rawItems.map((item) => [item.id, item]));
    const placed: AppRailItem[] = [];
    const seen = new Set<string>();
    for (const id of order) {
      const item = byId.get(id);
      if (item && !seen.has(id)) {
        seen.add(id);
        placed.push(item);
      }
    }
    for (const item of rawItems) {
      if (!seen.has(item.id)) placed.push(item);
    }
    return placed;
  }, [rawItems, order]);
  const currentOrder = React.useMemo(() => all.map((item) => item.id), [all]);

  React.useLayoutEffect(() => {
    const rail = root.current!;
    function measure({ width, height }: DOMRectReadOnly) {
      if (width > 0) {
        const pitch = cssLengthPx(
          getComputedStyle(rail).getPropertyValue("--ui-rail-pitch"),
        );
        setSlotPx(Math.min(width, pitch || width));
      }
      if (height > 0) setHeight(height);
    }
    const measureRail = () => measure(rail.getBoundingClientRect());
    measureRail();
    if (typeof ResizeObserver === "undefined") {
      const view = rail.ownerDocument.defaultView;
      view?.addEventListener("resize", measureRail);
      return () => view?.removeEventListener("resize", measureRail);
    }
    const observer = new ResizeObserver(([entry]) =>
      measure(entry.contentRect),
    );
    observer.observe(rail);
    return () => observer.disconnect();
  }, []);

  React.useLayoutEffect(() => {
    const target = foot.current;
    if (!target) return;
    const measure = () => setFootHeight(target.getBoundingClientRect().height);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    return () => observer.disconnect();
  }, [!!end]);

  const interactiveMore = Boolean(onOrderChange || alwaysShowMore);
  const inLowerGroup = (item: AppRailItem) => item.group !== all[0]?.group;
  // What a folded tray holds is neither on the rail nor in More: it is in the tray.
  const folded = !!space && !spaceOpen;
  const items = folded
    ? all.filter((item) => inLowerGroup(item) || !pinned.includes(item.id))
    : all;
  const pinnedItems = items.filter((item) => pinned.includes(item.id));
  // The gap between the groups keeps its height even when a whole group is hidden.
  const parted = all.some(inLowerGroup) || interactiveMore;
  const reserved =
    (end ? Math.max(slotPx, footHeight) : 0) +
    (all.some(inLowerGroup) ? APP_RAIL_GAP_PX : 0) +
    (space ? APP_RAIL_TRAY_PX : 0);
  const capacity = appRailSlotCapacity(height - reserved, slotPx);
  const fixed = Number(!!start) + Number(!!space) + 1;
  // With nothing to hold (and More not pinned on), More gives its slot up.
  const allFit =
    !interactiveMore &&
    pinnedItems.length === items.length &&
    fixed - 1 + items.length + bottomItems.length <= capacity;
  const shownBottom = allFit
    ? bottomItems
    : bottomItems.slice(0, Math.max(0, capacity - fixed));
  // Reserve start, account and More. Here the account may have several
  // controls, already measured separately above, and start is optional.
  const partition = partitionAppRail(
    pinnedItems.length,
    capacity - shownBottom.length + (3 - fixed),
  );
  const visible = allFit
    ? pinnedItems
    : pinnedItems.slice(0, partition.shownDestinations);
  const firstLower = visible.findIndex(inLowerGroup);
  const gapAt = firstLower < 0 ? visible.length : firstLower;
  const inTray = folded
    ? all.filter((item) => !inLowerGroup(item) && pinned.includes(item.id))
    : visible.slice(0, gapAt);
  const hidden = [
    ...items.filter((item) => !visible.includes(item)),
    ...bottomItems.slice(shownBottom.length),
  ];
  // It also stays while its menu is open, so showing the last hidden page doesn't close the menu.
  const showMore = interactiveMore || hidden.length > 0 || moreOpen;
  const compactSlot = Math.max(
    24,
    Math.min(slotPx, (height - reserved) / fixed),
  );
  const togglePin = (id: string, shown: boolean) =>
    onPinnedChange(
      shown
        ? [...new Set([...pinned, id])]
        : pinned.filter((value) => value !== id),
    );
  const moveOrder = (id: string, target: string, after: boolean) => {
    if (!onOrderChange) return;
    onOrderChange(reorderIds(currentOrder, [id], target, after));
  };
  const stepOrder = (id: string, direction: -1 | 1) => {
    if (!onOrderChange) return;
    const index = currentOrder.indexOf(id);
    const target = currentOrder[index + direction];
    if (index >= 0 && target) moveOrder(id, target, direction === 1);
  };
  const railReorder = usePointerReorder<HTMLDivElement>({
    scope: railReorderScope,
    axis: "y",
    getDrag: (id) => {
      const item = all.find((entry) => entry.id === id);
      return item ? { id, label: item.label } : null;
    },
    onDrop: (drag, target, after) => moveOrder(drag.id, target, after),
    onKeyboardMove: (id, direction) => {
      const visibleIds = visible.map((item) => item.id);
      const neighbour = visibleIds[visibleIds.indexOf(id) + direction];
      if (neighbour) moveOrder(id, neighbour, direction === 1);
    },
  });
  const panelReorder = usePointerReorder<HTMLDivElement>({
    scope: panelReorderScope,
    axis: "y",
    getDrag: (id) => {
      const item = all.find((entry) => entry.id === id);
      return item ? { id, label: item.label } : null;
    },
    onDrop: (drag, target, after) => moveOrder(drag.id, target, after),
    onKeyboardMove: (id, direction) => stepOrder(id, direction),
  });
  const menuItems = onAutoHideChange
    ? hidden
    : [...items, ...bottomItems.slice(shownBottom.length)];
  const hiddenActive = hidden.find((item) => item.active);
  const hiddenCount = hidden.reduce((sum, item) => sum + (item.count ?? 0), 0);
  const activePanelView =
    moreView === "customize" || hidden.length === 0
      ? "customize"
      : "destinations";

  const openMorePanel = (view: "destinations" | "customize") => {
    setMoreView(view);
    setMoreOpen(true);
    setOffset(0);
    setMenuTop(more.current?.getBoundingClientRect().top ?? null);
  };

  React.useLayoutEffect(() => {
    const rail = root.current!;
    const buttons = controls(rail);
    const current = buttons.find((button) =>
      button.hasAttribute("aria-current"),
    );
    const last = lastFocused.current;
    if (last && !buttons.includes(last)) {
      const next = more.current ?? current ?? buttons[0] ?? null;
      lastFocused.current = next;
      if (
        hadFocus.current &&
        rail.ownerDocument.activeElement === rail.ownerDocument.body
      ) {
        next?.focus({ preventScroll: true });
      }
    }
    setTabStop(buttons, lastFocused.current ?? current ?? buttons[0] ?? null);
  });

  // Composed account controls follow the same tab stop and arrow navigation.
  // Capture keys before the dropdown trigger handles ArrowDown itself.
  React.useLayoutEffect(() => {
    const rail = root.current!;
    const focus = (event: FocusEvent) => {
      const buttons = controls(rail);
      const target = event.target;
      if (!(target instanceof HTMLElement) || !buttons.includes(target)) return;
      hadFocus.current = true;
      lastFocused.current = target;
      setTabStop(buttons, target);
    };
    const blur = () => {
      hadFocus.current = false;
    };
    const move = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
        return;
      const buttons = controls(rail);
      const index = buttons.indexOf(event.target as HTMLElement);
      if (index < 0) return;
      const next = nextAppRailFocusIndex(event.key, index, buttons.length);
      if (next === null) return;
      event.preventDefault();
      event.stopPropagation();
      buttons[next].focus();
    };
    const observer =
      typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver(() => {
            const buttons = controls(rail);
            setTabStop(
              buttons,
              buttons.find((button) => button === lastFocused.current) ??
                buttons.find((button) => button.hasAttribute("aria-current")) ??
                buttons[0] ??
                null,
            );
          });
    if (foot.current)
      observer?.observe(foot.current, { childList: true, subtree: true });
    rail.addEventListener("focusin", focus, true);
    rail.addEventListener("focusout", blur, true);
    rail.addEventListener("keydown", move, true);
    return () => {
      observer?.disconnect();
      rail.removeEventListener("focusin", focus, true);
      rail.removeEventListener("focusout", blur, true);
      rail.removeEventListener("keydown", move, true);
    };
  }, [!!end]);

  // Keep checkboxes under the pointer when changing a pin moves the More trigger.
  React.useLayoutEffect(() => {
    if (menuTop !== null && more.current) {
      setOffset(menuTop - more.current.getBoundingClientRect().top);
    }
  }, [menuTop, visible.length, start, space]);

  const destination = (item: AppRailItem) => (
    <IconButton
      label={item.label}
      hint={item.hint}
      shortcut={item.shortcut}
      tooltipSide={inward}
      data-app-rail-item={item.id}
      data-active={item.active || item.pressed}
      aria-pressed={item.pressed}
      aria-current={item.active ? "page" : undefined}
      count={item.count}
      onClick={({ ctrlKey, metaKey }) => item.onSelect({ ctrlKey, metaKey })}
    >
      {item.icon}
    </IconButton>
  );
  const contextOptions = (
    <>
      {options?.map((option) => (
        <MenuCheckItem
          key={option.id}
          label={option.label}
          checked={option.checked}
          onCheckedChange={option.onCheckedChange}
        />
      ))}
      {moreOptions}
    </>
  );
  const hasContextOptions = Boolean(moreOptions || options?.length);
  const customizeMenu = (
    <>
      {all.map((item) => (
        <MenuCheckItem
          key={item.id}
          icon={<>{item.icon}</>}
          label={item.label}
          checked={pinned.includes(item.id)}
          onCheckedChange={(checked) => togglePin(item.id, checked)}
        />
      ))}
      {onAutoHideChange && (
        <>
          <MenuSeparator />
          <MenuCheckItem
            icon={side === "left" ? PanelLeftDashed : PanelRightDashed}
            label="Auto-hide rail"
            checked={autoHide}
            onCheckedChange={onAutoHideChange}
          />
        </>
      )}
    </>
  );
  const row = (item: AppRailItem) => (
    <div
      key={item.id}
      data-rail-control={item.id}
      data-reorder-item={onOrderChange && !space ? item.id : undefined}
      data-reorder-handle={onOrderChange && !space ? "" : undefined}
      data-reorder-preview={onOrderChange && !space ? "" : undefined}
    >
      <RailContextMenu trigger={destination(item)}>
        <ContextMenuContent aria-label={item.label + " shortcuts"}>
          <MenuItem
            icon={PinOff}
            label={"Unpin " + item.label}
            onSelect={() => togglePin(item.id, false)}
          />
          <MenuSeparator />
          {interactiveMore ? (
            <MenuItem
              icon={SlidersHorizontal}
              label="Customize navbar…"
              onSelect={() => window.setTimeout(() => openMorePanel("customize"), 0)}
            />
          ) : (
            <MenuSubmenu icon={SlidersHorizontal} label="Customize">
              {customizeMenu}
            </MenuSubmenu>
          )}
          {hasContextOptions && <MenuSeparator />}
          {contextOptions}
        </ContextMenuContent>
      </RailContextMenu>
    </div>
  );
  const gap = parted ? (
    <RailContextMenu trigger={<div aria-hidden data-rail-gap="" />}>
      <ContextMenuContent aria-label="Customize">
        {interactiveMore ? (
          <>
            <MenuItem
              icon={SlidersHorizontal}
              label="Customize navbar…"
              onSelect={() => window.setTimeout(() => openMorePanel("customize"), 0)}
            />
            {onAutoHideChange && (
              <MenuCheckItem
                icon={side === "left" ? PanelLeftDashed : PanelRightDashed}
                label="Auto-hide rail"
                checked={autoHide}
                onCheckedChange={onAutoHideChange}
              />
            )}
          </>
        ) : (
          customizeMenu
        )}
        {hasContextOptions && <MenuSeparator />}
        {contextOptions}
      </ContextMenuContent>
    </RailContextMenu>
  ) : null;

  const panelFooter =
    onAutoHideChange || (options && options.length > 0) ? (
      <div className="flex flex-col gap-0.5 border-t border-charcoal-border p-1.5">
        {onAutoHideChange ? (
          <RowItem hover="control" className="justify-between">
            <span className="flex min-w-0 items-center gap-(--ui-row-gap)">
              {side === "left" ? (
                <PanelLeftDashed aria-hidden className="shrink-0 text-cream-muted" />
              ) : (
                <PanelRightDashed aria-hidden className="shrink-0 text-cream-muted" />
              )}
              <Text size="control">Auto-hide rail</Text>
            </span>
            <Switch
              aria-label="Auto-hide rail"
              checked={autoHide}
              onCheckedChange={onAutoHideChange}
            />
          </RowItem>
        ) : null}
        {options?.map((option) => (
          <RowItem key={option.id} hover="control" className="justify-between">
            <Text size="control" className="min-w-0 flex-1">
              {option.label}
            </Text>
            <Switch
              aria-label={option.label}
              checked={option.checked}
              onCheckedChange={option.onCheckedChange}
            />
          </RowItem>
        ))}
      </div>
    ) : null;

  const moreButton = (
    <IconButton
      ref={more}
      data-app-rail-item="more"
      label={hiddenActive ? `More, ${hiddenActive.label}` : "More"}
      tooltipSide={inward}
      data-active={!!hiddenActive}
      aria-current={hiddenActive ? "page" : undefined}
      count={hiddenCount}
    >
      <Ellipsis aria-hidden="true" />
    </IconButton>
  );

  return (
    <AppRailFrame side={side} autoHide={autoHide}>
      <div
        ref={root}
        role="toolbar"
        aria-label="App navigation"
        aria-orientation="vertical"
        data-slot="app-rail"
        style={{ "--rail-slot": compactSlot + "px" } as React.CSSProperties}
        className="scrollbar-none flex h-full min-h-0 shrink-0 flex-col items-center overflow-y-auto"
      >
        {start && <div data-rail-control="mode">{start}</div>}
        {space ? (
          <>
            <div
              data-rail-tray={spaceOpen && gapAt > 0 ? "open" : "folded"}
              data-tinted={spaceTint ? "" : undefined}
            >
              {spaceTint && (
                <div aria-hidden data-rail-tray-tint="">
                  <div style={{ backgroundImage: spaceTint }} />
                </div>
              )}
              <div data-rail-control="space">{space}</div>
              {/* Its pages stay in place while folded, so the tray can glide both ways. */}
              <div data-rail-tray-pages="" inert={folded} aria-hidden={folded}>
                <div>{inTray.map(row)}</div>
              </div>
            </div>
            {visible.slice(gapAt).map(row)}
          </>
        ) : onOrderChange ? (
          <div
            {...railReorder}
            className="flex w-full shrink-0 flex-col items-center"
          >
            {visible.map(row)}
          </div>
        ) : (
          <>
            {visible.slice(0, gapAt).map(row)}
            {visible.slice(gapAt).map(row)}
          </>
        )}
        {showMore && (
          <div data-rail-control="more">
            {interactiveMore ? (
              <Popover
                modal={false}
                open={moreOpen}
                onOpenChange={(open) => {
                  setMoreOpen(open);
                  if (open) {
                    setMoreView(
                      hidden.length > 0 ? "destinations" : "customize",
                    );
                    setOffset(0);
                    setMenuTop(
                      more.current?.getBoundingClientRect().top ?? null,
                    );
                  } else {
                    setOffset(0);
                    setMenuTop(null);
                  }
                }}
              >
                <PopoverTrigger asChild>{moreButton}</PopoverTrigger>
                <PopoverContent
                  kind="flush"
                  size="sm"
                  side={inward}
                  sideOffset={8}
                  align="start"
                  alignOffset={offset}
                  sticky="always"
                  aria-label={
                    activePanelView === "customize"
                      ? "Customize navbar"
                      : "More destinations"
                  }
                  onCloseAutoFocus={(event) =>
                    restoreMenuFocus(event, more.current)
                  }
                >
                  {activePanelView === "destinations" ? (
                    <div className="flex max-h-(--radix-popover-content-available-height) flex-col">
                      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-charcoal-border px-2 py-1.5">
                        <Text
                          size="control"
                          weight="semibold"
                          tone="bright"
                          className="px-1"
                        >
                          More
                        </Text>
                        <IconButton
                          size="sm"
                          label="Customize"
                          onClick={() => setMoreView("customize")}
                        >
                          <SlidersHorizontal />
                        </IconButton>
                      </div>
                      <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-1.5">
                        {hidden.map((item) => (
                          <RowItem
                            key={item.id}
                            hover="control"
                            selected={item.active || item.pressed}
                          >
                            <Pressable
                              type="button"
                              aria-current={item.active ? "page" : undefined}
                              className="flex min-w-0 flex-1 items-center gap-(--ui-row-gap) self-stretch text-left text-control after:absolute after:inset-0 after:rounded-md after:content-['']"
                              onClick={() => {
                                setMoreOpen(false);
                                item.onSelect();
                              }}
                            >
                              <span
                                aria-hidden
                                className="flex shrink-0 items-center text-cream-muted"
                              >
                                {item.icon}
                              </span>
                              <OverflowFadeText className="min-w-0 flex-1">
                                {item.label}
                              </OverflowFadeText>
                              {item.count ? (
                                <CountMark
                                  count={item.count}
                                  label={`${item.count} unread`}
                                />
                              ) : null}
                            </Pressable>
                          </RowItem>
                        ))}
                      </div>
                      {panelFooter}
                    </div>
                  ) : (
                    <div className="flex max-h-(--radix-popover-content-available-height) flex-col">
                      <div className="flex shrink-0 items-center gap-1 border-b border-charcoal-border px-2 py-1.5">
                        {hidden.length > 0 ? (
                          <IconButton
                            size="sm"
                            label="Back"
                            onClick={() => setMoreView("destinations")}
                          >
                            <ArrowLeft />
                          </IconButton>
                        ) : null}
                        <Text
                          size="control"
                          weight="semibold"
                          tone="bright"
                          className="min-w-0 flex-1 px-1"
                        >
                          Customize navbar
                        </Text>
                        {onReset ? (
                          <Button size="sm" variant="quiet" onClick={onReset}>
                            Reset
                          </Button>
                        ) : null}
                      </div>
                      <Text
                        size="caption"
                        tone="muted"
                        className="shrink-0 px-3 pt-2 pb-1"
                      >
                        Drag to reorder and choose what stays.
                      </Text>
                      <div
                        {...panelReorder}
                        className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-1.5"
                      >
                        {all.map((item) => {
                          const isPinned = pinned.includes(item.id);
                          return (
                            <div key={item.id} data-reorder-item={item.id}>
                              <RowItem
                                hover="control"
                                data-reorder-handle=""
                                data-reorder-preview=""
                                className="cursor-grab active:cursor-grabbing"
                              >
                                <GripVertical
                                  aria-hidden
                                  className="size-(--ui-icon-detail) shrink-0 text-cream-muted opacity-60"
                                />
                                <span
                                  aria-hidden
                                  className={
                                    isPinned
                                      ? "flex shrink-0 items-center text-cream-muted"
                                      : "flex shrink-0 items-center text-cream-muted opacity-55"
                                  }
                                >
                                  {item.icon}
                                </span>
                                <OverflowFadeText
                                  className={
                                    isPinned
                                      ? "min-w-0 flex-1 text-control"
                                      : "min-w-0 flex-1 text-control text-cream-muted opacity-65"
                                  }
                                >
                                  {item.label}
                                </OverflowFadeText>
                                <IconButton
                                  size="sm"
                                  label={
                                    isPinned
                                      ? "Hide " + item.label
                                      : "Show " + item.label
                                  }
                                  data-row-control=""
                                  data-reorder-ignore=""
                                  className={
                                    isPinned
                                      ? "relative text-cream"
                                      : "relative text-cream-muted opacity-55"
                                  }
                                  onClick={() => togglePin(item.id, !isPinned)}
                                >
                                  {isPinned ? <Eye /> : <EyeOff />}
                                </IconButton>
                              </RowItem>
                            </div>
                          );
                        })}
                      </div>
                      {panelFooter}
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            ) : (
              <DropdownMenu
                modal={false}
                onOpenChange={(open) => {
                  setMoreOpen(open);
                  setOffset(0);
                  setMenuTop(
                    open
                      ? (more.current?.getBoundingClientRect().top ?? null)
                      : null,
                  );
                }}
              >
                <DropdownMenuTrigger asChild>{moreButton}</DropdownMenuTrigger>
                <DropdownMenuContent
                  aria-label="All destinations"
                  className="w-52"
                  side={inward}
                  sideOffset={8}
                  align="start"
                  alignOffset={offset}
                  sticky="always"
                  onCloseAutoFocus={(event) =>
                    restoreMenuFocus(event, more.current)
                  }
                >
                  {menuItems.map((item, index) => (
                    <React.Fragment key={item.id}>
                      {startsGroup(menuItems, index) && <MenuSeparator />}
                      <MenuItem
                        icon={<>{item.icon}</>}
                        label={item.label}
                        aria-current={item.active ? "page" : undefined}
                        count={
                          item.count ? (
                            <CountMark
                              count={item.count}
                              label={`${item.count} unread`}
                            />
                          ) : null
                        }
                        onSelect={() => item.onSelect()}
                      />
                    </React.Fragment>
                  ))}
                  {menuItems.length > 0 && <MenuSeparator />}
                  <MenuSubmenu icon={SlidersHorizontal} label="Customize">
                    {customizeMenu}
                  </MenuSubmenu>
                  {hasContextOptions && <MenuSeparator />}
                  {contextOptions}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        )}
        {gap}
        <div className="mt-auto flex shrink-0 flex-col items-center">
          {shownBottom.map((item) => (
            <div key={item.id} data-rail-control={item.id}>
              {destination(item)}
            </div>
          ))}
          {end && (
            <div
              ref={foot}
              data-rail-end=""
              className="grid w-full shrink-0 place-items-center"
            >
              {end}
            </div>
          )}
        </div>
      </div>
    </AppRailFrame>
  );
}
