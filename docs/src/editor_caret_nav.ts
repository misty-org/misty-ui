// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Caret navigation: the vertical goal column and `navCaret`, the arrow-key
// movement every caret key goes through. Moved out of `main.js` unchanged
// (docs/177); it reaches the rest of the editor only through the context `ed`.
import type { WasmDocument } from "../pkg/casual_doc_wasm";
import type { EditorSelectionPage } from "./editor_selection";
import {
  caretInRtl, charsAroundByteOffset, createVerticalGoal, recoverVerticalMove, strongDirection, visualDirection,
} from "./caret_navigation";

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

/** The arrow intents that move along a line, and so follow the text direction. */
const HORIZONTAL = new Set(["left", "right", "wordLeft", "wordRight"]);

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createCaretNav(ed: EditorCaretNavEd) {
  const verticalGoal = createVerticalGoal();

  /** Move the caret by arrow key. Shift extends (moves the focus); plain collapses. */
  function navCaret(key: string, extend: boolean) {
    if (!ed.selection) return;
    const selection = ed.selection;
    const doc = ed.doc!;
    // ArrowLeft/ArrowRight move the way the arrow points ON SCREEN (UX-061).
    const dir = HORIZONTAL.has(key) ? visualDirection(key, focusInRtl()) : key;
    if (ed.objectCropSession) ed.cancelCrop(); // arrow-navigating away discards the crop preview
    ed.objectSelection = null; // moving the caret leaves any object selection
    // ...and so does it leave a row/column/table selection. These two were written
    // as one rule and only one of them was applied here, which is how arrowing out
    // of a table left the whole table still painted as selected.
    ed.tableRange.clear();
    ed.clearObjectStatus();
    ed.breakTypingSession();
    ed.pendingFormat = null; // caret moved → disarm typing format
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
    // The engine still dead-ends going UP out of a table: it answers with the
    // position it was given and the key does nothing visible. `recoverVerticalMove`
    // takes the engine's answer whenever it really moved and only otherwise finds
    // the neighbouring line by hit-testing — and a rescued move is then put back
    // on the run's goal column, which the probe's own geometry cannot know about.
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

  /** Whether the caret's focus sits in right-to-left text — its neighbours'
   *  strong direction, else the paragraph's base direction. O(paragraph); the
   *  base direction (a document walk) is read only for a paragraph that holds
   *  right-to-left text at all and only when the neighbours do not decide. */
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

  /** The caret's own column at `position` — page-local twips, the units the goal
   *  column is held in — or null where the position has no geometry. */
  function caretColumn(position: EditorCaretNavPosition): number | null {
    return ed.doc!.caretRect(position.node, position.offset)[1] ?? null;
  }

  /** `position`, moved sideways onto `goalX` on its own line. The rescue probe
   *  finds a LINE by hit-testing below/above the painted caret, and the caret's
   *  x is not the column the run aims at once a short line has clamped it. */
  function atGoalColumn(position: EditorCaretNavPosition, goalX: number | null): EditorCaretNavPosition {
    const flat = goalX === null ? [] : ed.doc!.caretRect(position.node, position.offset);
    if (flat.length < 5) return position;
    const hit = ed.doc!.hitTest(flat[0], goalX!, flat[2] + Math.round(flat[4] / 2));
    if (!hit) return position;
    const at = { node: hit.node, offset: hit.offset };
    hit.free();
    return at;
  }

  /** The geometry and model access `probeVerticalNeighbour` needs, bound to this
   *  editor's DOM and engine. */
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
