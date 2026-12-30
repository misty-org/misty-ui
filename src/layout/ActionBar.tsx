import { MoreHorizontal } from "lucide-react";
import * as React from "react";
import { cn } from "../class_names";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../overlays/DropdownMenu";
import { MenuCheckItem, MenuItem, MenuSeparator, MenuSubmenu } from "../overlays/MenuItem";
import { uiPx } from "../lib/ui_scale";
import { OverflowFadeText } from "./OverflowFadeText";
import { ToolbarDivider } from "./Separator";
import {
  defaultMinWidth,
  gapPx,
  planActionBar,
  samePlan,
  type ActionBarMeasure,
  type ActionBarPlan,
} from "./action_bar_plan";

export { actionBarGiveWayOrder, planActionBar } from "./action_bar_plan";
export type { ActionBarMeasure, ActionBarPlacement, ActionBarPlan } from "./action_bar_plan";

/**
 * An icon given to a shared component: a component such as a Lucide icon (`Folder`), or an element
 * for marks that need props (`<AgentLogo agent="claude" />`). Components get the size from their slot.
 */
export type IconSource =
  | React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>
  | React.ReactElement;

/** Draws an IconSource at the slot's size. Elements are drawn as given. */
export function renderIcon(icon: IconSource | undefined, className?: string): React.ReactNode {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  const Icon = icon;
  return <Icon aria-hidden="true" className={className} />;
}

export type ActionBarSize = "sm" | "md";
export type ActionBarMode = "full" | "icon";

export type ActionBarItem = {
  id: string;
  icon: IconSource;
  label: string;
  /** A key hint shown in the icon's tooltip and in the ⋯ menu, e.g. "⌘K". */
  shortcut?: string;
  onSelect?: () => void;
  /**
   * Draws the item yourself, for controls that aren't a plain button (a model picker, a send
   * button). `full` has room for its label; `icon` is the compact form, one control height wide
   * when it can be. Keep `onSelect` or `menu` set too, so the item still works once it folds.
   */
  render?: (mode: ActionBarMode) => React.ReactNode;
  /** Higher stays longest. Ties give way from the right. */
  priority: number;
  /**
   * The one long name that may shorten (a model, a folder). It keeps its label while the others
   * turn into icons, then fades down to `minWidth`, and folds last in its priority. Only the first
   * shrink item counts.
   */
  shrink?: boolean;
  /** How narrow the shrink item may get, in design pixels on the 4px grid. Default 80 (90px). */
  minWidth?: number;
  /** Rows shown as a submenu when the item has folded into ⋯, e.g. a picker's choices. */
  menu?: React.ReactNode;
  variant?: "primary" | "secondary" | "quiet" | "danger";
  disabled?: boolean;
  /** A toggle that is on. */
  pressed?: boolean;
  /**
   * The group the item belongs to, such as "marks" or "lists": where the group changes between two
   * items the bar sets them a step apart, as a ToolbarDivider would, and the ⋯ menu parts them by a
   * separator once they fold.
   */
  group?: string;
  /** When "always", the item is always placed inside the ⋯ overflow menu. */
  overflow?: "always";
  /**
   * `end` stands the item at the bar's far edge, just before `end`, and it still gives way like any
   * other (a composer's model, beside its send button). Give these last in `items`.
   */
  place?: "end";
};

export type ActionBarProps = {
  /** Accessible name of the toolbar, e.g. "Page actions". */
  label: string;
  size?: ActionBarSize;
  items: ReadonlyArray<ActionBarItem>;
  /** Always shown at the end and never folds, e.g. the composer's send button. */
  end?: React.ReactNode;
  /**
   * `fill` (default) takes the row and pushes `end` to its far edge. `content` is only as wide as
   * the items need, up to the parent's width, so a neighbour that fades (a page title) gives way
   * before the bar does.
   */
  width?: "fill" | "content";
  /** Layout only: margins or placement. */
  className?: string;
};

