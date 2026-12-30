import * as React from "react";
import { cn } from "../class_names";
/**
 * One popup language for every dropdown, context menu, select, command list and popover.
 * Primitives compose these; call sites should only set width/height/layout,
 * never surface color, border, radius, shadow, or type size.
 */

/**
 * Flat elevated sheet, with no gray outline, border, or shadow. The card fill separates every
 * popup from the surface behind it, and overlays.css clips contents to the rounded corners.
 */
export const popupSurfaceClass =
  "misty-scrollbar-rounded rounded-(--ui-group-radius) bg-charcoal-card text-cream popup-edge";

/**
 * Fade and a short slide away from the anchor, from literal keyframes in styles.css.
 * Never a scale: scaled text wiggles while it animates in the desktop shell.
 */
export const popupMotionClass = "misty-popup-motion";

/** Padding and row rhythm shared by every list of menu rows. The one column may shrink to the
 * menu's width: a fading label doesn't wrap, so an `auto` column would grow to fit the
 * longest one and push every row's right side (shortcuts, radio bullets) out of view. */
export const menuListClass =
  "grid grid-cols-[minmax(0,1fr)] gap-0.5 p-(--ui-group-inset)";

export const menuContentClass = cn(
  "relative layer-menu max-h-[calc(100dvh-var(--spacing)*8)] w-auto min-w-32",
  "overflow-x-hidden overflow-y-auto data-[state=closed]:overflow-hidden",
  menuListClass,
  popupSurfaceClass,
  popupMotionClass,
);

/**
 * A menu laid out as a card (the profile card): no list padding, so a banner can run edge to edge
 * across its top, and the room of the window rather than a list's height, since it holds a
 * header as well as its rows.
 */
export const menuCardClass = cn(
  "relative layer-menu max-h-[calc(100dvh-var(--spacing)*8)] w-72",
  "overflow-x-hidden overflow-y-auto data-[state=closed]:overflow-hidden",
  popupSurfaceClass,
  "rounded-(--ui-card-radius)",
  popupMotionClass,
);

/**
 * A popover never outgrows the window: no wider or taller than the room Radix measures beside its
 * trigger, scrolling inside instead.
 */
export const popoverContentClass = cn(
  "layer-popover max-w-(--radix-popover-content-available-width)",
  popupSurfaceClass,
  popupMotionClass,
);

/**
 * The popover widths, the same three menus use, so popups across Misty line up. `trigger` matches
 * the field that opens it (a combobox), and never goes under `sm`.
 */
export type PopoverSize = "sm" | "md" | "lg" | "xl" | "trigger";
export const popoverSizeClass: Record<PopoverSize, string> = {
  sm: "w-64",
  md: "w-72",
  lg: "w-80",
  xl: "w-96",
  trigger: "w-(--radix-popover-trigger-width) min-w-64",
};

/**
 * What a popover holds, which sets its padding and rhythm:
 * - `panel`: a header (title and close), a line or a few controls, actions at the end. Every
 *   one is `--ui-popup-inset` in on all sides, and what it holds adds no outer padding of its own.
 *   Its one column may shrink to the popover's width, as a menu's does, so a long label fades
 *   instead of running past the edge.
 * - `list`: menu-like rows, 4.5px in, scrolling past the menu height.
 * - `flush`: edge to edge, for a picker (its search is the top row) or content that draws its own
 *   rows, such as an upload list.
 */
export type PopoverKind = "panel" | "list" | "flush";
export const popoverKindClass: Record<PopoverKind, string> = {
  panel: cn(
    "grid grid-cols-[minmax(0,1fr)] gap-1 overflow-y-auto p-(--ui-popup-inset)",
    "max-h-[min(--spacing(144),var(--radix-popover-content-available-height))]",
  ),
  list: cn(menuListClass, "max-h-(--radix-popover-content-available-height) overflow-y-auto"),
  flush: cn(
    "flex flex-col overflow-hidden p-0",
    "max-h-[min(--spacing(112),var(--radix-popover-content-available-height))]",
  ),
};

/** A picker's search, the popover's top row with a line under it (CommandInput, PickerSearch). */
export const pickerSearchRowClass =
  "flex h-8 shrink-0 items-center gap-2 border-b border-charcoal-border px-2 last:border-b-0";
