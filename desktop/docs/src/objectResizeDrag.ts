// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { paintSizeReadout } from "./objectGuides";
import { resizeCommitOrigin, resizeFromDrag, resizeRulesFor, snapResizedBox } from "./objectSnap";
import { dragInObjectSpace, rotatedResizePlacement } from "./objectRotate";
import { TWIPS_PER_INCH } from "./units";

export type ResizeSnapContext = NonNullable<Parameters<typeof snapResizedBox>[1]>;
export type ResizeSnapGuides = ReturnType<typeof snapResizedBox>["guides"];

export interface SizeMeasure {
  unit?: () => { suffix: string } | null | undefined;
  display: (twip: number) => string;
}

export type SizeLabelT = (key: string, vars?: Record<string, string | number>) => string;

export interface ResizeDragPage {
  overlay?: HTMLElement | null;
}

export interface ResizeDragSelection {
  node: string;
  kind: string;
  ref: { root: string };
  canResize?: boolean;
  anchored?: boolean;
  locksAspectRatio?: boolean;
}

export interface ResizeDragRecord {
  node: string;
  root: string;
  handleKind: number;
  page: ResizeDragPage;
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
  startW: number;
  startH: number;
  degrees: number;
  anchored: boolean;
  kind: string;
  locksAspect: boolean;
  lastX: number;
  lastY: number;
  lastW: number;
  lastH: number;
  aspect: number;
  preview: HTMLDivElement;
  snap: ResizeSnapContext | null | undefined;
  guideEls: unknown;
  readout?: HTMLElement;
}

export interface ObjectResizeDragIo {
  doc(): WasmDocument | null;
  selection(): ResizeDragSelection | null;
  scaleOf(page: ResizeDragPage): { rect: DOMRect; sx: number; sy: number };
  snapContextFor(page: ResizeDragPage): ResizeSnapContext | null | undefined;
  paintSnapGuides(drag: ResizeDragRecord, guides: ResizeSnapGuides): void;
  clearSnapGuides(drag: ResizeDragRecord): void;
  runEdit(thunk: () => unknown, options?: { gate?: boolean }): unknown;
  setStatus(text: string, kind?: string): void;
  t: SizeLabelT;
  measure?: () => SizeMeasure | null | undefined;
  drawSelection(): void;
  focusEditorSurface(): void;
  hideLinkChip(): void;
  resetPointerGesture(): void;
  reviewMode(): string;
  blockMutationInViewing(): void;
}

const EMU_PER_TWIP = 635;

export const MIN_OBJECT_TWIP = 144;

export function sizeLabel(t: SizeLabelT, widthTwip: number, heightTwip: number, measure: SizeMeasure | null | undefined = null): string {
  const row = measure?.unit?.();
  if (measure && row) {
    return t("pageSetup.dimensions", {
      width: measure.display(widthTwip),
      height: measure.display(heightTwip),
      unit: row.suffix,
    });
  }
  const inches = (twip: number) => (twip / TWIPS_PER_INCH).toFixed(2);
  return t("pageSetup.dimensions", {
    width: inches(widthTwip),
    height: inches(heightTwip),
    unit: "in",
  });
}

