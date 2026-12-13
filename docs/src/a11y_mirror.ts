// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The off-screen structural mirror of the document (docs/67 row 9).
//
// Extracted from `main.js` (`109` HF-085): it is a self-contained projection of
// one engine call into one element, it shares no state with the rest of the
// editor beyond the caret's block, and it is the OTHER windowed view of a large
// document — the page band windows what is painted (`docs/113` §8.6), this
// windows what is read aloud. Keeping the two windows in two modules keeps
// either one legible.
import type { WasmDocument } from "../pkg/casual_doc_wasm";
import { commit, currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

export interface A11yCellSelection {
  firstRow: number;
  lastRow: number;
  firstColumn: number;
  lastColumn: number;
}

export interface A11yCheckboxNode {
  checked?: unknown;
  name?: unknown;
  node?: unknown;
}

export interface A11yTableCell {
  text?: unknown;
  checkboxes?: unknown;
  blocks?: unknown;
  gridColumn?: unknown;
  colSpan?: number;
  rowSpan?: number;
}

export interface A11yBlockNode extends A11yCheckboxNode {
  kind?: unknown;
  level?: unknown;
  ordered?: unknown;
  text?: unknown;
  alt?: unknown;
  headerRows?: unknown;
  rowHeaderColumn?: unknown;
  caption?: unknown;
  description?: unknown;
  rows?: unknown;
}

export type A11yToggleCheckbox = (node: string) => void;

/**
 * Rebuilds the read-only, off-screen structural mirror of the document from the
 * engine's `accessibilityTree()` projection so a screen reader can read the
 * canvas (which paints pixels only, exposing no structure). Headings become
 * `h1`–`h6` (levels 7–9 clamp to `h6`), list items group into `ul`/`ol`,
 * tables become real `table`/`tr`/`td` (a nested table a real `table` inside
 * its cell), form checkboxes become
 * `role="checkbox"` with an `aria-checked` state and a name (`docs/120`), and
 * everything else is a `p`. This is never an editing surface — the model stays
 * the source of truth (docs/67 Open Risks). Rebuilt on the same coalesced
 * content-change frame as the outline.
 */
/** How many top-level blocks the accessibility mirror projects at once.
 *
 *  Large enough that an ordinary document (sample.docx is 433 blocks) is still
 *  mirrored whole, small enough that a million-block document costs the same as
 *  a small one. */
const A11Y_WINDOW_BLOCKS = 600;

/** Per document: where the current mirror window starts, so it stays put when
 *  there is no caret to anchor it to (a freshly opened document); the control a
 *  reader just ticked from the mirror, by node id, until the rebuild its own edit
 *  triggers puts focus back on it; and the toggle the mirror's checkboxes run. */
export const a11yMirrorLocal = defineLocal("a11yMirror", () => ({
  windowStart: 0,
  pendingCheckboxFocus: "",
  onToggle: null as A11yToggleCheckbox | null,
}));

/** One form checkbox as the mirror shows it. `node` is "" when it is not operable here. */
export interface A11yMirrorBox {
  checked: boolean;
  label: string;
  node: string;
}

/** One cell of a projected table. */
export interface A11yMirrorCell {
  heads: boolean;
  scope: "col" | "row" | null;
  role: string | null;
  selected: boolean | null;
  text: string | null;
  blocks: A11yMirrorCellBlock[] | null;
  colSpan: number | null;
  rowSpan: number | null;
  boxes: A11yMirrorBox[];
}

export type A11yMirrorCellBlock = { kind: "table"; table: A11yMirrorTable } | { kind: "p"; text: string };

export interface A11yMirrorRow {
  cells: A11yMirrorCell[];
}

export interface A11yMirrorTable {
  grid: boolean;
  caption: string | null;
  description: string | null;
  head: A11yMirrorRow[];
  body: A11yMirrorRow[];
}

export interface A11yMirrorList {
  ordered: boolean;
  items: A11yMirrorListItem[];
}

export interface A11yMirrorListItem {
  text: string | null;
  lists: A11yMirrorList[];
}

/** One top-level node of the mirror. */
export type A11yMirrorNode =
  | { kind: "p"; text: string; note: boolean }
  | { kind: "heading"; level: number; text: string }
  | { kind: "image"; alt: string }
  | { kind: "checkbox"; box: A11yMirrorBox }
  | { kind: "list"; list: A11yMirrorList }
  | { kind: "table"; table: A11yMirrorTable };

/** What `#a11yDocument` renders. */
export const a11yMirrorSlice = defineSlice("a11yMirror", () => ({ nodes: [] as readonly A11yMirrorNode[] }));

/** What a form checkbox is announced as when the DOCUMENT gives it no name.
 *
 *  An operable control with no accessible name is a WCAG 4.1.2 failure, so the
 *  projection can never leave one unnamed — but it must not invent a specific
 *  name either, because a wrong name is worse than a generic one (`docs/120`
 *  §5). The engine reports the name the document supports and omits it when
 *  there is none; this is the floor. */
const UNNAMED_CHECKBOX = "Check box";

/**
 * Appends one form checkbox to `parent`.
 *
 * `role="checkbox"` plus `aria-checked` is the ARIA 1.2 checkbox contract, and
 * both are required: the control's document content is a PRIVATE-USE code
 * point (`U+F0A3` / `U+F052` in Wingdings 2 on the owner's form), which a
 * screen reader reads as nothing at all, so without this the eight controls on
 * that form were silence. `aria-checked` is written as the string `"true"` /
 * `"false"` the specification requires, and it is re-derived from the model on
 * every rebuild, so ticking the box on the canvas moves what is announced.
 *
 * With `onToggle`, the control is operable here, as it is on the canvas
 * (`109` HF-178). A screen reader in browse mode activates it with a click,
 * and once it has focus Space ticks it, which is the ARIA checkbox pattern.
 * Both run `onToggle(node)`, which is the same gated engine command a click
 * on the page runs, so Viewing refuses it and Suggesting tracks it. This is
 * not a hidden DOM editor (`docs/67`): nothing here changes text, and the
 * document changes only through the engine.
 *
 * `tabindex="-1"` makes the control focusable without adding a Tab stop: the
 * mirror is off-screen, and a sighted keyboard user must not tab into a
 * control they cannot see. The edit rebuilds the mirror and replaces this
 * element, so the node id is remembered and the rebuild puts focus back on
 * the new element. The reader keeps their place, and hears the new state.
 */
function checkboxOf(node: A11yCheckboxNode, onToggle: A11yToggleCheckbox | null): A11yMirrorBox {
  const name = typeof node.name === "string" ? node.name.trim() : "";
  const control = typeof node.node === "string" ? node.node : "";
  return {
    checked: node.checked === true,
    label: name || UNNAMED_CHECKBOX,
    node: typeof onToggle === "function" && control !== "" ? control : "",
  };
}

/** A click on an operable mirror checkbox, or Space while it has focus. */
export function activateMirrorCheckbox(scope: DocsScope, control: string, event: Event): void {
  event.preventDefault();
  event.stopPropagation();
  const local = a11yMirrorLocal(scope);
  local.pendingCheckboxFocus = control;
  local.onToggle?.(control);
}

/**
 * One projected table as a `<table>`, nested tables inside its cells included.
 *
 * `selected` is the cell rectangle to expose as an ARIA grid selection, or
 * `null`. Recursion is bounded by the engine, which stops projecting nested
 * tables as blocks at its own nesting limit (`MAX_A11Y_NESTING`).
 */
function buildTable(
  node: A11yBlockNode,
  selected: A11yCellSelection | null,
  onToggleCheckbox: A11yToggleCheckbox | null,
): A11yMirrorTable {
  // A cell selection turns THIS table into an ARIA grid for as long as it
  // lasts. `aria-selected` is only meaningful on a `gridcell`, so the roles
  // and the selection state are one decision, not two — and a table with no
  // selection keeps its plain `<table>` semantics, which is what a reader
  // wants for reading rather than for selecting.
  // A table's header geometry is what lets a reader say "Revenue, Q3" while
  // moving through cells instead of reading a bare grid of numbers. The
  // engine now reports which rows are headers (`w:tblHeader`, `cnfStyle`, or
  // `tblLook`) and whether the first column heads its row.
  const headerRows = new Set(
    (Array.isArray(node.headerRows) ? (node.headerRows as unknown[]) : []).map(Number),
  );
  const rowHeaderColumn = node.rowHeaderColumn === true;
  const table: A11yMirrorTable = {
    grid: Boolean(selected),
    caption: typeof node.caption === "string" && node.caption.trim() ? node.caption : null,
    description: typeof node.description === "string" && node.description.trim() ? node.description : null,
    head: [],
    body: [],
  };
  const rows: unknown[] = Array.isArray(node.rows) ? (node.rows as unknown[]) : [];
  for (const [index, row] of rows.entries()) {
    const tr: A11yMirrorRow = { cells: [] };
    const isHeaderRow = headerRows.has(index);
    for (const [column, rawCell] of (Array.isArray(row) ? (row as (string | A11yTableCell | null | undefined)[]) : []).entries()) {
      const cell: A11yTableCell | null | undefined = typeof rawCell === "string" ? undefined : rawCell;
      // A header ROW heads its column; a header COLUMN heads its row.
      const heads = isHeaderRow || (rowHeaderColumn && column === 0);
      const el: A11yMirrorCell = {
        heads,
        scope: heads ? (isHeaderRow ? "col" : "row") : null,
        role: null,
        selected: null,
        text: null,
        blocks: null,
        colSpan: null,
        rowSpan: null,
        boxes: [],
      };
      if (selected) {
        el.role = heads ? (isHeaderRow ? "columnheader" : "rowheader") : "gridcell";
        // Measured in GRID columns, as the rectangle is (`docs/171`): a cell's
        // index in the row is its grid column only until something spans.
        const gridColumn = Number.isInteger(cell?.gridColumn) ? (cell?.gridColumn as number) : column;
        const inside =
          index >= selected.firstRow &&
          index <= selected.lastRow &&
          gridColumn >= selected.firstColumn &&
          gridColumn + (cell?.colSpan ?? 1) - 1 <= selected.lastColumn;
        el.selected = inside;
      }
      // A cell is `{ text, checkboxes, blocks? }`: a form puts its controls in
      // cells, and a string can carry a control's glyph but not its role,
      // its state or its name. Older payloads sent a bare string.
      const blocks: (A11yBlockNode | null | undefined)[] = Array.isArray(cell?.blocks)
        ? (cell?.blocks as (A11yBlockNode | null | undefined)[])
        : [];
      if (blocks.length > 0) {
        // The cell holds a nested table (`HF-416`): its content arrives as
        // blocks, so the inner grid is a real `<table>` inside this cell and
        // a screen reader announces it as one, instead of reading "Outer
        // Nested A Nested B" as a single run of text. A nested table never
        // carries the caret's cell selection: that rectangle is the outer
        // table's, in the outer table's grid.
        el.blocks = blocks.map((block): A11yMirrorCellBlock =>
          block?.kind === "table"
            ? { kind: "table", table: buildTable(block, null, onToggleCheckbox) }
            : { kind: "p", text: String(block?.text ?? "") });
      } else {
        el.text = String((typeof rawCell === "string" ? rawCell : cell?.text) ?? "");
      }
      // A merged cell is ONE cell to a reader, over the grid cells it covers
      // (`docs/171`); the engine already left out the continuations it covers.
      if (cell?.colSpan !== undefined && cell.colSpan > 1) el.colSpan = cell.colSpan;
      if (cell?.rowSpan !== undefined && cell.rowSpan > 1) el.rowSpan = cell.rowSpan;
      for (const box of Array.isArray(cell?.checkboxes) ? (cell?.checkboxes as A11yCheckboxNode[]) : []) {
        el.boxes.push(checkboxOf(box, onToggleCheckbox));
      }
      tr.cells.push(el);
    }
    (isHeaderRow ? table.head : table.body).push(tr);
  }
  return table;
}

/**
 * Rebuilds the off-screen accessibility mirror.
 *
 * `cellSelection` is the table CELL RECTANGLE currently selected, as
 * `{firstRow, lastRow, firstColumn, lastColumn}`, or `null`. It is expressed on
 * the mirror rather than only announced because a fill on a canvas says nothing
 * to a screen reader: the caller's live-region sentence tells you the selection
 * CHANGED, and this tells you what is in it when you walk back over the table.
 *
 * The table it applies to is the caret's own top-level block — `blockIndexOf`
 * returns the body block CONTAINING a node, so for a paragraph inside a cell it
 * is the table's index.
 *
 * It is matched by **node id**, from the projection's `nodes` array, and not by
 * index arithmetic over `blocks`. The arithmetic was wrong in two ways and only
 * one of them is new: a single paragraph can project SEVERAL nodes (its text
 * plus one per drawing it holds), so `blocks` was never index-aligned with the
 * document's top-level blocks; and since ADR-049 the projection also omits the
 * blocks inside a collapsed heading's range, which shifts everything after a
 * fold. `nodes[i]` names the top-level block that produced `blocks[i]`, so the
 * caret's table is the entry whose owner is the caret's block and no arithmetic
 * is involved.
 *
 * FOLDING: the mirror is filtered by the same `FoldSet` the layout is, and the
 * filtering happens in the ENGINE. That is not a shortcut — it is the only place
 * it can happen: `A11yBlockJson` carries `kind`/`level`/`text` and no node id,
 * so nothing here could tell which projected heading was collapsed, and matching
 * by level-plus-text is guesswork. A folded range is therefore absent from what
 * a screen reader reads for exactly as long as it is absent from the canvas,
 * which is the point — an unfiltered mirror makes the fold a lie to the one
 * reader who cannot check it.
 */
export function renderAccessibilityMirror(
  doc: WasmDocument | null | undefined,
  focusNode: string | null | undefined,
  cellSelection: A11yCellSelection | null = null,
  onToggleCheckbox: A11yToggleCheckbox | null = null,
  scope: DocsScope = currentScope(),
): void {
  const a11yDocument = elementOf(scope, "a11yDocument");
  if (!a11yDocument) return;
  const local = a11yMirrorLocal(scope);
  local.onToggle = onToggleCheckbox;
  // The control that should hold focus once this rebuild is done: the one a
  // reader just ticked here, or the one focus is already on.
  const active = document.activeElement;
  const refocus =
    local.pendingCheckboxFocus ||
    (active instanceof HTMLElement && a11yDocument.contains(active) ? (active.dataset.node ?? "") : "");
  local.pendingCheckboxFocus = "";
  if (!doc) {
    a11yMirrorSlice.set(scope, { nodes: [] });
    return;
  }
  // A WINDOW of the document, not all of it. The mirror used to project every
  // block: for a 16,000-paragraph document that was 16,384 DOM nodes and 87% of
  // the time to open it (6.9 s of 7.9 s), and a 65,000-paragraph one exhausted
  // wasm32 memory and killed the tab — the whole document was serialized to
  // JSON, marshalled, parsed and materialized (docs/104 HF-158). Page canvases
  // were virtualized for exactly this reason; this never was.
  //
  // The window follows the caret, so assistive technology reads the part of the
  // document being edited, and the engine only projects those blocks.
  let nodes: A11yBlockNode[] = [];
  /** `owners[i]` is the top-level block that produced `nodes[i]`. Parallel to
   *  `nodes` by the engine's own contract, and the only way anything here can
   *  tell which projected node belongs to which block. */
  let owners: unknown[] = [];
  let total = 0;
  let windowStart = 0;
  let caretBlock = -1;
  /** The caret's own top-level block id, so its table is found by identity. */
  let caretOwner = "";
  try {
    caretBlock = focusNode ? doc.blockIndexOf(focusNode) : -1;
    const anchor = caretBlock >= 0 ? caretBlock : local.windowStart;
    windowStart = Math.max(0, anchor - Math.floor(A11Y_WINDOW_BLOCKS / 2));
    const payload = JSON.parse(doc.accessibilityTreeWindow(windowStart, A11Y_WINDOW_BLOCKS)) as {
      total?: unknown;
      start?: unknown;
      blocks?: unknown;
      nodes?: unknown;
    };
    total = Number(payload.total) || 0;
    windowStart = Number(payload.start) || 0;
    nodes = Array.isArray(payload.blocks) ? (payload.blocks as A11yBlockNode[]) : [];
    owners = Array.isArray(payload.nodes) ? (payload.nodes as unknown[]) : [];
    local.windowStart = windowStart;
    // The caret's block, by ID. `blockIndexOf` gives the INDEX, which is what
    // the fold filter invalidates, so the id comes from the engine's own
    // `blockNodeOf` and is compared against the owners the projection reports.
    caretOwner = focusNode ? String(doc.blockNodeOf(focusNode) || "") : "";
  } catch {
    nodes = [];
    owners = [];
  }
  const frag: A11yMirrorNode[] = [];
  // A list is a STACK of open lists, one per depth, because screen readers
  // announce nesting from the lists they are given: a level-1 item has to sit in
  // a list inside the level-0 item above it. Emitting every item as a sibling —
  // which this did before `level` reached the projection — told assistive
  // technology that an indented list was flat, even though the engine tracks the
  // depth correctly and Tab really does demote into it.
  let listStack: { el: A11yMirrorList; ordered: boolean }[] = []; // [{ el, ordered }], innermost last
  const flushList = () => {
    if (listStack.length > 0) {
      frag.push({ kind: "list", list: listStack[0].el });
      listStack = [];
    }
  };
  // The projected node the caret's table is, by owner id. `-1` when the caret
  // is not in the window, is not in a table, or sits inside a folded range (it
  // cannot: a fold projects its content to a single boundary position, so the
  // caret is never inside what the eye cannot see).
  const caretIndex = caretOwner === "" ? -1 : owners.indexOf(caretOwner);
  for (const [blockIndex, node] of (Array.isArray(nodes) ? nodes : []).entries()) {
    if (node.kind === "listItem") {
      const depth = Math.max(0, Number(node.level) || 0);
      const ordered = !!node.ordered;
      // Leaving a level closes every list below it; switching between ordered and
      // unordered at the same depth starts a new list, as it always did.
      if (listStack.length > depth + 1) listStack.length = depth + 1;
      if (listStack.length > 0 && listStack[listStack.length - 1].ordered !== ordered) {
        listStack.length -= 1;
      }
      // Entering a deeper level nests the new list inside the last item of the
      // level above; a gap in depth (level 2 with no level 1) is filled so the
      // markup stays well formed rather than dropping the item.
      while (listStack.length < depth + 1) {
        const el: A11yMirrorList = { ordered, items: [] };
        const parent = listStack[listStack.length - 1];
        if (parent) {
          let host = parent.el.items[parent.el.items.length - 1];
          if (!host) {
            host = { text: null, lists: [] };
            parent.el.items.push(host);
          }
          host.lists.push(el);
        }
        listStack.push({ el, ordered });
      }
      listStack[listStack.length - 1].el.items.push({ text: String(node.text ?? ""), lists: [] });
      continue;
    }
    flushList();
    if (node.kind === "heading") {
      const level = Math.min(6, Math.max(1, Number(node.level) || 1));
      frag.push({ kind: "heading", level, text: String(node.text ?? "") });
    } else if (node.kind === "image") {
      // A figure the engine found in the document. Reaching the `else` below
      // would render it as an empty `<p>` — a picture announced as SILENCE,
      // which is worse than announcing it badly.
      //
      // `alt` is the author's own description (the same text the object
      // inspector writes). Without one the graphic is still announced, because a
      // reader needs to know something is there that they are not being told
      // about; a decorative `alt=""` would hide it entirely, and this engine
      // cannot know the author meant that.
      const alt = typeof node.alt === "string" ? node.alt.trim() : "";
      frag.push({ kind: "image", alt: alt || "Image without a description" });
    } else if (node.kind === "checkbox") {
      // A form control in an ordinary paragraph. It follows that paragraph, the
      // way a figure does, because the paragraph is usually its visible label
      // and the engine has already used that text to name it.
      frag.push({ kind: "checkbox", box: checkboxOf(node, onToggleCheckbox) });
    } else if (node.kind === "table") {
      const selected = blockIndex === caretIndex ? cellSelection : null;
      frag.push({ kind: "table", table: buildTable(node, selected, onToggleCheckbox) });
    } else {
      frag.push({ kind: "p", text: String(node.text ?? ""), note: false });
    }
  }
  flushList();
  // Say so when the mirror is a window, so a screen reader is not told a
  // 6,000-block document is 300 blocks long.
  if (total > nodes.length) {
    frag.unshift({
      kind: "p",
      note: true,
      text:
        `Showing blocks ${windowStart + 1} to ${windowStart + nodes.length} of ${total}. ` +
        "Move the cursor to read another part of the document.",
    });
  }
  if (!refocus) {
    a11yMirrorSlice.set(scope, { nodes: frag });
    return;
  }
  commit(() => a11yMirrorSlice.set(scope, { nodes: frag }));
  const again = [...a11yDocument.querySelectorAll<HTMLElement>("[role=checkbox][data-node]")].find(
    (box) => box.dataset.node === refocus,
  );
  again?.focus();
}
