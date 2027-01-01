// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { toggleTextCheckboxAt } from "./textCheckbox";
import { smallestContaining } from "./reviewAnchor";
import { reviewAuthorColor, reviewAuthorKey, reviewCommentTooltip, reviewRevisionTooltip } from "./reviewLabels";

export interface EditorSelectionPosition {
  node: string;
  offset: number;
}

export interface EditorSelectionSelection {
  anchor: EditorSelectionPosition;
  focus: EditorSelectionPosition;
}

export interface EditorSelectionPage {
  pageNumber: number;
  wTwip: number;
  hTwip: number;
  overlay?: HTMLElement | null;
}

export interface EditorSelectionObjectSelection {
  node: string;
  mode: string;
}

export interface EditorSelectionReviewComment {
  [key: string]: unknown;
  id: string;
  author?: unknown;
  initials?: unknown;
  resolved?: boolean;
  anchor?: { node: string; start?: unknown; end?: unknown } | null;
}

export interface EditorSelectionReviewRevision {
  [key: string]: unknown;
  id?: string | number;
  author?: unknown;
  initials?: unknown;
  kind?: string;
  anchor?: { node?: string; start?: unknown; end?: unknown } | null;
  groupId?: string | null;
  movePair?: { fromStart?: string | null; toStart?: string | null } | null;
}

export interface EditorSelectionReviewAnchor {
  node: string;
  start: number;
  end: number;
  itemId: string;
  type: string;
  dataId: string | null;
}

export interface EditorSelectionRevisionRange {
  startNode: string;
  startOffset: number;
  endNode: string;
  endOffset: number;
}

export interface EditorSelectionEd {
  readonly doc: WasmDocument | null;
  readonly selection: EditorSelectionSelection | null;
  objectSelection: EditorSelectionObjectSelection | null;
  readonly runningEditBand: string | null;
  readonly runningEditPage: number | null;
  readonly pages: EditorSelectionPage[];
  readonly pageWindow: { first: number; last: number };
  activeReviewItemId: string | null;
  activeReviewCommentId: string | null;
  reviewSidebarPreference: boolean | null;
  reviewColumnStartMemo: Map<string, number>;
  readonly reviewAnchorIndex: EditorSelectionReviewAnchor[];
  readonly reviewDisplay: {
    overlay(): { changeBars: boolean; commentMarkers: boolean; revisionMarkers: boolean };
    paintChangeBars(revisions: EditorSelectionReviewRevision[]): void;
  };
  scaleOf(page: EditorSelectionPage): { rect: DOMRect; sx: number; sy: number };
  runEdit(edit: () => EditResult): Promise<unknown>;
  editRunningContent(band: string, page: EditorSelectionPage): unknown;
  setRunningContext(band: string, page: EditorSelectionPage): void;
  exitRunningEdit(): void;
  updateObjectSelectionState(): void;
  updateObjectContextBar(): void;
  scheduleReviewMarginRender(): void;
  readReviewData(doc: WasmDocument): {
    comments?: EditorSelectionReviewComment[] | null;
    revisions?: EditorSelectionReviewRevision[] | null;
  };
  place(flat: ArrayLike<number>, className: string): HTMLElement | null;
  revisionRange(revision: EditorSelectionReviewRevision): EditorSelectionRevisionRange | null;
  paragraphRevisionRects(revision: EditorSelectionReviewRevision): number[];
  showReviewInlineCard(revision: EditorSelectionReviewRevision, el: HTMLElement, pinned: boolean): void;
  scheduleReviewInlineCardHide(): void;
}

