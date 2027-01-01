// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { APPLE_PLATFORM } from "./keyboard";
import { edgeScrollStep } from "./edgeScroll";

export interface TextMoveTarget {
  node: string;
  offset: number;
}

export interface TextMoveSelection {
  node: string;
  canMoveInText?: boolean;
}

export interface TextMovePage {
  pageNumber: number;
  overlay?: HTMLElement | null;
}

export interface ObjectTextDragIo {
  doc: () => WasmDocument;
  pageAt: (x: number, y: number) => TextMovePage | null | undefined;
  pageByNumber: (n: number) => TextMovePage | null | undefined;
  pointToTwip: (page: TextMovePage, event: { clientX: number; clientY: number }) => { x: number; y: number };
  scaleOf: (page: TextMovePage) => { sx: number; sy: number };
  blocked: () => boolean;
  platform: string;
  runEdit: (thunk: () => EditResult, options?: { gate?: boolean; keepView?: boolean }) => unknown;
  select: (node: string, selection: TextMoveSelection) => void;
  setStatus: (text: string, kind?: string) => void;
  t: (key: string, params?: Record<string, unknown>) => string;
  viewport: () => HTMLElement;
  frame?: (fn: FrameRequestCallback) => number;
  cancelFrame?: (id: number) => void;
}

export interface KeyboardObjectMoveIo extends ObjectTextDragIo {
  selection: () => TextMoveSelection | null | undefined;
  caret: () => TextMoveTarget | null | undefined;
  leaveObject: () => void;
  refusal: (selection: TextMoveSelection) => string;
}

interface TextDragState {
  node: string;
  selection: TextMoveSelection;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  started: boolean;
  target: TextMoveTarget | null;
  copy: boolean;
  caret: HTMLDivElement | null;
  scrollFrame: number;
  overlay: HTMLElement | null;
  pointerId: number;
}

interface CommitMoveRequest {
  node: string;
  selection: TextMoveSelection;
  target: TextMoveTarget;
  copy: boolean;
  reselect?: boolean;
}

export const DRAG_THRESHOLD_PX = 6;

export function copyKeyHeld(event: { ctrlKey?: boolean; altKey?: boolean }, platform: string): boolean {
  return platform === APPLE_PLATFORM ? event.altKey === true : event.ctrlKey === true;
}

export function copyKeyLabel(platform: string): string {
  return platform === APPLE_PLATFORM ? "⌥" : "Ctrl";
}

async function commitMove(io: ObjectTextDragIo, { node, selection, target, copy, reselect }: CommitMoveRequest): Promise<boolean> {
  let placed = "";
  let changed = false;
  const landed = await io.runEdit(
    () => {
      const result = io.doc().moveInlineObject(node, target.node, target.offset, copy);
      placed = result.placedObject ?? "";
      changed = (result.dirtyPages?.length ?? 0) > 0;
      return result;
    },
    { gate: true, keepView: true },
  );
  if (!landed) return false;
  if (placed) io.select(placed, selection);
  else if (reselect) io.select(node, selection);
  if (changed) io.setStatus(io.t(copy ? "object.copied" : "object.moved"));
  return changed;
}

