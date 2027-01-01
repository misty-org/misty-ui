// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { docToScroll, scrollToDoc } from "./pageScroll";
import { scrollLeftFor, scrollTargetFor } from "./scrollIntoView";

export interface EditorScrollPosition {
  node: string;
  offset: number;
}

export interface EditorScrollSelection {
  anchor: EditorScrollPosition;
  focus: EditorScrollPosition;
}

export interface EditorScrollPage {
  wrap?: HTMLElement | null;
  visible?: boolean;
}

export type EditorScrollBandModel = Parameters<typeof scrollToDoc>[0] & {
  tops: ArrayLike<number>;
  scale: number;
};

export type EditorScrollBlock = "nearest" | "center";

export interface EditorScrollEd {
  readonly doc: WasmDocument | null;
  readonly selection: EditorScrollSelection | null;
  readonly pages: EditorScrollPage[];
  readonly pageBandModel: EditorScrollBandModel | null;
  readonly viewportEl: HTMLElement;
  readonly pagesEl: HTMLElement;
  readonly bandTopInScroller: number;
  releasePageCanvas(page: EditorScrollPage): void;
  paintPageCanvas(page: EditorScrollPage, index: number): void;
  scaleOf(page: EditorScrollPage): { sx: number; sy: number };
  updatePageWindow(): void;
  paintPagesInView(): void;
  paintOverlayLayer(): void;
}

export function createScroll(ed: EditorScrollEd) {
  function repaintPage(i: number) {
    const page = ed.pages[i];
    if (!page) return;
    ed.releasePageCanvas(page);
    if (page.visible) ed.paintPageCanvas(page, i);
  }

  const SCROLL_INTO_VIEW_MARGIN = 8;

  function scrollModelRectIntoView(flat: Int32Array | number[] | null | undefined, block: EditorScrollBlock = "nearest") {
    if (!ed.pageBandModel || !flat || flat.length < 5) return false;
    const [pageNumber, , y, , h] = flat;
    const page = ed.pages[pageNumber - 1];
    if (!page) return false;
    const { sy } = ed.scaleOf(page);
    const top = ed.pageBandModel.tops[pageNumber - 1] + y * sy;
    const bottom = top + Math.max(1, h * sy);
    const viewportHeight = ed.viewportEl.clientHeight;
    const { docY } = scrollToDoc(ed.pageBandModel, viewportHeight, ed.viewportEl.scrollTop - ed.bandTopInScroller);
    let wanted = docY;
    const margin = SCROLL_INTO_VIEW_MARGIN;
    if (block === "center") wanted = top + (bottom - top) / 2 - viewportHeight / 2;
    else if (top < docY) wanted = top - margin;
    else if (bottom > docY + viewportHeight) wanted = bottom - viewportHeight + margin;
    else return false;
    const target = ed.bandTopInScroller + docToScroll(ed.pageBandModel, viewportHeight, Math.max(0, wanted));
    const max = Math.max(0, ed.viewportEl.scrollHeight - ed.viewportEl.clientHeight);
    ed.viewportEl.scrollTo({ top: Math.max(0, Math.min(max, target)), behavior: "auto" });
    ed.updatePageWindow();
    ed.paintPagesInView();
    return true;
  }

  function selectionModelRect() {
    if (!ed.doc || !ed.selection) return null;
    const { anchor, focus } = ed.selection;
    if (anchor.node !== focus.node || anchor.offset !== focus.offset) {
      const rects = ed.doc.selectionRects(anchor.node, anchor.offset, focus.node, focus.offset);
      if (rects.length >= 5) return rects.slice(0, 5);
    }
    const caret = ed.doc.caretRect(focus.node, focus.offset);
    return caret.length >= 5 ? caret.slice(0, 5) : null;
  }

  function scrollOverlayIntoView(marker: Element | null | undefined, block: EditorScrollBlock = "nearest") {
    if (!marker) return;
    scrollMarkerIntoViewX(marker);
    const target = scrollTargetFor({
      marker: marker.getBoundingClientRect(),
      viewport: ed.viewportEl.getBoundingClientRect(),
      current: ed.viewportEl.scrollTop,
      max: Math.max(0, ed.viewportEl.scrollHeight - ed.viewportEl.clientHeight),
      scale: ed.pageBandModel?.scale ?? 1,
      block,
      margin: SCROLL_INTO_VIEW_MARGIN,
    });
    if (target !== null) ed.viewportEl.scrollTo({ top: target, behavior: "auto" });
  }

  function scrollMarkerIntoViewX(marker: Element | null | undefined) {
    if (!marker || ed.viewportEl.scrollWidth <= ed.viewportEl.clientWidth) return;
    const { left } = ed.viewportEl.getBoundingClientRect();
    const max = ed.viewportEl.scrollWidth - ed.viewportEl.clientWidth;
    const viewport = { left, right: left + ed.viewportEl.clientWidth };
    const target = scrollLeftFor({ marker: marker.getBoundingClientRect(), viewport, current: ed.viewportEl.scrollLeft, max, margin: SCROLL_INTO_VIEW_MARGIN });
    if (target !== null) ed.viewportEl.scrollLeft = target;
  }

  function scrollCaretIntoView(block: EditorScrollBlock = "nearest") {
    const marker = ed.pagesEl.querySelector(".overlay .caret");
    if (!marker || (ed.pageBandModel?.scale ?? 0) > 1) {
      if (scrollModelRectIntoView(selectionModelRect(), block)) ed.paintOverlayLayer();
      return scrollMarkerIntoViewX(ed.pagesEl.querySelector(".overlay .caret"));
    }
    scrollOverlayIntoView(marker, block);
  }

  function scrollReviewSelectionIntoView() {
    const marker =
      ed.pagesEl.querySelector(".overlay .review-comment-marker-active, .overlay .review-revision-marker-active")
      || ed.pagesEl.querySelector(".overlay .highlight")
      || ed.pagesEl.querySelector(".overlay .caret");
    if (!marker || (ed.pageBandModel?.scale ?? 0) > 1) {
      if (scrollModelRectIntoView(selectionModelRect(), "nearest")) ed.paintOverlayLayer();
      return;
    }
    scrollOverlayIntoView(marker, "nearest");
  }

  function scrollFindMatchIntoView() {
    const marker = ed.pagesEl.querySelector(".overlay .highlight");
    if (!marker || (ed.pageBandModel?.scale ?? 0) > 1) {
      if (scrollModelRectIntoView(selectionModelRect(), "center")) ed.paintOverlayLayer();
      return scrollMarkerIntoViewX(ed.pagesEl.querySelector(".overlay .highlight"));
    }
    scrollOverlayIntoView(marker, "center");
  }

  return {
    repaintPage, scrollCaretIntoView, scrollFindMatchIntoView, scrollModelRectIntoView,
    scrollOverlayIntoView, scrollReviewSelectionIntoView, selectionModelRect,
  };
}
