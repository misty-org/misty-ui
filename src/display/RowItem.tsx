import type { HTMLAttributes, Ref } from "react";
import { cn } from "../class_names";
import { useTouch } from "../lib/FormFactor";
import { rowShape, rowShapeTwoLine } from "./row_shape";

export type RowItemHover = "none" | "control" | "row";
export type RowItemTone = "default" | "chrome";

export type RowItemProps = HTMLAttributes<HTMLElement> & {
  /** Semantic element for the row container. */
  as?: "div" | "li" | "label";
  /** Allows the row to grow past a single line while keeping the same thin inset and gap. */
  multiline?: boolean;
  /** Optional pointer/focus wash when the row is interactive. */
  hover?: RowItemHover;
  /** Text tone for the row: page default or sidebar chrome. */
  tone?: RowItemTone;
  /** Selected or active row state. */
  selected?: boolean;
  /** Disabled row state. */
  disabled?: boolean;
  /** Adds `group/row relative` for RowTools and RowActions. Defaults to true. */
  group?: boolean;
  /** Marks the row for touch minimum row height on touch form factors. */
  touchRow?: boolean;
  /** Override `data-slot` when a higher-level row primitive wraps RowItem. */
  slotName?: string;
  ref?: Ref<HTMLElement>;
};

/**
 * The single canonical row primitive across Misty. Every list row, sidebar row, activity row,
 * tree row, settings row, person row, computer row, and task row builds on `RowItem` so every
 * page shares the exact same thin inset (`--ui-row-inset`), gap (`--ui-row-gap`), and row height
 * (`--ui-row-height`).
 */
export function RowItem({
  as: Tag = "div",
  multiline = false,
  hover = "none",
  tone = "default",
  selected = false,
  disabled = false,
  group = true,
  touchRow,
  slotName = "row-item",
  className,
  ref,
  ...props
}: RowItemProps) {
  const touch = useTouch();
  const isTouchRow = touchRow ?? (hover !== "none" && touch);
  return (
    <Tag
      ref={ref as Ref<HTMLDivElement & HTMLLIElement & HTMLLabelElement>}
      data-slot={slotName}
      data-row-item=""
      data-touch-row={isTouchRow && touch ? "" : undefined}
      data-selected={selected || undefined}
      data-disabled={disabled || undefined}
      {...props}
      className={cn(
        group && [
          "group/row relative",
          // Hides what a row shows at rest while one of its menus is open. A `group-has-*` on that part
          // instead restyles the whole window on every key typed.
          "has-[[data-state=open]]:[--row-rest:hidden] has-[[data-context-open]]:[--row-rest:hidden]",
        ],
        multiline ? rowShapeTwoLine : rowShape,
        tone === "chrome" && "text-[var(--workspace-tab-muted)]",
        hover !== "none" && "transition-colors",
        hover === "control" && [
          "hover:bg-control-hover has-[:focus-visible]:bg-control-hover",
          "data-[selected]:bg-control-active",
        ],
        hover === "row" && [
          "hover:bg-row-hover has-[:focus-visible]:bg-row-hover",
          "data-[selected]:bg-row-active",
        ],
        disabled && "pointer-events-none opacity-50",
        className,
      )}
    />
  );
}
