// SPDX-License-Identifier: Apache-2.0

import { OBJECT_LABELS, traversalRoot } from "./objectTraversal";
import { defineModal } from "./modal";
import { clearGuides, paintGuides } from "./objectGuides";
import { pageSnapTargets, snapBox } from "./objectSnap";
import { EMU_PER_TWIP } from "./units";
import { commit, currentScope, defineLocal, defineSlice } from "./scope";
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";

export interface ObjectMovesPosition {
  node: string;
  offset: number;
}

export interface ObjectMovesPage {
  readonly pageNumber: number;
  readonly hTwip: number;
  readonly overlay?: HTMLElement | null;
}

export interface ObjectMovesSelection {
  node: string;
  ref: { root: string; subject: string };
  kind: string;
  mode: string;
  anchored?: boolean;
  canAltText?: boolean;
  canMove?: boolean;
  canResize?: boolean;
  canEditText?: boolean;
  [key: string]: unknown;
}

export type ObjectMovesGuides = ReturnType<typeof paintGuides> | null;

export interface ObjectMovesSnap {
  targets: ReturnType<typeof pageSnapTargets>;
  tolerance: number;
}

export interface ObjectMoveDrag {
  node: string;
  root: string;
  child: string | null;
  page: ObjectMovesPage;
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
  startW: number;
  startH: number;
  lastX: number;
  lastY: number;
  moved: boolean;
  preview: HTMLElement;
  snap: ObjectMovesSnap | null;
  guideEls: ObjectMovesGuides;
}

export interface ObjectMovesGuideGesture {
  page: ObjectMovesPage;
  guideEls: ObjectMovesGuides;
}

export interface EditorObjectMovesEd {
  doc: WasmDocument | null;
  selection: { anchor: ObjectMovesPosition; focus: ObjectMovesPosition } | null;
  objectSelection: ObjectMovesSelection | null;
  objectMoveDrag: ObjectMoveDrag | null;
  pagesEl: HTMLElement;
  reviewMode: string;
  blockMutationInViewing(): boolean;
  blockUntrackedInSuggesting(): boolean;
  applyEditResult(result: EditResult): Promise<unknown>;
  setStatus(text: string, kind?: string, options?: { timeout?: number }): void;
  scaleOf(page: ObjectMovesPage): { rect: DOMRect; sx: number; sy: number };
  runEdit(op: () => EditResult, options?: { gate?: boolean }): unknown;
  drawSelection(): void;
  descendSelectedGroup(): boolean;
  updateToolbar(): void;
}

export const altTextSlice = defineSlice("altText", () => ({
  text: "",
  note: null as string | null,
  error: false,
}));

export const altTextLocal = defineLocal("altText", () => ({
  apply: null as (() => void) | null,
  input: null as ((text: string) => void) | null,
}));