export function createSelection(ed: EditorSelectionEd) {
  function pointToTwip(page: EditorSelectionPage, event: { clientX: number; clientY: number }) {
    const { rect, sx, sy } = ed.scaleOf(page);
    return {
      x: Math.max(0, Math.min(page.wTwip, Math.round((event.clientX - rect.left) / sx))),
      y: Math.max(0, Math.min(page.hTwip, Math.round((event.clientY - rect.top) / sy))),
    };
  }

  function currentStoryKey() {
    if (ed.objectSelection?.mode === "editing") return `object:${ed.objectSelection.node}`;
    if (ed.runningEditBand) return `running:${ed.runningEditBand}:${ed.runningEditPage}`;
    return "body";
  }

  function toggleFormCheckboxAt(node: string | null | undefined, offset?: number | null) {
    if (!ed.doc || !node) return false;
    let control: string | null = null;
    try {
      control = ed.doc.formCheckboxAt(node, offset ?? 0) ?? null;
    } catch {
      return false;
    }
    if (!control) return toggleTextCheckboxAt(ed.doc, node, offset, ed.runEdit);
    const checkbox = control;
    ed.runEdit(() => ed.doc!.toggleFormCheckbox(checkbox));
    return true;
  }

  function anchorAt(page: EditorSelectionPage, event: { clientX: number; clientY: number }): EditorSelectionPosition | null {
    const { x, y } = pointToTwip(page, event);
    if (ed.objectSelection?.mode === "editing") {
      if (pointInsideObject(ed.objectSelection.node, page, x, y)) {
        const inBox = ed.doc!.textBoxHitTest(page.pageNumber, x, y);
        if (inBox) {
          const anchor = { node: inBox.node, offset: inBox.offset };
          inBox.free?.();
          return anchor;
        }
        return null;
      }
      exitObjectEditMode();
    }
    if (ed.runningEditBand) {
      const hit = ed.doc!.resolveClick(page.pageNumber, x, y);
      if (!hit) return null;
      const anchor = { node: hit.node, offset: hit.offset };
      const band = hit.band;
      hit.free?.();
      if (band) {
        if (!anchor.node) {
          void ed.editRunningContent(band, page);
          return null;
        }
        if (band !== ed.runningEditBand || page.pageNumber !== ed.runningEditPage) {
          ed.setRunningContext(band, page);
        }
        return anchor;
      }
      ed.exitRunningEdit();
      return anchor;
    }
    const hit = ed.doc!.hitTest(page.pageNumber, x, y);
    if (!hit) return null;
    const anchor = { node: hit.node, offset: hit.offset };
    hit.free();
    return anchor;
  }

  function pointInsideObject(node: string | null | undefined, page: EditorSelectionPage, x: number, y: number) {
    if (!ed.doc || !node) return false;
    let rect: ArrayLike<number> = [];
    try {
      rect = ed.doc.objectRect(node);
    } catch {
      return false;
    }
    if (rect.length < 5 || rect[0] !== page.pageNumber) return false;
    return x >= rect[1] && x <= rect[1] + rect[3] && y >= rect[2] && y <= rect[2] + rect[4];
  }

  function exitObjectEditMode() {
    if (!ed.objectSelection) return;
    ed.objectSelection = null;
    ed.updateObjectSelectionState();
    ed.updateObjectContextBar();
  }

  function clearOverlays() {
    for (let i = ed.pageWindow.first; i <= ed.pageWindow.last; i++) {
      const overlay = ed.pages[i]?.overlay;
      overlay?.replaceChildren(...overlay.querySelectorAll(":scope > .object-resize-preview, :scope > .object-rotate-preview"));
    }
  }

  function reviewComments(): EditorSelectionReviewComment[] {
    if (!ed.doc) return [];
    try { return JSON.parse(ed.doc.listComments()) ?? []; } catch { return []; }
  }

  function reviewCommentAtAnchor(anchor: EditorSelectionPosition | null | undefined) {
    if (!anchor?.node) return null;
    for (const comment of reviewComments()) {
      const explicitlyOpen = ed.activeReviewItemId === `comment:${comment.id}`;
      if ((comment.resolved && !explicitlyOpen) || !comment.anchor?.node) continue;
      if (comment.anchor.node !== anchor.node) continue;
      const start = Number(comment.anchor.start) || 0;
      const end = Number(comment.anchor.end) || 0;
      if (anchor.offset >= start && anchor.offset <= end) return comment;
    }
    return null;
  }

  function reviewItemForExactSelection() {
    const a = ed.selection?.anchor;
    const f = ed.selection?.focus;
    if (!a || !f || a.node !== f.node) return null;
    const lo = Math.min(a.offset, f.offset);
    const hi = Math.max(a.offset, f.offset);
    if (lo === hi) return null;
    for (const entry of ed.reviewAnchorIndex) {
      if (entry.node === a.node && entry.start === lo && entry.end === hi) return entry;
    }
    return null;
  }

  function syncActiveReviewCommentToCaret(anchor: EditorSelectionPosition | null | undefined) {
    const exact = reviewItemForExactSelection();
    if (exact) {
      ed.activeReviewItemId = exact.itemId;
      ed.activeReviewCommentId = exact.type === "comment" ? exact.dataId : null;
      ed.reviewSidebarPreference = true;
      ed.scheduleReviewMarginRender();
      return;
    }
    const comment = reviewCommentAtAnchor(anchor);
    if (comment) {
      ed.activeReviewCommentId = comment.id;
      ed.activeReviewItemId = `comment:${comment.id}`;
      ed.reviewSidebarPreference = true;
      ed.scheduleReviewMarginRender();
      return;
    }
    if (!anchor?.node) return;
    const best = smallestContaining(ed.reviewAnchorIndex, anchor.node, Number(anchor.offset) || 0);
    if (!best || best.itemId === ed.activeReviewItemId) return;
    ed.activeReviewItemId = best.itemId;
    ed.reviewSidebarPreference = true;
    ed.scheduleReviewMarginRender();
  }

  function paintReviewMarkers() {
    if (!ed.doc) return;
    ed.reviewColumnStartMemo = new Map();
    const summary = ed.readReviewData(ed.doc);
    const overlay = ed.reviewDisplay.overlay();
    if (overlay.changeBars) ed.reviewDisplay.paintChangeBars(summary.revisions ?? []);
    for (const comment of overlay.commentMarkers ? summary.comments ?? [] : []) {
      const explicitlyOpen = ed.activeReviewItemId === `comment:${comment.id}`;
      if ((comment.resolved && !explicitlyOpen) || !comment.anchor?.node) continue;
      const { node, start, end } = comment.anchor;
      const rects = ed.doc.selectionRects(node, Number(start) || 0, node, Number(end) || 0);
      const color = reviewAuthorColor(reviewAuthorKey(comment));
      const tooltip = reviewCommentTooltip(comment);
      for (let i = 0; i < rects.length; i += 5) {
        const el = ed.place(rects.slice(i, i + 5), ed.activeReviewCommentId === comment.id ? "review-comment-marker review-comment-marker-active" : "review-comment-marker");
        if (el) {
          el.dataset.reviewCommentId = comment.id;
          el.style.setProperty("--review-author-color", color);
          el.title = tooltip;
        }
      }
    }
    for (const revision of overlay.revisionMarkers ? summary.revisions ?? [] : []) {
      const range = ed.revisionRange(revision);
      if (!range) continue;
      const paragraphLevel = revision.kind === "paragraph_format"
        || revision.kind === "paragraph_mark_insertion"
        || revision.kind === "paragraph_mark_deletion";
      const deletionLike = revision.kind === "deletion"
        || revision.kind === "move_from"
        || revision.kind === "paragraph_mark_deletion";
      let rects = paragraphLevel
        ? ed.paragraphRevisionRects(revision)
        : ed.doc.selectionRects(range.startNode, range.startOffset, range.endNode, range.endOffset);
      if (!paragraphLevel && rects.length < 5 && deletionLike && range.startNode === range.endNode) {
        rects = ed.doc.caretRect(range.startNode, range.startOffset);
      }
      const moveItemId = revision.movePair?.fromStart && revision.movePair?.toStart
        ? `revision:move:${revision.movePair.fromStart}:${revision.movePair.toStart}`
        : null;
      const activeIds = [
        moveItemId,
        revision.groupId ? `revision:${revision.groupId}` : null,
        `revision:${revision.id}`,
      ];
      const active = ed.activeReviewItemId != null && activeIds.filter(Boolean).includes(ed.activeReviewItemId)
        ? " review-revision-marker-active"
        : "";
      const kind = `${revision.kind === "paragraph_format"
      ? "review-revision-marker review-paragraph-format-bar"
      : paragraphLevel
        ? `review-revision-marker review-paragraph-mark-marker ${deletionLike ? "review-paragraph-mark-deleted" : "review-paragraph-mark-inserted"}`
        : deletionLike
          ? "review-revision-marker review-deletion-marker"
          : "review-revision-marker review-insertion-marker"}${active}`;
      const color = reviewAuthorColor(reviewAuthorKey(revision));
      const tooltip = reviewRevisionTooltip(revision);
      for (let i = 0; i < rects.length; i += 5) {
        const el = ed.place(rects.slice(i, i + 5), kind);
        if (el) {
          el.style.setProperty("--review-author-color", color);
          el.title = tooltip;
          el.dataset.reviewRevisionId = String(revision.id ?? "");
          el.addEventListener("mouseenter", () => ed.showReviewInlineCard(revision, el, false));
          el.addEventListener("mouseleave", () => ed.scheduleReviewInlineCardHide());
          el.addEventListener("pointerdown", () => ed.showReviewInlineCard(revision, el, true));
        }
      }
    }
  }

  return {
    anchorAt, clearOverlays, currentStoryKey, paintReviewMarkers, pointInsideObject, pointToTwip,
    syncActiveReviewCommentToCaret, toggleFormCheckboxAt,
  };
}
