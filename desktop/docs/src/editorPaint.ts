// SPDX-License-Identifier: Apache-2.0

import { PAGE_WINDOW_OVERSCAN_PX, pageClientRect, pageRangeAt, scrollToDoc } from "./pageScroll";
import { pageBandLeft } from "./pageScroll";
import type { buildPageBand } from "./pageScroll";
import type { PageBitmap, WasmDocument } from "../pkg/misty_docs_wasm";

export interface PaintPageWrap extends HTMLDivElement {
  __pageIndex?: number;
}

export interface PaintPage {
  pageNumber: number;
  wTwip: number;
  hTwip: number;
  wrap: PaintPageWrap | null;
  overlay: HTMLElement | null;
  canvas: HTMLCanvasElement | null;
  visible: boolean;
}

export interface PaintPageWindow {
  first: number;
  last: number;
}

export interface EditorPaintEd {
  doc: WasmDocument | null;
  pages: PaintPage[];
  viewportEl: HTMLElement;
  bandEl: HTMLElement | null;
  pageBandModel: ReturnType<typeof buildPageBand> | null;
  pageWindow: PaintPageWindow;
  bandOffset: number;
  bandTopInScroller: number;
  runningEditBand: unknown;
  spellChecker: { noteWindowChanged(): void };
  pagesPanelView: { sync(): void };
  paintOverlayLayer(): void;
  drawRunningBands(band: unknown): void;
  currentDpi(): number;
}

export function createPaint(ed: EditorPaintEd) {
  const PAGE_VIRTUALIZATION_ROOT_MARGIN = "100% 0px";
  let pageObserver: IntersectionObserver | null = null;

  function ensurePageObserver() {
    if (pageObserver) return pageObserver;
    pageObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const idx = pageIndexOfWrap(entry.target);
          if (idx < 0) continue;
          const page = ed.pages[idx];
          page.visible = entry.isIntersecting;
          if (entry.isIntersecting) paintPageCanvas(page, idx);
          else releasePageCanvas(page);
        }
      },
      { root: ed.viewportEl, rootMargin: PAGE_VIRTUALIZATION_ROOT_MARGIN },
    );
    return pageObserver;
  }

  function pageIndexOfWrap(wrap: Element) {
    const idx = (wrap as PaintPageWrap).__pageIndex;
    return Number.isInteger(idx) && ed.pages[idx!]?.wrap === wrap ? idx! : -1;
  }

  function materializedPages() {
    const out: PaintPage[] = [];
    for (let i = ed.pageWindow.first; i <= ed.pageWindow.last; i++) {
      if (ed.pages[i]?.wrap) out.push(ed.pages[i]);
    }
    return out;
  }

  function pageWindowOverscan() {
    return Math.max(ed.viewportEl.clientHeight, PAGE_WINDOW_OVERSCAN_PX);
  }

  function pageBandTop(index: number) {
    return ed.bandOffset + ed.pageBandModel!.tops[index];
  }

  function virtualPageRect(index: number) {
    return pageClientRect(ed.bandEl!.getBoundingClientRect(), ed.pageBandModel!, index, ed.bandOffset);
  }

  function materializePage(index: number) {
    const page = ed.pages[index];
    if (!page || page.wrap) return;
    const wrap = document.createElement("div") as PaintPageWrap;
    wrap.className = "page-wrap";
    wrap.dataset.pageNumber = String(index + 1);
    wrap.style.width = `${ed.pageBandModel!.widths[index]}px`;
    wrap.style.height = `${ed.pageBandModel!.heights[index]}px`;
    wrap.style.left = `${pageBandLeft(ed.pageBandModel!, index)}px`;
    wrap.style.top = `${pageBandTop(index)}px`;
    wrap.__pageIndex = index;

    const overlay = document.createElement("div");
    overlay.className = "overlay";
    wrap.appendChild(overlay);

    let before: Element | null = null;
    for (const el of ed.bandEl!.children) {
      if (Number((el as HTMLElement).dataset.pageNumber) > index + 1) {
        before = el;
        break;
      }
    }
    ed.bandEl!.insertBefore(wrap, before);
    page.wrap = wrap;
    page.overlay = overlay;
    ensurePageObserver().observe(wrap);
  }

  function dematerializePage(page: PaintPage) {
    if (!page.wrap) return;
    pageObserver?.unobserve(page.wrap);
    page.wrap.remove();
    page.wrap = null;
    page.overlay = null;
    page.canvas = null;
    page.visible = false;
  }

  function updatePageWindow({ force = false }: { force?: boolean } = {}) {
    if (!ed.doc || !ed.pageBandModel || !ed.bandEl) return;
    const viewportHeight = ed.viewportEl.clientHeight;
    const { docY, offset } = scrollToDoc(
      ed.pageBandModel,
      viewportHeight,
      ed.viewportEl.scrollTop - ed.bandTopInScroller,
    );
    const overscan = pageWindowOverscan();
    const range = pageRangeAt(ed.pageBandModel, docY - overscan, docY + viewportHeight + overscan);
    const moved = range.first !== ed.pageWindow.first || range.last !== ed.pageWindow.last;
    if (!force && !moved && offset === ed.bandOffset) return;

    ed.bandOffset = offset;
    const previous = ed.pageWindow;
    ed.pageWindow = range;
    for (let i = previous.first; i <= previous.last; i++) {
      if ((i < range.first || i > range.last) && ed.pages[i]) dematerializePage(ed.pages[i]);
    }
    for (let i = range.first; i <= range.last; i++) {
      materializePage(i);
      ed.pages[i].wrap!.style.top = `${pageBandTop(i)}px`;
    }
    if (moved || force) {
      ed.spellChecker.noteWindowChanged();
      ed.paintOverlayLayer();
      if (ed.runningEditBand) ed.drawRunningBands(ed.runningEditBand);
      ed.pagesPanelView.sync();
    }
  }

  ed.viewportEl.addEventListener("scroll", () => updatePageWindow(), { passive: true });

  function paintPageCanvas(page: PaintPage, index: number) {
    if (!ed.doc || page.canvas) return;
    let bmp: PageBitmap;
    try {
      bmp = ed.doc.renderPage(index, ed.currentDpi());
    } catch (err) {
      console.error(`render page ${index}`, err);
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.className = "page";
    canvas.width = bmp.widthPx;
    canvas.height = bmp.heightPx;
    canvas.getContext("2d")!.putImageData(new ImageData(bmp.rgba as Uint8ClampedArray<ArrayBuffer>, bmp.widthPx, bmp.heightPx), 0, 0);
    bmp.free();
    page.wrap!.insertBefore(canvas, page.overlay);
    page.canvas = canvas;
  }

  function releasePageCanvas(page: PaintPage) {
    if (!page.canvas) return;
    page.canvas.remove();
    page.canvas = null;
  }

  function paintPagesInView() {
    if (!ed.pages.length) return;
    const vr = ed.viewportEl.getBoundingClientRect();
    const margin = vr.height;
    for (let i = ed.pageWindow.first; i <= ed.pageWindow.last; i++) {
      const page = ed.pages[i];
      if (!page?.wrap) continue;
      const r = page.wrap.getBoundingClientRect();
      const onscreen = r.bottom >= vr.top - margin && r.top <= vr.bottom + margin;
      page.visible = onscreen;
      if (onscreen) paintPageCanvas(page, i);
    }
  }

  return {
    materializedPages, pageIndexOfWrap, paintPageCanvas, paintPagesInView, releasePageCanvas,
    updatePageWindow, virtualPageRect,
  };
}
