// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";
import {
  SHIFT_SNAP_DEGREES,
  normaliseDegrees,
  pointerAngle,
  snapRotation,
  type RotatePoint,
} from "./objectRotate";
import { currentScope, defineSlice } from "./scope";

export const objectRotateSlice = defineSlice("objectRotate", () => ({
  overlay: null as HTMLElement | null,
  box: { left: 0, top: 0, width: 0, height: 0 },
  degrees: 0,
  readout: "",
}));

export interface ObjectRotateSelection {
  mode?: string;
  canRotate?: boolean;
  node?: string;
}

export interface ObjectRotatePage {
  overlay?: HTMLElement | null;
}

export interface ObjectRotateDragIo {
  doc: () => WasmDocument | null | undefined;
  selection: () => ObjectRotateSelection | null | undefined;
  scaleOf: (page: ObjectRotatePage) => { rect: DOMRect; sx: number; sy: number };
  runEdit: (thunk: () => unknown, options?: object) => unknown;
  setStatus: (text: string, kind?: string) => void;
  t: (key: string, vars?: Record<string, unknown>) => string;
  drawSelection: () => void;
  focusEditorSurface: () => void;
  reviewMode: () => string;
  blockMutationInViewing: () => void;
}

interface ObjectRotateSession {
  node: string;
  page: ObjectRotatePage;
  grip: Element | null;
  centre: RotatePoint;
  overlayRect: DOMRect;
  startDegrees: number;
  grabOffset: number;
  degrees: number;
}

export function createObjectRotateDrag(io: ObjectRotateDragIo) {
  const scope = currentScope();
  let session: ObjectRotateSession | null = null;

  function rotatable(): boolean {
    const selection = io.selection();
    if (!io.doc() || !selection || selection.mode !== "selected" || !selection.canRotate) {
      return false;
    }
    if (io.reviewMode() === "viewing") {
      io.blockMutationInViewing();
      return false;
    }
    if (io.reviewMode() === "suggesting") {
      io.setStatus(io.t("object.rotate.notTracked"), "error");
      return false;
    }
    return true;
  }

  function frameOf(node: string): Int32Array | number[] | null {
    const frame: Int32Array | number[] = io.doc()?.objectFrame?.(node) ?? [];
    return frame.length >= 6 ? frame : null;
  }

  function reflect(degrees: number) {
    if (!session) return;
    const rounded = Math.round(degrees);
    session.grip?.setAttribute("aria-valuenow", String(rounded));
    objectRotateSlice.set(scope, { degrees, readout: io.t("object.rotate.degrees", { degrees: rounded }) });
  }

  function start(event: PointerEvent, page: ObjectRotatePage, node: string) {
    if (!rotatable() || io.selection()?.node !== node) return;
    event.preventDefault();
    event.stopPropagation();
    const frame = frameOf(node);
    if (!frame) return;
    io.focusEditorSurface();
    const { sx, sy } = io.scaleOf(page);
    const [, x = 0, y = 0, w = 0, h = 0, milliDegrees = 0] = frame;
    objectRotateSlice.set(scope, {
      overlay: page.overlay,
      box: { left: x * sx, top: y * sy, width: w * sx, height: h * sy },
    });
    if (!page.overlay) return;
    const live: ObjectRotateSession = {
      node,
      page,
      grip: event.currentTarget instanceof Element ? event.currentTarget : null,
      centre: { x: (x + w / 2) * sx, y: (y + h / 2) * sy },
      overlayRect: page.overlay.getBoundingClientRect(),
      startDegrees: milliDegrees / 1000,
      grabOffset: 0,
      degrees: milliDegrees / 1000,
    };
    session = live;
    live.grabOffset = normaliseDegrees(
      live.startDegrees - pointerAngle(live.centre, pointerIn(live, event)),
    );
    reflect(live.degrees);
    page.overlay?.setPointerCapture?.(event.pointerId);
  }

  function pointerIn(live: ObjectRotateSession, event: PointerEvent): RotatePoint {
    return {
      x: event.clientX - live.overlayRect.left,
      y: event.clientY - live.overlayRect.top,
    };
  }

  function update(event: PointerEvent) {
    if (!session) return;
    const raw = pointerAngle(session.centre, pointerIn(session, event)) + session.grabOffset;
    session.degrees = snapRotation(raw, event.shiftKey === true);
    reflect(session.degrees);
    event.preventDefault();
  }

  function finish(event?: Event | null): boolean {
    if (!session) return false;
    const { node, degrees, startDegrees } = session;
    session = null;
    objectRotateSlice.set(scope, { overlay: null });
    event?.preventDefault?.();
    if (Math.abs(degrees - startDegrees) < 0.5) {
      io.drawSelection();
      return true;
    }
    apply(node, degrees);
    return true;
  }

  function cancel(): boolean {
    if (!session) return false;
    objectRotateSlice.set(scope, { overlay: null });
    session = null;
    io.drawSelection();
    return true;
  }

  function apply(node: string, degrees: number) {
    io.runEdit(() => io.doc()?.setObjectRotation(node, normaliseDegrees(degrees)), { gate: true });
    io.setStatus(io.t("object.rotate.applied", { degrees: Math.round(normaliseDegrees(degrees)) }));
  }

  function onKey(event: KeyboardEvent) {
    if (!rotatable()) return;
    const node = io.selection()?.node ?? "";
    const frame = frameOf(node);
    if (!frame) return;
    const current = (frame[5] ?? 0) / 1000;
    const step = event.shiftKey ? SHIFT_SNAP_DEGREES : 1;
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = current + step;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = current - step;
    else if (event.key === "Home") next = 0;
    if (next === null) return;
    event.preventDefault();
    event.stopPropagation();
    apply(node, next);
  }

  return {
    start,
    update,
    finish,
    cancel,
    onKey,
    active: (): boolean => session !== null,
  };
}
