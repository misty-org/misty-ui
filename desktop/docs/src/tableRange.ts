// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";

export type TableRangePage = object;

export interface TableRangeHost {
  doc(): WasmDocument | null | undefined;
  pages(): readonly (TableRangePage | undefined)[];
  scaleOf(page: TableRangePage): { rect: DOMRect; sx: number; sy: number };
  runEdit(fn: () => unknown, options?: { gate?: boolean }): unknown;
  status(text: string, kind?: string): void;
  t(key: string, params?: Record<string, unknown>): string;
}

export interface TableRangeSelection {
  anchorNode: string;
  focusNode: string;
  mode: string;
}

export interface TableRangeInfo {
  found: boolean;
  table: string;
  firstRow: number;
  lastRow: number;
  firstColumn: number;
  lastColumn: number;
  cells: number;
  expanded: boolean;
  reason: string;
}

export interface TableRangeDescriptor {
  anchorNode: string;
  focusNode: string;
  mode: string;
  table: string;
  cells: number;
  expanded: boolean;
}

export interface TableRangeGridRect {
  firstRow: number;
  lastRow: number;
  firstColumn: number;
  lastColumn: number;
}

export interface TableRangeGesture {
  lastCellProbe?: string;
  cellRange?: boolean;
}

const MODE_STATUS: Readonly<Record<string, string>> = Object.freeze({
  row: "table.selectedRow",
  column: "table.selectedColumn",
  table: "table.selectedTable",
});

