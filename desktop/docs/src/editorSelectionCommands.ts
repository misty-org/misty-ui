// SPDX-License-Identifier: Apache-2.0

import { selectionMatchesRange } from "./caretNavigation";
import type { WasmDocument } from "../pkg/misty_docs_wasm";

export interface SelectionCommandsPosition {
  node: string;
  offset: number;
}

export interface SelectionCommandsSelection {
  anchor: SelectionCommandsPosition;
  focus: SelectionCommandsPosition;
}

export interface SelectionCommandsCaret {
  readonly node: string;
  readonly offset: number;
  free?(): void;
}

export interface SelectionCommandsScale {
  rect: DOMRect;
  sx: number;
  sy: number;
}

export interface EditorSelectionCommandsEd {
  doc: WasmDocument | null;
  selection: SelectionCommandsSelection | null;
  pendingFormat: unknown;
  pages: object[];
  viewportEl: HTMLElement;
  runningEditBand: unknown;
  verticalGoal: {
    clear(): void;
    columnFor(dir: string, focus: SelectionCommandsPosition, read: () => number): number | null | undefined;
    keep(column: number, to: SelectionCommandsPosition): void;
  };
  tableRange: { clear(): void };
  breakTypingSession(): void;
  drawSelection(): void;
  focusEditorSurface(): void;
  scrollCaretIntoView(): void;
  scaleOf(page: object): SelectionCommandsScale;
  pageFromClientPoint(x: number, y: number): object | null | undefined;
  clientPointEvent(x: number, y: number): { clientX: number; clientY: number };
  anchorAt(page: object, event: { clientX: number; clientY: number }): SelectionCommandsPosition | null | undefined;
  setStatus(text: string, kind?: string): void;
}

export function storyBoundary(
  doc: WasmDocument,
  focusNode: string | null,
  { runningOpen = false }: { runningOpen?: boolean } = {},
  toEnd = false,
): SelectionCommandsPosition {
  const kind = focusNode ? String(doc.storyKind?.(focusNode) ?? "body") : "body";
  const ownEdges = kind === "header" || kind === "footer" ? runningOpen : kind !== "body" && kind !== "";
  const caret = ownEdges && focusNode ? doc.storyEdge(focusNode, toEnd) : toEnd ? doc.lastPosition() : doc.firstPosition();
  const at = { node: caret.node, offset: caret.offset };
  caret.free?.();
  return at;
}

export function createSelectionCommands(ed: EditorSelectionCommandsEd) {
  function navToPosition(caret: SelectionCommandsCaret, extend: boolean) {
    ed.breakTypingSession();
    ed.pendingFormat = null;
    const to = { node: caret.node, offset: caret.offset };
    ed.verticalGoal.clear();
    if (typeof caret.free === "function") caret.free();
    ed.selection = extend ? { anchor: ed.selection!.anchor, focus: to } : { anchor: to, focus: to };
    ed.drawSelection();
    ed.focusEditorSurface();
    ed.scrollCaretIntoView();
  }

  function navByViewport(dir: string, extend: boolean) {
    if (!ed.selection) return;
    const doc = ed.doc!;
    ed.breakTypingSession();
    ed.pendingFormat = null;
    const flat = doc.caretRect(ed.selection.focus.node, ed.selection.focus.offset);
    if (flat.length < 5) return;

    const [pageNumber, x, y, w, h] = flat;
    const caretPage = ed.pages[pageNumber - 1];
    if (!caretPage) return;
    const { rect: pageRect, sx, sy } = ed.scaleOf(caretPage);
    const viewportRect = ed.viewportEl.getBoundingClientRect();
    void viewportRect;
    const line = Math.max(16, (h || 0) * sy);
    const distance = Math.max(48, ed.viewportEl.clientHeight - line);
    const caretClientY = pageRect.top + y * sy;
    const column = ed.verticalGoal.columnFor(dir, ed.selection.focus, () => x) ?? x;
    const targetX = pageRect.left + column * sx + Math.max(1, (w * sx) / 2);
    const targetY = pageRect.top + y * sy + (dir === "pageUp" ? -distance : distance);
    const page = ed.pageFromClientPoint(targetX, targetY);
    if (!page) return;
    const to = ed.anchorAt(page, ed.clientPointEvent(targetX, targetY));
    if (!to) return;
    ed.verticalGoal.keep(column, to);

    ed.selection = extend ? { anchor: ed.selection.anchor, focus: to } : { anchor: to, focus: to };
    const moved = doc.caretRect(to.node, to.offset);
    const movedPage = moved.length >= 5 ? ed.pages[moved[0] - 1] : null;
    if (movedPage) {
      const now = ed.scaleOf(movedPage);
      ed.viewportEl.scrollTop += now.rect.top + moved[2] * now.sy - caretClientY;
    }
    ed.drawSelection();
    ed.focusEditorSurface();
    ed.scrollCaretIntoView();
  }

  function selectAll() {
    if (!ed.doc) return;
    ed.breakTypingSession();

    if (ed.selection && ed.doc.inTable(ed.selection.focus.node)) {
      const range = ed.doc.cellTextRange(ed.selection.focus.node);
      try {
        if (!range.found) {
          ed.setStatus(
            "Select All is unavailable because this cell crosses another editing surface",
            "error",
          );
          return;
        }
        const start = { node: range.startNode, offset: range.startOffset };
        const end = { node: range.endNode, offset: range.endOffset };
        if (!selectionMatchesRange(ed.selection, start, end)) {
          ed.tableRange.clear();
          ed.selection = { anchor: start, focus: end };
          ed.drawSelection();
          ed.focusEditorSurface();
          ed.setStatus("Cell contents selected — choose Select All again to select the document");
          return;
        }
      } finally {
        range.free();
      }
    }

    const focusNode = ed.selection?.focus?.node ?? null;
    const scope = { runningOpen: !!ed.runningEditBand };
    const a = storyBoundary(ed.doc, focusNode, scope, false);
    const b = storyBoundary(ed.doc, focusNode, scope, true);
    ed.tableRange.clear();
    ed.selection = { anchor: a, focus: b };
    ed.drawSelection();
    ed.focusEditorSurface();
    ed.setStatus("Document selected");
  }

  return { navByViewport, navToPosition, selectAll };
}
