// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { commit, currentScope, defineLocal, defineSlice, surfaceOf, type DocsScope } from "./scope";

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

const A11Y_WINDOW_BLOCKS = 600;

export const a11yMirrorLocal = defineLocal("a11yMirror", () => ({
  windowStart: 0,
  pendingCheckboxFocus: "",
  onToggle: null as A11yToggleCheckbox | null,
}));

export interface A11yMirrorBox {
  checked: boolean;
  label: string;
  node: string;
}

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

export type A11yMirrorNode =
  | { kind: "p"; text: string; note: boolean }
  | { kind: "heading"; level: number; text: string }
  | { kind: "image"; alt: string }
  | { kind: "checkbox"; box: A11yMirrorBox }
  | { kind: "list"; list: A11yMirrorList }
  | { kind: "table"; table: A11yMirrorTable };

export const a11yMirrorSlice = defineSlice("a11yMirror", () => ({ nodes: [] as readonly A11yMirrorNode[] }));

const UNNAMED_CHECKBOX = "Check box";

function checkboxOf(node: A11yCheckboxNode, onToggle: A11yToggleCheckbox | null): A11yMirrorBox {
  const name = typeof node.name === "string" ? node.name.trim() : "";
  const control = typeof node.node === "string" ? node.node : "";
  return {
    checked: node.checked === true,
    label: name || UNNAMED_CHECKBOX,
    node: typeof onToggle === "function" && control !== "" ? control : "",
  };
}

export function activateMirrorCheckbox(scope: DocsScope, control: string, event: Event): void {
  event.preventDefault();
  event.stopPropagation();
  const local = a11yMirrorLocal(scope);
  local.pendingCheckboxFocus = control;
  local.onToggle?.(control);
}

function buildTable(
  node: A11yBlockNode,
  selected: A11yCellSelection | null,
  onToggleCheckbox: A11yToggleCheckbox | null,
): A11yMirrorTable {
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
        const gridColumn = Number.isInteger(cell?.gridColumn) ? (cell?.gridColumn as number) : column;
        const inside =
          index >= selected.firstRow &&
          index <= selected.lastRow &&
          gridColumn >= selected.firstColumn &&
          gridColumn + (cell?.colSpan ?? 1) - 1 <= selected.lastColumn;
        el.selected = inside;
      }
      const blocks: (A11yBlockNode | null | undefined)[] = Array.isArray(cell?.blocks)
        ? (cell?.blocks as (A11yBlockNode | null | undefined)[])
        : [];
      if (blocks.length > 0) {
        el.blocks = blocks.map((block): A11yMirrorCellBlock =>
          block?.kind === "table"
            ? { kind: "table", table: buildTable(block, null, onToggleCheckbox) }
            : { kind: "p", text: String(block?.text ?? "") });
      } else {
        el.text = String((typeof rawCell === "string" ? rawCell : cell?.text) ?? "");
      }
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

export function renderAccessibilityMirror(
  doc: WasmDocument | null | undefined,
  focusNode: string | null | undefined,
  cellSelection: A11yCellSelection | null = null,
  onToggleCheckbox: A11yToggleCheckbox | null = null,
  scope: DocsScope = currentScope(),
): void {
  const a11yDocument = surfaceOf(scope).a11yDocument;
  if (!a11yDocument) return;
  const local = a11yMirrorLocal(scope);
  local.onToggle = onToggleCheckbox;
  const active = document.activeElement;
  const refocus =
    local.pendingCheckboxFocus ||
    (active instanceof HTMLElement && a11yDocument.contains(active) ? (active.dataset.node ?? "") : "");
  local.pendingCheckboxFocus = "";
  if (!doc) {
    a11yMirrorSlice.set(scope, { nodes: [] });
    return;
  }
  let nodes: A11yBlockNode[] = [];
  let owners: unknown[] = [];
  let total = 0;
  let windowStart = 0;
  let caretBlock = -1;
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
    caretOwner = focusNode ? String(doc.blockNodeOf(focusNode) || "") : "";
  } catch {
    nodes = [];
    owners = [];
  }
  const frag: A11yMirrorNode[] = [];
  let listStack: { el: A11yMirrorList; ordered: boolean }[] = [];
  const flushList = () => {
    if (listStack.length > 0) {
      frag.push({ kind: "list", list: listStack[0].el });
      listStack = [];
    }
  };
  const caretIndex = caretOwner === "" ? -1 : owners.indexOf(caretOwner);
  for (const [blockIndex, node] of (Array.isArray(nodes) ? nodes : []).entries()) {
    if (node.kind === "listItem") {
      const depth = Math.max(0, Number(node.level) || 0);
      const ordered = !!node.ordered;
      if (listStack.length > depth + 1) listStack.length = depth + 1;
      if (listStack.length > 0 && listStack[listStack.length - 1].ordered !== ordered) {
        listStack.length -= 1;
      }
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
      const alt = typeof node.alt === "string" ? node.alt.trim() : "";
      frag.push({ kind: "image", alt: alt || "Image without a description" });
    } else if (node.kind === "checkbox") {
      frag.push({ kind: "checkbox", box: checkboxOf(node, onToggleCheckbox) });
    } else if (node.kind === "table") {
      const selected = blockIndex === caretIndex ? cellSelection : null;
      frag.push({ kind: "table", table: buildTable(node, selected, onToggleCheckbox) });
    } else {
      frag.push({ kind: "p", text: String(node.text ?? ""), note: false });
    }
  }
  flushList();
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