export function createObjectResizeDrag(io: ObjectResizeDragIo) {
  let drag: ResizeDragRecord | null = null;

  function start(event: PointerEvent, page: ResizeDragPage, node: string, handleKind: number): void {
    const selection = io.selection();
    if (!io.doc() || !selection || selection.node !== node || !selection.canResize) return;
    event.preventDefault();
    event.stopPropagation();
    if (io.reviewMode() === "viewing") {
      io.blockMutationInViewing();
      return;
    }
    if (io.reviewMode() === "suggesting") {
      io.setStatus(io.t("object.resize.notTracked"), "error");
      return;
    }
    io.focusEditorSurface();
    io.hideLinkChip();
    io.resetPointerGesture();
    const frame = io.doc()!.objectFrame?.(node) ?? [];
    if (frame.length < 6) return;
    const [, x, y, w, h, milliDegrees] = frame;
    const degrees = milliDegrees / 1000;
    const preview = document.createElement("div");
    preview.className = "object-resize-preview";
    const { sx, sy } = io.scaleOf(page);
    preview.style.left = `${x * sx}px`;
    preview.style.top = `${y * sy}px`;
    preview.style.width = `${w * sx}px`;
    preview.style.height = `${h * sy}px`;
    if (degrees) preview.style.transform = `rotate(${degrees}deg)`;
    if (!page.overlay) return;
    page.overlay.appendChild(preview);
    drag = {
      node,
      root: io.selection()!.ref.root,
      handleKind,
      page,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: x,
      startY: y,
      startW: w,
      startH: h,
      degrees,
      anchored: io.selection()!.anchored === true,
      kind: io.selection()!.kind,
      locksAspect: io.selection()!.locksAspectRatio === true,
      lastX: x,
      lastY: y,
      lastW: w,
      lastH: h,
      aspect: h > 0 ? w / h : 1,
      preview,
      snap: io.snapContextFor(page),
      guideEls: null,
    };
    page.overlay?.setPointerCapture?.(event.pointerId);
  }

  function update(event: PointerEvent): void {
    if (!drag) return;
    const { sx, sy } = io.scaleOf(drag.page);
    const local = dragInObjectSpace(
      (event.clientX - drag.startClientX) / sx,
      (event.clientY - drag.startClientY) / sy,
      drag.degrees,
    );
    const dxTwip = Math.round(local.dx);
    const dyTwip = Math.round(local.dy);
    const { shiftKey, ctrlKey, metaKey } = event;
    const modifiers = { kind: drag.kind, locksAspect: drag.locksAspect, shiftKey, ctrlKey, metaKey };
    const box = resizeFromDrag(
      { x: drag.startX, y: drag.startY, w: drag.startW, h: drag.startH, aspect: drag.aspect },
      drag.handleKind,
      dxTwip,
      dyTwip,
      resizeRulesFor(modifiers, MIN_OBJECT_TWIP),
    );
    const placed = rotatedResizePlacement(
      box,
      { x: drag.startX, y: drag.startY, w: drag.startW, h: drag.startH },
      drag.handleKind,
      drag.degrees,
      box.fromCentre,
    );
    const { box: snapped, guides } = snapResizedBox(
      { ...box, ...placed },
      event.altKey || drag.degrees ? null : drag.snap,
      MIN_OBJECT_TWIP,
    );
    const { x: newX, y: newY, w: newW, h: newH } = snapped;
    io.paintSnapGuides(drag, guides);
    drag.lastX = newX;
    drag.lastY = newY;
    drag.lastW = newW;
    drag.lastH = newH;
    drag.preview.style.left = `${newX * sx}px`;
    drag.preview.style.top = `${newY * sy}px`;
    drag.preview.style.width = `${newW * sx}px`;
    drag.preview.style.height = `${newH * sy}px`;
    drag.readout = paintSizeReadout(drag.preview, sizeLabel(io.t, newW, newH, io.measure?.()));
    event.preventDefault();
  }

  function finish(event: Event): boolean {
    if (!drag) return false;
    const held = drag;
    drag = null;
    held.preview.remove();
    io.clearSnapGuides(held);
    event.preventDefault();
    const changed =
      Math.abs(held.lastX - held.startX) >= 8 ||
      Math.abs(held.lastY - held.startY) >= 8 ||
      Math.abs(held.lastW - held.startW) >= 8 ||
      Math.abs(held.lastH - held.startH) >= 8;
    if (changed) {
      const origin = resizeCommitOrigin(
        { x: held.lastX, y: held.lastY },
        { x: held.startX, y: held.startY },
        held.anchored,
      );
      io.runEdit(
        () =>
          io.doc()!.resizeObject(
            held.root,
            origin.x * EMU_PER_TWIP,
            origin.y * EMU_PER_TWIP,
            held.lastW * EMU_PER_TWIP,
            held.lastH * EMU_PER_TWIP,
          ),
        { gate: true },
      );
    } else {
      io.drawSelection();
    }
    return true;
  }

  function cancel(): void {
    if (!drag) return;
    drag.preview.remove();
    io.clearSnapGuides(drag);
    drag = null;
    io.drawSelection();
  }

  return {
    start,
    update,
    finish,
    cancel,
    active: () => drag !== null,
    record: () => drag,
  };
}
