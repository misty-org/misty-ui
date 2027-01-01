// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";
import type { EditorSelectionPage } from "./editorSelection";
import {
  caretInRtl, charsAroundByteOffset, createVerticalGoal, recoverVerticalMove, strongDirection, visualDirection,
} from "./caretNavigation";

export interface EditorCaretNavPosition {
  node: string;
  offset: number;
}

export interface EditorCaretNavSelection {
  anchor: EditorCaretNavPosition;
  focus: EditorCaretNavPosition;
}

export interface EditorCaretNavEd {
  doc: WasmDocument | null;
  selection: EditorCaretNavSelection | null;
  objectCropSession: unknown;
  objectSelection: unknown;
  tableRange: { clear(): void };
  pendingFormat: unknown;
  pagesEl: HTMLElement;
  cancelCrop(): void;
  clearObjectStatus(): void;
  breakTypingSession(): void;
  hasRange(): boolean | null;
  drawSelection(): void;
  scrollCaretIntoView(): void;
  pageFromClientPoint(x: number, y: number): EditorSelectionPage | null;
  anchorAt(page: EditorSelectionPage, event: { clientX: number; clientY: number }): EditorCaretNavPosition | null;
  clientPointEvent(x: number, y: number): { clientX: number; clientY: number };
}

const HORIZONTAL = new Set(["left", "right", "wordLeft", "wordRight"]);

export function createCaretNav(ed: EditorCaretNavEd) {
  const verticalGoal = createVerticalGoal();

  function navCaret(key: string, extend: boolean) {
    if (!ed.selection) return;
    const selection = ed.selection;
    const doc = ed.doc!;
    const dir = HORIZONTAL.has(key) ? visualDirection(key, focusInRtl()) : key;
    if (ed.objectCropSession) ed.cancelCrop();
    ed.objectSelection = null;
    ed.tableRange.clear();
    ed.clearObjectStatus();
    ed.breakTypingSession();
    ed.pendingFormat = null;
    const collapseToStart = dir === "left" || dir === "wordLeft";
    const collapseToEnd = dir === "right" || dir === "wordRight";
    const goalX = verticalGoal.columnFor(dir, selection.focus, () => caretColumn(selection.focus));
    const c =
      !extend && ed.hasRange() && (collapseToStart || collapseToEnd)
        ? doc.selectionEdge(
            selection.anchor.node,
            selection.anchor.offset,
            selection.focus.node,
            selection.focus.offset,
            collapseToEnd,
          )
        : doc.moveCaret(selection.focus.node, selection.focus.offset, dir, goalX ?? undefined);
    const to = { node: c.node, offset: c.offset };
    c.free();
    const rescued =
      dir === "up" || dir === "down"
        ? recoverVerticalMove(dir, selection.focus, to, caretProbeIO())
        : to;
    const next = rescued === to ? to : atGoalColumn(rescued, goalX);
    verticalGoal.keep(goalX, next);
    ed.selection = extend ? { anchor: selection.anchor, focus: next } : { anchor: next, focus: next };
    ed.drawSelection();
    ed.scrollCaretIntoView();
  }

  function focusInRtl(): boolean {
    const { node, offset } = ed.selection!.focus;
    const doc = ed.doc!;
    const text = doc.copyText(node, 0, node, doc.paragraphLength(node));
    if (![...text].some((ch) => strongDirection(ch) === "rtl")) return false;
    const around = charsAroundByteOffset(text, offset);
    if (strongDirection(around.before) || strongDirection(around.after)) {
      const decided = caretInRtl({ ...around, baseRtl: undefined });
      if (decided !== null) return decided;
    }
    let baseRtl = false;
    try {
      baseRtl = (JSON.parse(doc.paragraphAdvanced(node)) as { rtl?: unknown }).rtl === true;
    } catch {
      baseRtl = false;
    }
    return caretInRtl({ ...around, baseRtl });
  }

  function caretColumn(position: EditorCaretNavPosition): number | null {
    return ed.doc!.caretRect(position.node, position.offset)[1] ?? null;
  }

  function atGoalColumn(position: EditorCaretNavPosition, goalX: number | null): EditorCaretNavPosition {
    const flat = goalX === null ? [] : ed.doc!.caretRect(position.node, position.offset);
    if (flat.length < 5) return position;
    const hit = ed.doc!.hitTest(flat[0], goalX!, flat[2] + Math.round(flat[4] / 2));
    if (!hit) return position;
    const at = { node: hit.node, offset: hit.offset };
    hit.free();
    return at;
  }

  function caretProbeIO() {
    return {
      caretRect: () => ed.pagesEl.querySelector(".overlay .caret")?.getBoundingClientRect() ?? null,
      resolveAt: (x: number, y: number) => {
        const page = ed.pageFromClientPoint(x, y);
        return page ? ed.anchorAt(page, ed.clientPointEvent(x, y)) : null;
      },
      positionRect: (position: EditorCaretNavPosition) => {
        const flat = ed.doc!.caretRect(position.node, position.offset);
        return flat.length >= 5 ? { page: flat[0], y: flat[2], height: flat[4] } : null;
      },
    };
  }

  return { navCaret, verticalGoal };
}