export function createTableRange(host: TableRangeHost) {
  let selection: TableRangeSelection | null = null;
  let memo: TableRangeInfo | null = null;
  let memoRects: Int32Array | number[] | null = null;
  let mirrored = "";

  function info(): TableRangeInfo | null {
    if (!selection) return null;
    if (memo) return memo;
    const doc = host.doc();
    if (!doc?.tableCellRange) return null;
    const answer = doc.tableCellRange(selection.anchorNode, selection.focusNode);
    memo = {
      found: !!answer.found,
      table: answer.table,
      firstRow: answer.firstRow,
      lastRow: answer.lastRow,
      firstColumn: answer.firstColumn,
      lastColumn: answer.lastColumn,
      cells: answer.cells,
      expanded: !!answer.expanded,
      reason: answer.reason,
    };
    answer.free?.();
    return memo;
  }

  function rects(): Int32Array | number[] {
    if (!selection) return [];
    if (memoRects) return memoRects;
    const doc = host.doc();
    memoRects = doc?.tableCellRangeRects
      ? doc.tableCellRangeRects(selection.anchorNode, selection.focusNode)
      : [];
    return memoRects;
  }

  function endpointsForMode(node: string, mode: string): { anchorNode: string; focusNode: string } | null {
    const doc = host.doc();
    const anchors = doc?.tableSelectionAnchorNodes?.(node, mode) ?? [];
    if (anchors.length === 0) return null;
    return { anchorNode: anchors[0], focusNode: anchors[anchors.length - 1] };
  }

  return {
    invalidate(): void {
      memo = null;
      memoRects = null;
    },

    get(): TableRangeSelection | null {
      return selection;
    },

    descriptor(): TableRangeDescriptor | null {
      if (!selection) return null;
      const range = info();
      if (!range?.found) return null;
      return {
        anchorNode: selection.anchorNode,
        focusNode: selection.focusNode,
        mode: selection.mode,
        table: range.table,
        cells: range.cells,
        expanded: range.expanded,
      };
    },

    mergeable(): boolean {
      return (info()?.cells ?? 0) > 1;
    },

    cellCount(): number {
      return info()?.cells ?? 0;
    },

    expanded(): boolean {
      return info()?.expanded === true;
    },

    clear(): void {
      selection = null;
      memo = null;
      memoRects = null;
    },

    set(anchorNode: string, focusNode: string, mode = "cells", quiet = false): boolean {
      if (!anchorNode || !focusNode) return false;
      selection = { anchorNode, focusNode, mode };
      memo = null;
      memoRects = null;
      const range = info();
      if (!range?.found) {
        const reason = range?.reason;
        selection = null;
        memo = null;
        if (reason && !quiet) host.status(reason, "warn");
        return false;
      }
      return true;
    },

    extendTo(focusNode: string): boolean {
      if (!selection) return false;
      const previous = selection;
      if (this.set(selection.anchorNode, focusNode, "cells", true)) return true;
      selection = previous;
      memo = null;
      memoRects = null;
      return false;
    },

    selectMode(node: string, mode: string): string {
      const ends = endpointsForMode(node, mode);
      if (!ends) return "table.reason.merged";
      if (!this.set(ends.anchorNode, ends.focusNode, mode)) return "table.reason.merged";
      return "";
    },

    endpointOf(node: string, mode: string, end: string): string {
      const ends = endpointsForMode(node, mode);
      if (!ends) return "";
      return end === "last" ? ends.focusNode : ends.anchorNode;
    },

    announce(): void {
      const range = info();
      if (!range?.found) return;
      const named = MODE_STATUS[selection!.mode];
      const text = named
        ? host.t(named)
        : host.t("table.cellsSelected", { count: range.cells });
      host.status(range.expanded ? `${text} — ${host.t("table.selectionExpanded")}` : text);
    },

    anchorNodes(): string[] {
      if (!selection) return [];
      const doc = host.doc();
      return doc?.tableCellRangeAnchorNodes?.(selection.anchorNode, selection.focusNode) ?? [];
    },

    extendByStep(dir: string): boolean {
      const step = ({ up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as Record<string, [number, number] | undefined>)[dir];
      const doc = host.doc();
      if (!step || !selection || !doc) return false;
      const rect = doc.cellRect(selection.focusNode);
      if (rect.length < 5) return false;
      const [page, x, y, w, h] = rect;
      const px = step[0] === 0 ? x + Math.floor(w / 2) : step[0] < 0 ? x - 1 : x + w + 1;
      const py = step[1] === 0 ? y + Math.floor(h / 2) : step[1] < 0 ? y - 1 : y + h + 1;
      const hit = px < 0 || py < 0 ? null : doc.hitTest(page, px, py);
      const node = hit?.node ?? "";
      hit?.free?.();
      if (!node || node === selection.focusNode) return true;
      this.extendTo(node);
      return true;
    },

    dragTo(press: string, focusNode: string, gesture: TableRangeGesture): boolean {
      if (!press || !focusNode || !gesture) return false;
      if (focusNode !== gesture.lastCellProbe) {
        gesture.lastCellProbe = focusNode;
        gesture.cellRange =
          focusNode !== press &&
          this.set(press, focusNode, "cells", true) &&
          this.cellCount() > 1;
        if (!gesture.cellRange) this.clear();
        else this.announce();
      }
      return gesture.cellRange === true;
    },

    mirrorChanged(): boolean {
      const rect = this.gridRect();
      const key = rect
        ? `${rect.firstRow}:${rect.lastRow}:${rect.firstColumn}:${rect.lastColumn}`
        : "";
      if (key === mirrored) return false;
      mirrored = key;
      return true;
    },

    rects,

    containsClientPoint(clientX: number, clientY: number): boolean {
      if (!selection) return false;
      const flat = rects();
      const pages = host.pages();
      for (let i = 0; i + 4 < flat.length; i += 5) {
        const [pageNumber, x, y, width, height] = flat.slice(i, i + 5);
        const page = pages[pageNumber - 1];
        if (!page) continue;
        const { rect, sx, sy } = host.scaleOf(page);
        if (
          clientX >= rect.left + x * sx &&
          clientX <= rect.left + (x + width) * sx &&
          clientY >= rect.top + y * sy &&
          clientY <= rect.top + (y + height) * sy
        ) {
          return true;
        }
      }
      return false;
    },

    gridRect(): TableRangeGridRect | null {
      const range = info();
      if (!range?.found) return null;
      return {
        firstRow: range.firstRow,
        lastRow: range.lastRow,
        firstColumn: range.firstColumn,
        lastColumn: range.lastColumn,
      };
    },

    formatRange(apply: (anchorNode: string, focusNode: string) => unknown, caretNode: string): boolean {
      const ends = selection
        ? [selection.anchorNode, selection.focusNode]
        : [caretNode, caretNode];
      if (!ends[0]) return false;
      host.runEdit(() => apply(ends[0], ends[1]), { gate: true });
      return true;
    },
  };
}
