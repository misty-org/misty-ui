// SPDX-License-Identifier: Apache-2.0

import { closePopover, registerPopover } from "./popoverManager";
import { fitPageIndex, fitZoomFactor, parseZoomInput, reflectZoomMenu } from "./viewZoom";
import { TWIPS_PER_INCH } from "./units";
import { anchorPoint, anchorScrollDelta, captureAnchor, sideGutterScroll } from "./zoomAnchor";
import { createPageInView } from "./pageInView";
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { editorSignal } from "./domRoot";
import { currentScope } from "./scope";
import { setDocsUi } from "./docsUiStore";
import { setRootClass } from "./rootState";

type PageInViewEd = Parameters<typeof createPageInView>[0];

export interface ZoomScale {
  rect: DOMRect;
  sx: number;
  sy: number;
}

export interface EditorZoomEd extends PageInViewEd {
  doc: WasmDocument | null;
  selection: { anchor: { node: string; offset: number }; focus: { node: string; offset: number } } | null;
  pages: object[] | null | undefined;
  viewportEl: HTMLElement;
  zoomEl: HTMLInputElement;
  zoomFactor: number;
  zoomMode: string;
  ZOOM_MIN: number;
  ZOOM_MAX: number;
  BASE_DPI: number;
  rulerView: { builtForPage(): number | null | undefined };
  viewZoom: { reflect(): void };
  scaleOf(page: object): ZoomScale;
  pageFromClientPoint(x: number, y: number): object | null | undefined;
  setZoom(factor: number, restoreFocus?: boolean): void;
  setZoomMode(mode: string, restoreFocus?: boolean): void;
  stepZoom(dir: number): void;
  focusEditorSurface(): void;
  updatePageWindow(options: { force?: boolean }): void;
  paintPagesInView(): void;
  renderAll(): Promise<unknown> | unknown;
  handleFile(file: File | undefined): Promise<unknown>;
  setStatus(text: string, kind?: string): void;
}

export function createZoom(ed: EditorZoomEd) {
  const scope = currentScope();
  const signal = editorSignal();
  const clampZoom = (z: number) => Math.min(ed.ZOOM_MAX, Math.max(ed.ZOOM_MIN, z));

  function computeFitZoom(mode: string) {
    if (!ed.doc) return ed.zoomFactor;
    const size = ed.doc.pageSize(fitPageIndex(ed.rulerView.builtForPage() ?? 0, ed.doc.pageCount));
    const factor = fitZoomFactor(mode, size, ed.viewportEl.getBoundingClientRect(), { dpi: ed.BASE_DPI, twipsPerInch: TWIPS_PER_INCH });
    size.free();
    return clampZoom(factor);
  }

  let laidOutAt: number | null = null;
  let laidOutDoc: WasmDocument | null = null;
  let wheelPointer: { x: number; y: number } | null = null;
  let restorePending = false;

  function captureZoomAnchor() {
    const pages = ed.pages;
    if (!ed.doc || !pages?.length) return null;
    const view = ed.viewportEl.getBoundingClientRect();
    let caret: { x: number; y: number; page: object } | null = null;
    const focus = ed.selection?.focus;
    if (focus) {
      const flat = ed.doc.caretRect(focus.node, focus.offset);
      const page = flat.length >= 5 ? pages[flat[0] - 1] : null;
      if (page) {
        const { rect, sx, sy } = ed.scaleOf(page);
        caret = { x: rect.left + flat[1] * sx, y: rect.top + (flat[2] + flat[4] / 2) * sy, page };
      }
    }
    const at = anchorPoint(wheelPointer, caret, view);
    wheelPointer = null;
    const page = at.source === "caret" ? caret!.page : ed.pageFromClientPoint(at.x, at.y);
    if (!page) return null;
    const { rect, sx, sy } = ed.scaleOf(page);
    return captureAnchor(pages.indexOf(page), rect, sx, sy, at);
  }

  function restoreZoomAnchor(anchor: NonNullable<ReturnType<typeof captureZoomAnchor>>) {
    const page = ed.pages?.[anchor.pageIndex];
    if (!page) return;
    const { rect, sx, sy } = ed.scaleOf(page);
    const { dx, dy } = anchorScrollDelta(anchor, rect, sx, sy);
    ed.viewportEl.scrollLeft += dx;
    ed.viewportEl.scrollTop += dy;
    const view = ed.viewportEl.getBoundingClientRect();
    const left = view.left + ed.viewportEl.clientLeft;
    const now = ed.scaleOf(page).rect;
    ed.viewportEl.scrollLeft += sideGutterScroll(now, { left, right: left + ed.viewportEl.clientWidth });
  }

  function noteZoomForAnchor() {
    const factor = ed.zoomFactor;
    if (laidOutAt !== null && laidOutDoc === ed.doc && Math.abs(factor - laidOutAt) > 1e-6 && !restorePending) {
      const anchor = captureZoomAnchor();
      if (anchor) {
        restorePending = true;
        queueMicrotask(() => {
          restorePending = false;
          restoreZoomAnchor(anchor);
        });
      }
    }
    if (ed.pages?.length) {
      laidOutAt = factor;
      laidOutDoc = ed.doc;
    }
    wheelPointer = null;
  }

  function updateZoomDisplay() {
    noteZoomForAnchor();
    setDocsUi({ zoomPct: Math.round(ed.zoomFactor * 100), zoomMode: ed.zoomMode }, scope);
    ed.viewZoom.reflect();
  }

  ed.viewportEl.addEventListener(
    "wheel",
    (e) => {
      if (!(e.ctrlKey || e.metaKey) || !ed.doc) return;
      e.preventDefault();
      const base = ed.zoomMode === "custom" ? ed.zoomFactor : computeFitZoom(ed.zoomMode);
      wheelPointer = { x: e.clientX, y: e.clientY };
      ed.setZoom(clampZoom(base * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    },
    { passive: false },
  );

  let fitResizeRaf = 0;
  window.addEventListener("resize", () => {
    if (ed.zoomMode === "custom") {
      ed.updatePageWindow({ force: true });
      ed.paintPagesInView();
      return;
    }
    cancelAnimationFrame(fitResizeRaf);
    fitResizeRaf = requestAnimationFrame(() => ed.renderAll());
  }, { signal });

  const carriesFiles = (event: DragEvent) => [...(event.dataTransfer?.types ?? [])].includes("Files");
  const setDragging = (on: boolean) => setRootClass("body", "file-dragging", on);
  document.addEventListener("dragover", (event) => {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    setDragging(true);
  }, { signal });
  document.addEventListener("dragleave", (event) => {
    if (!event.relatedTarget) setDragging(false);
  }, { signal });
  document.addEventListener("drop", (event) => {
    if (!carriesFiles(event)) return;
    event.preventDefault();
    setDragging(false);
    ed.handleFile(event.dataTransfer?.files?.[0]).catch((err) => {
      console.error("open failed:", err);
      ed.setStatus("That file could not be opened", "error");
    });
  }, { signal });

  createPageInView(ed);

  const zoomMenu = { close: () => {}, open: () => {}, isOpen: () => false };
  return { clampZoom, computeFitZoom, updateZoomDisplay, zoomMenu };
}
