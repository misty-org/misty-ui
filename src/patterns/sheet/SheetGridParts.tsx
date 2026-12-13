import type { CSSProperties, ReactNode, Ref } from "react";
import { cn } from "../../class_names";

/**
 * One cell of a spreadsheet grid (Sheets), placed absolutely by the grid at `box`: the hairline
 * gridlines on its right and bottom, its text in the control size with its own weight, slant,
 * strikethrough and alignment, cut at its edge unless it wraps. `inRange` washes it as part of a
 * picked range (the active cell itself stays clear, as Google Sheets draws it). Numbers sit at the
 * end unless the cell says otherwise. `borders` draws the cell's own lines in the text color over its
 * gridlines, on the sides it names, as a spreadsheet's borders are; a merged cell is one box over the
 * cells it covers, which the grid leaves out. Only for a spreadsheet's grid; a table of facts is `Table`.
 */
export function SheetCellBox({
  box,
  children,
  bold,
  italic,
  strike,
  align,
  wrap,
  numeric,
  inRange,
  error,
  borders,
}: {
  box: CSSProperties;
  children?: ReactNode;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  align?: "left" | "center" | "right";
  wrap?: boolean;
  numeric?: boolean;
  inRange?: boolean;
  error?: boolean;
  borders?: { top?: boolean; right?: boolean; bottom?: boolean; left?: boolean };
}) {
  const side = align ?? (numeric ? "right" : "left");
  return (
    <div
      data-slot="sheet-cell"
      style={box}
      className={cn(
        "absolute overflow-hidden border-r border-b border-charcoal-border px-1.5 text-control leading-[1.85rem] text-cream",
        wrap ? "break-words whitespace-pre-wrap" : "whitespace-pre",
        bold && "font-semibold",
        italic && "italic",
        strike && "line-through",
        side === "center" ? "text-center" : side === "right" ? "text-right" : "text-left",
        inRange && "bg-control-hover",
        error && "text-danger",
        numeric && "tabular-nums",
        borders?.top && "border-t border-t-cream",
        borders?.left && "border-l border-l-cream",
        borders?.right && "border-r-cream",
        borders?.bottom && "border-b-cream",
      )}
    >
      {children}
    </div>
  );
}

/** A column's letter or a row's number at the grid's edge, on the frame's fill; `lit` while the selection crosses it. */
export function SheetHeaderBox({
  box,
  children,
  lit,
  onPointerDown,
  onContextMenu,
}: {
  box: CSSProperties;
  children: ReactNode;
  lit?: boolean;
  onPointerDown?: (event: React.PointerEvent<HTMLDivElement>) => void;
  onContextMenu?: (event: React.MouseEvent<HTMLDivElement>) => void;
}) {
  return (
    <div
      data-slot="sheet-header"
      role="columnheader"
      style={box}
      onPointerDown={onPointerDown}
      onContextMenu={onContextMenu}
      className={cn(
        "absolute flex items-center justify-center overflow-hidden border-r border-b border-charcoal-border bg-charcoal-sidebar text-caption text-cream-muted select-none tabular-nums",
        lit && "bg-row-active text-cream-bright",
      )}
    >
      {children}
    </div>
  );
}

/** The seam at a column's or row's end that sizes it when dragged; it brightens under the pointer. */
export function SheetResizeSeam({
  box,
  axis,
  onPointerDown,
  onDoubleClick,
}: {
  box: CSSProperties;
  axis: "x" | "y";
  onPointerDown(event: React.PointerEvent<HTMLDivElement>): void;
  onDoubleClick?(): void;
}) {
  return (
    <div
      data-slot="sheet-resize-seam"
      aria-hidden="true"
      style={box}
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      className={cn("absolute z-[var(--stack-float)] hover:bg-cream-muted", axis === "x" ? "cursor-col-resize" : "cursor-row-resize")}
    />
  );
}

/** Typing into a cell: a field that fills the cell exactly, in the cell's own text size, on the page's fill. */
export function SheetCellEditor({
  box,
  value,
  onChange,
  onKeyDown,
  onBlur,
  inputRef,
  label,
}: {
  box: CSSProperties;
  value: string;
  onChange(value: string): void;
  onKeyDown(event: React.KeyboardEvent<HTMLInputElement>): void;
  onBlur(): void;
  inputRef?: Ref<HTMLInputElement>;
  label: string;
}) {
  return (
    <input
      ref={inputRef}
      data-slot="sheet-cell-editor"
      aria-label={label}
      style={box}
      value={value}
      autoComplete="off"
      spellCheck={false}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      className="absolute z-[var(--stack-float)] bg-pane px-1.5 text-control text-cream-bright outline-none hairline-outline"
    />
  );
}

/** Someone else's picked cell: an outline in their tone with their name on a tag above its end. */
export function SheetPeerCell({ box, name, color }: { box: CSSProperties; name: string; color: string }) {
  return (
    <div data-slot="sheet-peer" aria-hidden="true" style={{ ...box, borderColor: color }} className="pointer-events-none absolute border-2">
      <span style={{ backgroundColor: color }} className="absolute -top-4 right-0 rounded-t-sm px-1 text-micro font-semibold text-charcoal-bg">
        {name}
      </span>
    </div>
  );
}
