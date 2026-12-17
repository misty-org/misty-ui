// Adapted from Orca's app rail. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import * as React from "react";
import {
  Ellipsis,
  SlidersHorizontal,
  PanelLeftDashed,
  PanelRightDashed,
  Pin,
  PinOff,
} from "lucide-react";
import { cssLengthPx } from "../lib/ui_scale";
import { IconButton } from "../controls/IconButton";
import { AppRailFrame } from "./rail/AppRailFrame";
import {
  APP_RAIL_SLOT_PX,
  appRailSlotCapacity,
  partitionAppRail,
} from "./rail/app_rail_overflow";
import { RailContextMenu } from "./rail/RailContextMenu";
import { ContextMenuContent } from "../overlays/ContextMenu";
import { CountMark } from "../display/CountMark";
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
  /** Direct clicks supply modifier keys. Menu selections have no click context. */
  onSelect: (event?: Pick<MouseEvent, "ctrlKey" | "metaKey">) => void;
};

export type AppRailProps = {
  /** The window edge. Menus and tooltips open toward the workspace. */
  side: "left" | "right";
  /** One mode trigger above the destinations. */
  start?: React.ReactNode;
  /** Space picker when the sidebar is closed or the terminal fills the page. */
  space?: React.ReactNode;
  /** One settings or account trigger against the bottom edge. */
  end?: React.ReactNode;
  /** Optional lower controls that move into More only at extremely short heights. */
  bottomItems?: readonly AppRailItem[];
  /** Float above workspace content on edge hover and keyboard focus. */
  autoHide?: boolean;
  onAutoHideChange?: (enabled: boolean) => void;
  /** Additional window options at the bottom of More. */
  moreOptions?: React.ReactNode;
  /** All destinations in display order, including unpinned ones. */
  items: readonly AppRailItem[];
  /** Space-scoped social destinations rendered below a divider (with space picker above them). */
  socialItems?: readonly AppRailItem[];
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
  ).filter((node) => node.getAttribute("aria-disabled") !== "true");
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

/**
 * A vertical toolbar with evenly spaced controls for the window's destinations. Arrow keys move through both
 * fixed triggers and visible pins. More lists every destination and keeps Customize open
 * for several changes. The caller owns navigation, pin storage and any sidebar behavior.
 */
export function AppRail({
  side,
  start,
  space,
  end,
  moreOptions,
  items,
  socialItems = [],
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
  const [menuTop, setMenuTop] = React.useState<number | null>(null);
  const [offset, setOffset] = React.useState(0);
  const inward = side === "left" ? "right" : "left";

  React.useLayoutEffect(() => {
    const rail = root.current!;
    function measure({ width, height }: DOMRectReadOnly) {
      if (width > 0) {
        const pitch = cssLengthPx(getComputedStyle(rail).getPropertyValue("--ui-rail-pitch"));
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

  const hasSocial = socialItems.length > 0;
  const reserved = end ? Math.max(slotPx, footHeight) : 0;
  const capacity = appRailSlotCapacity(height - reserved, slotPx);
  const fixed = Number(!!start) + Number(!!space) + 1 + socialItems.length;
  const shownBottom = bottomItems.slice(0, Math.max(0, capacity - fixed));
  const pinnedItems = items.filter((item) => pinned.includes(item.id));
  // Orca reserves start, account and More. Here the account may have several
  // controls, already measured separately above, and start is optional.
  const partition = partitionAppRail(
    pinnedItems.length,
    capacity - shownBottom.length + (3 - fixed),
  );
  const visible = pinnedItems.slice(0, partition.shownDestinations);
  const hidden = [
    ...items.filter((item) => !visible.includes(item)),
    ...bottomItems.slice(shownBottom.length),
  ];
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
  const menuItems = onAutoHideChange
    ? hidden
    : [...items, ...bottomItems.slice(shownBottom.length)];
  const hiddenActive = hidden.find((item) => item.active);
  const hiddenCount = hidden.reduce((sum, item) => sum + (item.count ?? 0), 0);

  React.useLayoutEffect(() => {
    const rail = root.current!;
    const buttons = controls(rail);
    const last = lastFocused.current;
    if (last && !buttons.includes(last)) {
      lastFocused.current = more.current;
      if (
        hadFocus.current &&
        rail.ownerDocument.activeElement === rail.ownerDocument.body
      ) {
        more.current?.focus({ preventScroll: true });
      }
    }
    const current = buttons.find((button) =>
      button.hasAttribute("aria-current"),
    );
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
  const customize = (
    <>
      {items.map((item) => (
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
  const onlyCustomize = !!onAutoHideChange && !hidden.length;
  const [direct, setDirect] = React.useState(false);
  return (
    <AppRailFrame
      side={side}
      autoHide={autoHide}
      onAutoHideChange={onAutoHideChange}
    >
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
        {!hasSocial && space && <div data-rail-control="space">{space}</div>}
        {visible.map((item) => (
          <div key={item.id} data-rail-control={item.id}>
            <RailContextMenu trigger={destination(item)}>
              <ContextMenuContent aria-label={item.label + " shortcuts"}>
                <MenuItem
                  icon={PinOff}
                  label={"Unpin " + item.label}
                  onSelect={() => togglePin(item.id, false)}
                />
                {hidden
                  .filter(
                    (entry) =>
                      items.includes(entry) && !pinned.includes(entry.id),
                  )
                  .map((entry) => (
                    <MenuItem
                      key={entry.id}
                      icon={Pin}
                      label={"Pin " + entry.label}
                      onSelect={() => togglePin(entry.id, true)}
                    />
                  ))}
              </ContextMenuContent>
            </RailContextMenu>
          </div>
        ))}
        <div data-rail-control="more">
          <DropdownMenu
            modal={false}
            onOpenChange={(open) => {
              if (open) setDirect(onlyCustomize);
              setOffset(0);
              setMenuTop(
                open
                  ? (more.current?.getBoundingClientRect().top ?? null)
                  : null,
              );
            }}
          >
            <DropdownMenuTrigger asChild>
              <IconButton
                ref={more}
                data-app-rail-item="more"
                label={
                  onlyCustomize
                    ? "Customize"
                    : hiddenActive
                      ? `More, ${hiddenActive.label}`
                      : "More"
                }
                tooltipSide={inward}
                data-active={!!hiddenActive}
                aria-current={hiddenActive ? "page" : undefined}
                count={hiddenCount}
              >
                <Ellipsis aria-hidden="true" />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              aria-label={direct ? "Customize" : "All destinations"}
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
              {!direct &&
                menuItems.map((item) => (
                  <MenuItem
                    key={item.id}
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
                ))}
              {!direct && menuItems.length > 0 && <MenuSeparator />}
              {direct ? (
                customize
              ) : (
                <MenuSubmenu icon={SlidersHorizontal} label="Customize">
                  {customize}
                </MenuSubmenu>
              )}
              {moreOptions && <MenuSeparator />}
              {moreOptions}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {hasSocial && (
          <div
            data-rail-section="social"
            className="flex w-full shrink-0 flex-col items-center"
          >
            <div
              role="separator"
              aria-orientation="horizontal"
              data-rail-divider=""
              className="my-1 h-px w-6 shrink-0 bg-[var(--rail-edge)]"
            />
            {space && <div data-rail-control="space">{space}</div>}
            {socialItems.map((item) => (
              <div key={item.id} data-rail-control={item.id}>
                {destination(item)}
              </div>
            ))}
          </div>
        )}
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