const startsGroup = (items: ReadonlyArray<ActionBarItem>, index: number) =>
  index > 0 && items[index]!.group !== items[index - 1]!.group;

/** One control height per bar size, which is also an icon button's width. */
const controlPx: Record<ActionBarSize, number> = { sm: 24, md: 32 };

const allFull = (items: ReadonlyArray<ActionBarItem>): ActionBarPlan => ({
  placements: Object.fromEntries(
    items.map((item) => [item.id, item.overflow === "always" ? ("folded" as const) : ("full" as const)]),
  ),
  shrinkWidth: null,
  overflowing: false,
});

const widthOf = (element: Element | null | undefined) =>
  element ? Math.ceil(element.getBoundingClientRect().width) : 0;

/** How many plans the bar may make in a row before it waits a frame to measure again. */
const maxSyncPlans = 8;

function DefaultItem({
  item,
  mode,
  size,
  shrinking,
}: {
  item: ActionBarItem;
  mode: ActionBarMode;
  size: ActionBarSize;
  shrinking: boolean;
}) {
  const variant = item.variant ?? "quiet";
  if (mode === "icon")
    return (
      <IconButton
        label={item.label}
        shortcut={item.shortcut}
        size={size}
        variant={variant}
        disabled={item.disabled}
        aria-pressed={item.pressed}
        onClick={item.onSelect}
      >
        {renderIcon(item.icon)}
      </IconButton>
    );
  return (
    <Button
      size={size}
      variant={variant}
      icon={item.icon}
      disabled={item.disabled}
      aria-pressed={item.pressed}
      className={shrinking ? "min-w-0 max-w-full" : undefined}
      onClick={item.onSelect}
    >
      {shrinking ? <OverflowFadeText full>{item.label}</OverflowFadeText> : item.label}
    </Button>
  );
}

function ItemBody({
  item,
  mode,
  size,
  shrinking,
}: {
  item: ActionBarItem;
  mode: ActionBarMode;
  size: ActionBarSize;
  shrinking: boolean;
}) {
  if (item.render) return <>{item.render(mode)}</>;
  return <DefaultItem item={item} mode={mode} size={size} shrinking={shrinking} />;
}

function FoldedItem({ item }: { item: ActionBarItem }) {
  if (item.menu)
    return (
      <MenuSubmenu icon={item.icon} label={item.label} disabled={item.disabled}>
        {item.menu}
      </MenuSubmenu>
    );
  if (item.pressed !== undefined)
    return (
      <MenuCheckItem
        icon={item.icon}
        label={item.label}
        shortcut={item.shortcut}
        disabled={item.disabled}
        checked={item.pressed}
        closeOnSelect
        onCheckedChange={() => item.onSelect?.()}
      />
    );
  return (
    <MenuItem
      icon={item.icon}
      label={item.label}
      shortcut={item.shortcut}
      disabled={item.disabled}
      danger={item.variant === "danger"}
      onSelect={item.onSelect}
    />
  );
}