export function createObjectTextDrag(io: ObjectTextDragIo) {
  let drag: TextDragState | null = null;
  const frame = io.frame ?? ((fn: FrameRequestCallback) => requestAnimationFrame(fn));
  const cancelFrame = io.cancelFrame ?? ((id: number) => cancelAnimationFrame(id));

  function clear(held: TextDragState) {
    held.caret?.remove();
    held.caret = null;
    if (held.scrollFrame) cancelFrame(held.scrollFrame);
    held.scrollFrame = 0;
  }

  function retarget(held: TextDragState, clientX: number, clientY: number) {
    const page = io.pageAt(clientX, clientY);
    if (!page) return;
    const { x, y } = io.pointToTwip(page, { clientX, clientY });
    const hit = io.doc().hitTest(page.pageNumber, x, y);
    if (!hit) return;
    const target = { node: hit.node, offset: hit.offset };
    hit.free?.();
    held.target = target;
    const rect = io.doc().caretRect(target.node, target.offset);
    const caretPage = rect.length >= 5 ? io.pageByNumber(rect[0] ?? 0) : null;
    if (!caretPage?.overlay) return;
    const { sx, sy } = io.scaleOf(caretPage);
    let caret = held.caret;
    if (!caret || caret.parentNode !== caretPage.overlay) {
      caret?.remove();
      caret = caretPage.overlay.ownerDocument.createElement("div");
      held.caret = caret;
      caret.className = "object-drop-caret";
      caretPage.overlay.appendChild(caret);
    }
    caret.style.left = `${(rect[1] ?? 0) * sx}px`;
    caret.style.top = `${(rect[2] ?? 0) * sy}px`;
    caret.style.height = `${Math.max(1, (rect[4] ?? 0) * sy)}px`;
    caret.dataset.copy = String(held.copy);
  }

  function scrollLoop(held: TextDragState) {
    held.scrollFrame = frame(() => {
      held.scrollFrame = 0;
      if (drag !== held) return;
      const viewport = io.viewport();
      const { dx, dy } = edgeScrollStep(viewport.getBoundingClientRect(), held.lastX, held.lastY);
      if (dx || dy) {
        const before = [viewport.scrollLeft, viewport.scrollTop];
        viewport.scrollLeft = Math.max(0, before[0] + dx);
        viewport.scrollTop = Math.max(0, before[1] + dy);
        if (viewport.scrollLeft !== before[0] || viewport.scrollTop !== before[1]) {
          retarget(held, held.lastX, held.lastY);
        }
      }
      scrollLoop(held);
    });
  }

  return {
    arm(event: PointerEvent, page: { overlay?: HTMLElement | null }, selection: TextMoveSelection | null | undefined): boolean {
      if (!selection?.canMoveInText) return false;
      drag = {
        node: selection.node,
        selection,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        started: false,
        target: null,
        copy: false,
        caret: null,
        scrollFrame: 0,
        overlay: page.overlay ?? null,
        pointerId: event.pointerId,
      };
      return true;
    },

    move(event: PointerEvent): boolean {
      const held = drag;
      if (!held) return false;
      if (event.buttons === 0) {
        clear(held);
        drag = null;
        return false;
      }
      held.lastX = event.clientX;
      held.lastY = event.clientY;
      if (!held.started) {
        const far =
          Math.abs(event.clientX - held.startX) + Math.abs(event.clientY - held.startY) >=
          DRAG_THRESHOLD_PX;
        if (!far) return true;
        if (io.blocked()) {
          drag = null;
          return true;
        }
        held.started = true;
        try {
          held.overlay?.setPointerCapture?.(held.pointerId);
        } catch {
        }
        io.setStatus(io.t("object.dragInText.hint", { key: copyKeyLabel(io.platform) }));
        scrollLoop(held);
      }
      held.copy = copyKeyHeld(event, io.platform);
      retarget(held, event.clientX, event.clientY);
      event.preventDefault?.();
      return true;
    },

    finish(event: PointerEvent): boolean {
      const held = drag;
      if (!held) return false;
      drag = null;
      clear(held);
      if (!held.started || !held.target) return true;
      event.preventDefault?.();
      const copy = copyKeyHeld(event, io.platform);
      io.setStatus("");
      void commitMove(io, { node: held.node, selection: held.selection, target: held.target, copy });
      return true;
    },

    cancel(): boolean {
      const held = drag;
      if (!held) return false;
      drag = null;
      clear(held);
      if (held.started) io.setStatus(io.t("object.moveTo.cancelled"));
      return held.started;
    },

    active: (): boolean => drag !== null,

    dragging: (): boolean => drag?.started === true,
  };
}

const NAVIGATION_KEYS: ReadonlySet<string> = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "Shift",
  "Control",
  "Alt",
  "Meta",
]);

export function createKeyboardObjectMove(io: KeyboardObjectMoveIo) {
  let pending: { node: string; selection: TextMoveSelection; copy: boolean } | null = null;

  function begin(copy: boolean): boolean {
    const selection = io.selection();
    if (!selection) return false;
    if (!selection.canMoveInText) {
      io.setStatus(io.refusal(selection), "error");
      return true;
    }
    if (io.blocked()) return true;
    pending = { node: selection.node, selection, copy };
    io.leaveObject();
    io.setStatus(io.t(copy ? "object.copyTo.prompt" : "object.moveTo.prompt"));
    return true;
  }

  return {
    begin,

    onKey(event: KeyboardEvent): boolean {
      const bare = !event.ctrlKey && !event.metaKey && !event.altKey;
      if (!pending) {
        if (event.key !== "F2" || !bare || !io.selection()) return false;
        event.preventDefault();
        return begin(event.shiftKey);
      }
      if (event.key === "Escape") {
        event.preventDefault();
        pending = null;
        io.setStatus(io.t("object.moveTo.cancelled"));
        return true;
      }
      if (event.key === "Enter" && bare && !event.shiftKey) {
        event.preventDefault();
        const held = pending;
        pending = null;
        const target = io.caret();
        if (target) {
          void commitMove(io, { ...held, target, reselect: true });
        }
        return true;
      }
      if (NAVIGATION_KEYS.has(event.key)) return false;
      pending = null;
      io.setStatus("");
      return false;
    },

    pending: (): boolean => pending !== null,

    reset() {
      pending = null;
    },
  };
}
