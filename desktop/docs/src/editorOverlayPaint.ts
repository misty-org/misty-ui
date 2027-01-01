// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";

export interface OverlayPaintPosition {
  node: string;
  offset: number;
}

export interface OverlayPaintSelection {
  anchor: OverlayPaintPosition;
  focus: OverlayPaintPosition;
}

export interface OverlayPaintPage {
  readonly overlay: HTMLElement | null;
}

export interface OverlayPaintChecklistMarker {
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  node: string;
  checked?: boolean;
}

export interface EditorOverlayPaintEd {
  doc: WasmDocument | null;
  selection: OverlayPaintSelection | null;
  pendingFormat: unknown;
  pages: OverlayPaintPage[];
  place(rect: ArrayLike<number>, className: string): HTMLElement | null;
  runNodeEdit(op: () => EditResult): unknown;
  focusEditorSurface(): void;
  positionEditorTextInput(focus: OverlayPaintPosition): void;
  caretIsImplicit(): boolean;
  scaleOf(page: OverlayPaintPage): { rect: DOMRect; sx: number; sy: number };
  drawSelection(): void;
  scrollCaretIntoView(block?: string): void;
}

export function createOverlayPaint(ed: EditorOverlayPaintEd) {
  function paintChecklistMarkers() {
    if (!ed.doc) return;
    let markers: OverlayPaintChecklistMarker[] = [];
    try { markers = (JSON.parse(ed.doc.checklistMarkers()) as OverlayPaintChecklistMarker[] | null) ?? []; } catch { markers = []; }
    for (const marker of markers) {
      const el = ed.place([marker.page, marker.x, marker.y, marker.w, marker.h], "checklist-marker");
      if (!el) continue;
      el.classList.toggle("is-checked", !!marker.checked);
      el.dataset.checklistNode = marker.node;
      el.setAttribute("role", "checkbox");
      el.setAttribute("aria-checked", String(!!marker.checked));
      el.setAttribute("aria-label", marker.checked ? "Checked item" : "Unchecked item");
      el.title = marker.checked ? "Checked — click to uncheck" : "Unchecked — click to check";
      el.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
        ed.selection = {
          anchor: { node: marker.node, offset: 0 },
          focus: { node: marker.node, offset: 0 },
        };
        ed.runNodeEdit(() => ed.doc!.toggleChecklistItem(marker.node));
        ed.focusEditorSurface();
      });
    }
  }

  function paintSelection({ anchor, focus }: OverlayPaintSelection) {
    ed.positionEditorTextInput(focus);
    const collapsed = anchor.node === focus.node && anchor.offset === focus.offset;
    if (!collapsed) {
      const rects = ed.doc!.selectionRects(anchor.node, anchor.offset, focus.node, focus.offset);
      if (rects.length >= 5) {
        for (let i = 0; i < rects.length; i += 5) ed.place(rects.slice(i, i + 5), "highlight");
        return;
      }
    }
    if (collapsed && ed.caretIsImplicit()) return;
    ed.place(ed.doc!.caretRect(focus.node, focus.offset), "caret");
  }

  let imePreeditEl: HTMLElement | null = null;

  function showImePreedit(node: string, offset: number, text: string) {
    hideImePreedit();
    const flat = ed.doc?.caretRect(node, offset) ?? [];
    if (flat.length < 5) return;
    const [pageNumber, x, y, , h] = flat;
    const page = ed.pages[pageNumber - 1];
    if (!page?.overlay) return;
    const { sx, sy } = ed.scaleOf(page);
    const el = document.createElement("div");
    el.className = "ime-preedit";
    el.style.left = `${x * sx}px`;
    el.style.top = `${y * sy}px`;
    el.style.height = `${h * sy}px`;
    el.textContent = text;
    page.overlay.appendChild(el);
    imePreeditEl = el;
  }

  function updateImePreedit(text: string) {
    if (imePreeditEl) imePreeditEl.textContent = text;
  }

  function hideImePreedit() {
    imePreeditEl?.remove();
    imePreeditEl = null;
  }

  function navigateToAnchor(node: string, offset: number, pageNumber?: number) {
    if (!node) return;
    ed.pendingFormat = null;
    ed.selection = {
      anchor: { node, offset },
      focus: { node, offset },
    };
    ed.drawSelection();
    ed.focusEditorSurface();
    ed.scrollCaretIntoView("center");
  }

  return {
    hideImePreedit, navigateToAnchor, paintChecklistMarkers, paintSelection, showImePreedit,
    updateImePreedit,
  };
}