export function createObjectMoves(ed: EditorObjectMovesEd) {
  const scope = currentScope();
  const altTextInput = (): HTMLTextAreaElement | null => null;
  const ALT_TEXT_HINT = "Leave empty to remove the alt text. Enter applies; Shift+Enter adds a line.";
  let objectDialogNode: string | null = null;

  function objectEditBlocked() {
    return ed.blockMutationInViewing() || ed.blockUntrackedInSuggesting();
  }

  function setAltTextNote(message: string, isError: boolean) {
    altTextSlice.set(scope, { note: message || ALT_TEXT_HINT, error: !!isError && !!message });
  }

  const altTextModal = defineModal("altText", {
    initialFocus: () => altTextInput(),
    fallbackFocus: () => ed.pagesEl,
    onOpen: () => altTextInput()?.select(),
    onClose: () => {
      objectDialogNode = null;
    },
  }, scope);

  function openAltTextDialog() {
    if (!ed.doc || !ed.objectSelection?.canAltText) return;
    objectDialogNode = ed.objectSelection.node;
    const descr = ed.doc.objectDescr(ed.objectSelection.node) ?? "";
    commit(() => {
      altTextSlice.set(scope, { text: descr });
      setAltTextNote("", false);
    });
    altTextModal.open();
  }

  function closeAltTextDialog() {
    altTextModal.close();
  }

  function applyAltText() {
    if (!ed.doc || !objectDialogNode) return;
    const text = altTextSlice.get(scope).text.trim();
    if (objectEditBlocked()) {
      closeAltTextDialog();
      return;
    }
    let res: EditResult;
    try {
      res = ed.doc.setObjectDescr(objectDialogNode, text || null);
    } catch (err) {
      console.warn("setObjectDescr ignored:", (err as { message?: unknown } | null)?.message ?? err);
      setAltTextNote("That description is too long. Try a shorter one.", true);
      altTextInput()?.focus();
      return;
    }
    ed.applyEditResult(res).then(() => {
      closeAltTextDialog();
      ed.setStatus(text ? "Alt text updated" : "Alt text removed");
    });
  }

  const altText = altTextLocal(scope);
  altText.apply = applyAltText;
  altText.input = (text: string) => {
    altTextSlice.set(scope, { text });
    if (altTextSlice.get(scope).error) setAltTextNote("", false);
  };

  const MOVE_THRESHOLD_TWIP = 40;

  const SNAP_TOLERANCE_PX = 7;

  function snapContextFor(page: ObjectMovesPage): ObjectMovesSnap | null {
    let targets;
    try {
      const g = ed.doc!.pageRulerGeometry(page.pageNumber - 1);
      targets = pageSnapTargets({
        widthTwip: g.widthTwip,
        heightTwip: page.hTwip,
        marginStartTwip: g.marginStartTwip,
        marginEndTwip: g.marginEndTwip,
      });
      g.free?.();
    } catch {
      return null;
    }
    const { sx } = ed.scaleOf(page);
    return { targets, tolerance: sx > 0 ? SNAP_TOLERANCE_PX / sx : 0 };
  }

  function paintSnapGuides(drag: ObjectMovesGuideGesture, guides: Parameters<typeof paintGuides>[2]) {
    if (!drag.page.overlay) return;
    drag.guideEls = paintGuides(drag.page.overlay, drag.guideEls, guides, ed.scaleOf(drag.page));
  }

  function clearSnapGuides(drag: ObjectMovesGuideGesture | null | undefined) {
    if (drag?.guideEls) clearGuides(drag.guideEls);
    if (drag) drag.guideEls = null;
  }

  function startObjectMove(event: PointerEvent, page: ObjectMovesPage, node: string) {
    if (!ed.doc || !ed.objectSelection?.canMove || ed.objectSelection.node !== node) return;
    if (ed.reviewMode === "viewing" || ed.reviewMode === "suggesting") {
      return;
    }
    const rect = ed.doc.objectRect(node);
    if (rect.length < 5) return;
    const [, x, y, w, h] = rect;
    const preview = document.createElement("div");
    preview.className = "object-resize-preview";
    const { sx, sy } = ed.scaleOf(page);
    preview.style.left = `${x * sx}px`;
    preview.style.top = `${y * sy}px`;
    preview.style.width = `${w * sx}px`;
    preview.style.height = `${h * sy}px`;
    if (!page.overlay) return;
    page.overlay.appendChild(preview);
    ed.objectMoveDrag = {
      node,
      root: ed.objectSelection.ref.root,
      child: insideGroupSelection() ? node : null,
      page,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: x,
      startY: y,
      startW: w,
      startH: h,
      lastX: x,
      lastY: y,
      moved: false,
      preview,
      snap: snapContextFor(page),
      guideEls: null,
    };
    event.preventDefault();
    page.overlay?.setPointerCapture?.(event.pointerId);
  }

  function updateObjectMove(event: PointerEvent) {
    if (!ed.objectMoveDrag) return;
    const drag = ed.objectMoveDrag;
    const { sx, sy } = ed.scaleOf(drag.page);
    const dxTwip = Math.round((event.clientX - drag.startClientX) / sx);
    const dyTwip = Math.round((event.clientY - drag.startClientY) / sy);
    let x = Math.max(0, drag.startX + dxTwip);
    let y = Math.max(0, drag.startY + dyTwip);
    if (drag.snap && !event.altKey) {
      const snapped = snapBox({ x, y, w: drag.startW, h: drag.startH }, drag.snap.targets, drag.snap.tolerance);
      x = snapped.x;
      y = snapped.y;
      paintSnapGuides(drag, snapped.guides);
    } else if (drag.guideEls) {
      paintSnapGuides(drag, []);
    }
    drag.lastX = x;
    drag.lastY = y;
    if (Math.abs(dxTwip) + Math.abs(dyTwip) > MOVE_THRESHOLD_TWIP) drag.moved = true;
    drag.preview.style.left = `${x * sx}px`;
    drag.preview.style.top = `${y * sy}px`;
    event.preventDefault();
  }

  function finishObjectMove(event: Event) {
    if (!ed.objectMoveDrag) return false;
    const drag = ed.objectMoveDrag;
    ed.objectMoveDrag = null;
    drag.preview.remove();
    clearSnapGuides(drag);
    event.preventDefault();
    if (drag.moved) {
      ed.runEdit(() => commitObjectMove(drag), { gate: true });
    } else {
      ed.drawSelection();
    }
    return true;
  }

  function nudgeSelectedObject({ dx, dy, step }: { dx: number; dy: number; step: number }) {
    if (!ed.doc || !ed.objectSelection?.canMove) return;
    const subject = ed.objectSelection.node;
    const root = ed.objectSelection.ref.root;
    const rect = ed.doc.objectRect(subject);
    if (rect.length < 5) return;
    if (insideGroupSelection()) {
      ed.runEdit(
        () => ed.doc!.moveGroupChildBy(subject, dx * step * EMU_PER_TWIP, dy * step * EMU_PER_TWIP),
        { gate: true },
      );
      return;
    }
    const nx = Math.max(0, rect[1] + dx * step);
    const ny = Math.max(0, rect[2] + dy * step);
    ed.runEdit(() => ed.doc!.setObjectAnchorPosition(root, nx * EMU_PER_TWIP, ny * EMU_PER_TWIP), {
      gate: true,
    });
  }

  function insideGroupSelection() {
    return traversalRoot(ed.objectSelection?.ref) !== null;
  }

  function commitObjectMove(drag: ObjectMoveDrag) {
    if (drag.child) {
      return ed.doc!.moveGroupChildBy(
        drag.child,
        (drag.lastX - drag.startX) * EMU_PER_TWIP,
        (drag.lastY - drag.startY) * EMU_PER_TWIP,
      );
    }
    return ed.doc!.setObjectAnchorPosition(
      drag.root,
      drag.lastX * EMU_PER_TWIP,
      drag.lastY * EMU_PER_TWIP,
    );
  }

  function cancelObjectMove() {
    if (!ed.objectMoveDrag) return;
    ed.objectMoveDrag.preview.remove();
    clearSnapGuides(ed.objectMoveDrag);
    ed.objectMoveDrag = null;
    ed.drawSelection();
  }

  function enterObjectEditMode(at: ObjectMovesPosition | null = null) {
    if (!ed.objectSelection) return;
    if (ed.objectSelection.kind === "group" && ed.descendSelectedGroup()) return;
    if (!ed.objectSelection.canEditText) {
      const label = (OBJECT_LABELS as Record<string, string | undefined>)[ed.objectSelection.kind] ?? "Object";
      const hint = ed.objectSelection.canResize ? " — drag its handles to resize" : "";
      ed.setStatus(`${label} selected${hint}`, "", { timeout: 3000 });
      return;
    }
    ed.objectSelection = { ...ed.objectSelection, mode: "editing" };
    const caret = at ?? caretInsideObject(ed.objectSelection.node);
    if (caret) {
      ed.selection = { anchor: caret, focus: caret };
      ed.setStatus("Editing the text box — press Esc to select it, Esc again to leave");
    } else {
      ed.setStatus("This text box has no editable content yet", "error");
    }
    ed.drawSelection();
    ed.updateToolbar();
  }

  function caretInsideObject(node: string): ObjectMovesPosition | null {
    const modelCaret = ed.doc?.textBoxCaret?.(node);
    if (modelCaret) {
      const at = { node: modelCaret.node, offset: modelCaret.offset };
      modelCaret.free?.();
      return at;
    }
    const flat = ed.doc?.objectRect(node);
    if (!flat || flat.length < 5) return null;
    const [pageNumber, x, y, w, h] = flat;
    for (let dy = 4; dy < h; dy += Math.max(20, Math.round(h / 12))) {
      const hit = ed.doc!.textBoxHitTest(pageNumber, Math.round(x + Math.min(w / 2, 200)), Math.round(y + dy));
      if (!hit) continue;
      const at = { node: hit.node, offset: hit.offset };
      hit.free?.();
      return at;
    }
    return null;
  }

  return {
    cancelObjectMove, clearSnapGuides, enterObjectEditMode, finishObjectMove, insideGroupSelection,
    nudgeSelectedObject, objectEditBlocked, openAltTextDialog, paintSnapGuides, snapContextFor,
    startObjectMove, updateObjectMove,
  };
}