export const pickerSearchInputClass = cn(
  "h-full w-full min-w-0 bg-transparent text-control text-cream outline-none",
  "placeholder:text-cream-muted disabled:cursor-not-allowed disabled:opacity-50",
);

/**
 * Desktop menu rows pair a seven-step target with a compact icon and the standard control label.
 * Radix menus and cmdk mark state with different attributes, so each adds its own.
 */
export const menuRowClass = cn(
  "relative flex min-h-(--ui-row-height) w-full cursor-pointer select-none items-center",
  "gap-(--ui-row-gap) rounded-(--ui-row-radius) px-(--ui-row-inset) py-1 text-left text-control text-cream outline-none",
  "transition-colors [&_svg]:pointer-events-none [&_svg]:shrink-0",
  "[&>svg.lucide:not([class*='size-'])]:size-(--ui-icon-compact)",
  "data-[variant=danger]:text-danger",
);

const menuRowOnGroupClass = cn(
  "[[data-slot=row-group]_&]:hover:bg-control-active [[data-slot=row-group]_&]:focus:bg-control-active",
  "[[data-slot=row-group]_&]:focus-visible:bg-control-active",
  "[[data-slot=row-group]_&]:data-highlighted:bg-control-active",
  "[[data-slot=row-group]_&]:data-[state=open]:bg-control-active",
  "[[data-slot=row-group]_&]:aria-pressed:bg-control-active",
  "[[data-slot=row-group]_&:not([data-variant=danger])]:hover:text-cream-bright",
  "[[data-slot=row-group]_&:not([data-variant=danger])]:focus:text-cream-bright",
  "[[data-slot=row-group]_&:not([data-variant=danger])]:data-highlighted:text-cream-bright",
  "[[data-slot=row-group]_&:not([data-variant=danger])]:data-[state=open]:text-cream-bright",
);

/** A menu row. Also used for plain buttons inside popovers that act as menus. */
export const menuItemClass = cn(
  menuRowClass,
  "hover:bg-charcoal-hover focus:bg-charcoal-hover",
  "focus-visible:bg-charcoal-hover data-highlighted:bg-charcoal-hover",
  "data-[state=open]:bg-charcoal-hover aria-pressed:bg-charcoal-hover",
  "aria-pressed:text-cream-bright disabled:pointer-events-none",
  "disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50",
  menuRowOnGroupClass,
);

/**
 * A disabled row that explains itself keeps its pointer events, so hovering it can show why.
 * Radix still refuses to select it.
 */
export const menuItemExplainedClass =
  "data-disabled:pointer-events-auto data-disabled:cursor-not-allowed";

/** A row with a radio bullet pinned to the right edge. */
export const menuIndicatorItemClass = `${menuItemClass} pr-8`;
export const menuIndicatorClass =
  "pointer-events-none absolute right-2.5 flex size-4 items-center justify-center";

/** The same leading glyph in menus, command palettes and select options. */
export const menuIconClass = "size-(--ui-icon-compact) shrink-0";
/** A row's label (an OverflowFadeText): it takes the row's free width and fades at its end. */
export const menuLabelTextClass = "min-w-0 flex-1";

export const menuSeparatorClass = "-mx-1 h-px bg-charcoal-border";
export const menuShortcutClass = "ml-auto shrink-0 pl-2 text-meta tracking-widest text-cream-muted";

/** Standard menu widths: each sets a floor while letting wider rows expand cleanly up to a cap. */
export type MenuWidth = "sm" | "md" | "lg" | "xl";
export const menuWidthClass: Record<MenuWidth, string> = {
  sm: "min-w-48 [--menu-max-w:--spacing(72)]",
  md: "min-w-56 [--menu-max-w:--spacing(80)]",
  lg: "min-w-64 [--menu-max-w:--spacing(88)]",
  xl: "min-w-72 [--menu-max-w:--spacing(96)]",
};

/**
 * Which kind of menu the rows are inside. DropdownMenuContent and ContextMenuContent set it, so
 * one tree of MenuItems renders as dropdown rows or right-click rows without knowing which; on a
 * touch screen both set `sheet`, and the same rows draw in an action sheet.
 */
export type MenuKind = "dropdown" | "context" | "sheet";
export const MenuKindContext = React.createContext<MenuKind>("dropdown");
export const useMenuKind = () => React.useContext(MenuKindContext);