const ActionBarMeasureLayer = React.memo(
  function ActionBarMeasureLayer({
    measureRef,
    items,
    size,
  }: {
    measureRef: React.RefObject<HTMLDivElement | null>;
    items: ReadonlyArray<ActionBarItem>;
    size: ActionBarSize;
    signature: string;
  }) {
    return (
      <div
        aria-hidden="true"
        inert
        className="pointer-events-none invisible absolute inset-0 overflow-hidden"
      >
        <div ref={measureRef} className="flex w-max items-center">
          <span data-measure="divider" className="flex shrink-0">
            <ToolbarDivider />
          </span>
          {items.map((item) => (
            <React.Fragment key={item.id}>
              <div data-measure={`${item.id}:full`} className="flex shrink-0 items-center">
                <ItemBody item={item} mode="full" size={size} shrinking={false} />
              </div>
              {item.render ? (
                <div data-measure={`${item.id}:icon`} className="flex shrink-0 items-center">
                  <ItemBody item={item} mode="icon" size={size} shrinking={false} />
                </div>
              ) : null}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  },
  (prev, next) =>
    prev.signature === next.signature &&
    prev.size === next.size &&
    prev.measureRef === next.measureRef,
);

/**
 * The toolbar that gives way instead of wrapping or scrolling. It stays one control high, and
 * when it runs out of room it gives way in a fixed order: labels turn into icons (lowest priority
 * first), then the one `shrink` item fades down to its minimum width, then the lowest priority
 * items fold into a trailing ⋯ menu with the same icons and labels. Every bar of actions in the
 * app is one of these.
 */
export function ActionBar({
  label,
  size = "md",
  items,
  end,
  width = "fill",
  className,
}: ActionBarProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const measureRef = React.useRef<HTMLDivElement>(null);
  const endRef = React.useRef<HTMLDivElement>(null);
  const [plan, setPlan] = React.useState<ActionBarPlan>(() => allFull(items));
  const [naturalWidth, setNaturalWidth] = React.useState<number | null>(null);
  const control = controlPx[size];
  const itemsRef = React.useRef(items);
  const itemKey = items.map((item) => `${item.id}${item.render ? "*" : ""}`).join("\n");
  const planSignature = items
    .map(
      (item) =>
        `${item.id}\0${item.label}\0${item.priority}\0${item.shrink ? 1 : 0}\0${item.minWidth ?? ""}\0${item.overflow ?? ""}\0${item.group ?? ""}\0${item.place ?? ""}\0${item.render ? 1 : 0}`,
    )
    .join("\n");
  const hasEnd = Boolean(end);
  const syncPlans = React.useRef(0);
  const deferred = React.useRef(false);
  const frame = React.useRef(0);
  const measureLater = React.useRef<() => void>(() => {});
  const shownPlan = React.useRef(plan);
  shownPlan.current = plan;
  const shownNatural = React.useRef(naturalWidth);
  shownNatural.current = naturalWidth;
  React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const nextFrame = React.useCallback(() => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      syncPlans.current = 0;
      if (deferred.current) {
        deferred.current = false;
        measureLater.current();
      }
    });
  }, []);

  const measure = React.useCallback(() => {
    const root = rootRef.current;
    const layer = measureRef.current;
    if (!root || !layer) return;
    if (syncPlans.current >= maxSyncPlans) {
      deferred.current = true;
      nextFrame();
      return;
    }
    const current = itemsRef.current;
    const endWidth = widthOf(endRef.current);
    const gap = uiPx(gapPx);
    const measured = new Map<string, number>();
    for (const child of Array.from(layer.children)) {
      const key = child.getAttribute("data-measure");
      if (key) measured.set(key, widthOf(child));
    }
    const divider = measured.get("divider") ?? 0;
    const measures: ActionBarMeasure[] = current.map((item, index) => {
      const step = startsGroup(current, index) ? divider + gap : 0;
      return {
        id: item.id,
        priority: item.priority,
        shrink: item.shrink,
        minWidth: uiPx(item.minWidth ?? defaultMinWidth),
        overflow: item.overflow,
        full: (measured.get(`${item.id}:full`) ?? 0) + step,
        icon: (measured.get(`${item.id}:icon`) ?? control) + step,
      };
    });
    const shrinkId = current.find((item) => item.shrink)?.id;
    const visibleMeasures = measures.filter((item) => item.overflow !== "always");
    const hasAlwaysFolded = visibleMeasures.length < measures.length;
    const naturalCount =
      visibleMeasures.length + (hasAlwaysFolded ? 1 : 0) + (endRef.current ? 1 : 0);
    const natural =
      visibleMeasures.reduce((sum, item) => sum + item.full, 0) +
      (hasAlwaysFolded ? control : 0) +
      endWidth +
      Math.max(0, naturalCount - 1) * gap;
    const rounded = Math.ceil(natural);
    let changed = false;
    if (shownNatural.current !== rounded) {
      shownNatural.current = rounded;
      setNaturalWidth(rounded);
      changed = true;
    }
    const available = root.getBoundingClientRect().width;
    if (available > 0) {
      const next = planActionBar({
        available: Math.round(available) + 1,
        items: measures.map((item) => (item.id === shrinkId ? item : { ...item, shrink: false })),
        more: control,
        end: endWidth,
        gap,
      });
      if (!samePlan(shownPlan.current, next)) {
        shownPlan.current = next;
        setPlan(next);
        changed = true;
      }
    }
    if (changed) {
      syncPlans.current += 1;
      nextFrame();
    }
  }, [control, nextFrame]);
  measureLater.current = measure;

  React.useLayoutEffect(() => {
    itemsRef.current = items;
  });

  React.useLayoutEffect(() => {
    itemsRef.current = items;
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure, planSignature, hasEnd]);

  React.useLayoutEffect(() => {
    const root = rootRef.current;
    const layer = measureRef.current;
    if (!root || !layer) return;
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(() => measure());
    observer.observe(root);
    for (const child of Array.from(layer.children)) observer.observe(child);
    if (endRef.current) observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [measure, itemKey, hasEnd]);

  const shrinkId = items.find((item) => item.shrink)?.id;
  const folded = items.filter((item) => plan.placements[item.id] === "folded");
  const heightClass = size === "sm" ? "h-6" : "h-8";

  const trailing = items.find(
    (item) => item.place === "end" && plan.placements[item.id] !== "folded",
  )?.id;
  const more =
    folded.length > 0 ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label="More" size={size} variant="quiet" className="shrink-0">
            <MoreHorizontal aria-hidden="true" />
          </IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {folded.map((item, index) => (
            <React.Fragment key={item.id}>
              {index > 0 && item.group !== folded[index - 1]!.group ? <MenuSeparator /> : null}
              <FoldedItem item={item} />
            </React.Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null;

  return (
    <div
      ref={rootRef}
      role="toolbar"
      aria-label={label}
      data-slot="action-bar"
      data-size={size}
      className={cn(
        "relative flex min-w-0 shrink items-center gap-1",
        "[&_button[data-slot=button]]:px-2",
        heightClass,
        width === "fill" ? "w-full" : "max-w-full",
        plan.overflowing && "overflow-hidden",
        className,
      )}
      style={width === "content" && naturalWidth !== null ? { width: naturalWidth } : undefined}
    >
      {items.map((item, index) => {
        const placement = plan.placements[item.id] ?? "full";
        if (placement === "folded") return null;
        const shrinking = item.id === shrinkId && plan.shrinkWidth !== null;
        const stepped =
          startsGroup(items, index) &&
          items.slice(0, index).some((before) => plan.placements[before.id] !== "folded");
        return (
          <React.Fragment key={item.id}>
            {item.id === trailing ? more : null}
            {stepped ? <ToolbarDivider /> : null}
            <div
              data-action-bar-item={item.id}
              data-mode={placement}
              className={cn(
                "flex items-center",
                shrinking ? "min-w-0 shrink" : "shrink-0",
                item.id === trailing && "ml-auto",
              )}
              style={
                shrinking ? { width: plan.shrinkWidth!, maxWidth: plan.shrinkWidth! } : undefined
              }
            >
              <ItemBody item={item} mode={placement} size={size} shrinking={shrinking} />
            </div>
          </React.Fragment>
        );
      })}
      {trailing ? null : more}
      {end ? (
        <div
          ref={endRef}
          data-action-bar-end=""
          className={cn("flex shrink-0 items-center gap-2", !trailing && "ml-auto")}
        >
          {end}
        </div>
      ) : null}
      <ActionBarMeasureLayer
        measureRef={measureRef}
        items={items}
        size={size}
        signature={planSignature}
      />
    </div>
  );
}
