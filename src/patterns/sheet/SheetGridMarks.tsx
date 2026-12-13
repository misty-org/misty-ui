import type { CSSProperties, ReactNode } from "react";
import { cn } from "../../class_names";
import { Tooltip } from "../../overlays/Tooltip";

export type SheetSelectionKind = "active" | "range" | "fill" | "found" | "point";

const selectionClass: Record<SheetSelectionKind, string> = {
  active: "border-2 border-cream-bright",
  range: "border border-cream-muted",
  fill: "border border-dashed border-cream",
  found: "bg-tone-amber/25",
  point: "border border-dashed border-cream-bright",
};

/**
 * A mark laid over a spreadsheet's grid, placed absolutely at `box` and never taking the pointer:
 * the active cell's edge (`active`), the edge around a picked range (`range`), the dashed target
 * while the fill handle is dragged (`fill`), a cell matching the find bar's search (`found`), or
 * the range a formula points at while it is typed (`point`). The range's own wash is the cells'
 * `inRange`. Only for a spreadsheet's grid.
 */
export function SheetSelectionBox({ box, kind }: { box: CSSProperties; kind: SheetSelectionKind }) {
  return (
    <div
      data-slot="sheet-selection"
      data-kind={kind}
      aria-hidden="true"
      style={box}
      className={cn("pointer-events-none absolute", selectionClass[kind])}
    />
  );
}

/**
 * The small square at a picked range's bottom-right corner that fills the cells it is dragged
 * over, as every spreadsheet's does. `box` places its middle on the corner.
 */
export function SheetFillHandle({
  box,
  onPointerDown,
}: {
  box: CSSProperties;
  onPointerDown(event: React.PointerEvent<HTMLDivElement>): void;
}) {
  return (
    <div
      data-slot="sheet-fill-handle"
      aria-hidden="true"
      style={box}
      onPointerDown={onPointerDown}
      className="absolute z-[var(--stack-float)] size-2 -translate-x-1/2 -translate-y-1/2 cursor-crosshair border border-pane bg-cream-bright"
    />
  );
}

/**
 * A round knob at one corner of the picked range on a touch screen, dragged to grow the range
 * from the other corner. `box` places its middle on the corner.
 */
export function SheetRangeKnob({
  box,
  onPointerDown,
}: {
  box: CSSProperties;
  onPointerDown(event: React.PointerEvent<HTMLDivElement>): void;
}) {
  return (
    <div
      data-slot="sheet-range-knob"
      aria-hidden="true"
      style={box}
      onPointerDown={onPointerDown}
      className="absolute z-[var(--stack-float)] size-4 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 border-pane bg-cream-bright"
    />
  );
}

/** That a cell has comments: a small mark in its top right corner. `box` is the cell's. */
export function SheetCommentMark({ box }: { box: CSSProperties }) {
  return (
    <div data-slot="sheet-comment-mark" aria-hidden="true" style={box} className="pointer-events-none absolute">
      <span className="absolute top-0 right-0 size-1.5 rounded-bl-sm bg-tone-amber" />
    </div>
  );
}

/**
 * A line across the grid: the edge of the frozen rows or columns (`frozen`), or where dragged
 * rows, columns or sheet tabs will land (`drop`). `box` gives its place and thickness.
 */
export function SheetGridLine({ box, tone }: { box: CSSProperties; tone: "frozen" | "drop" }) {
  return (
    <div
      data-slot="sheet-grid-line"
      aria-hidden="true"
      style={box}
      className={cn(
        "pointer-events-none absolute z-[var(--stack-float)]",
        tone === "drop" ? "bg-cream-bright" : "bg-charcoal-border-strong",
      )}
    />
  );
}

/**
 * The corner where a spreadsheet's column letters meet its row numbers: pressing it picks the
 * whole sheet. It sits on the frame's fill as the headers do.
 */
export function SheetCorner({
  box,
  onPointerDown,
}: {
  box: CSSProperties;
  onPointerDown(event: React.PointerEvent<HTMLDivElement>): void;
}) {
  return (
    <div
      data-slot="sheet-corner"
      role="columnheader"
      aria-label="Select all"
      style={box}
      onPointerDown={onPointerDown}
      className="absolute border-r border-b border-charcoal-border bg-charcoal-sidebar"
    />
  );
}

/**
 * A small control inside a cell or a header of a spreadsheet's grid, at the glyph's size so the
 * row keeps its height: a filter header's funnel (`pressed` while it hides values), or the
 * chevron on a header that shows the hidden rows or columns before it. Its label is its tooltip.
 */
export function SheetCellButton({
  label,
  pressed,
  onClick,
  children,
  className,
}: {
  label: string;
  pressed?: boolean;
  onClick(event: React.MouseEvent<HTMLButtonElement>): void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Tooltip content={label}>
      <button
        type="button"
        data-slot="sheet-cell-button"
        aria-label={label}
        aria-pressed={pressed}
        tabIndex={-1}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={onClick}
        className={cn(
          "inline-grid size-4.5 shrink-0 cursor-pointer place-items-center rounded-sm text-cream-muted outline-none",
          "hover:bg-control-hover hover:text-cream aria-pressed:bg-control-active aria-pressed:text-cream-bright",
          className,
        )}
      >
        {children}
      </button>
    </Tooltip>
  );
}

/** A sheet tab's color, as a small dot after its name. `color` is any CSS color, a document's own. */
export function SheetTabDot({ color }: { color: string }) {
  return (
    <span
      data-slot="sheet-tab-dot"
      aria-hidden="true"
      style={{ backgroundColor: color }}
      className="inline-block size-2 shrink-0 rounded-full"
    />
  );
}
