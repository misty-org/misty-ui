// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { createProofingChrome } from "./proofingChrome";
import { registerModal } from "./modal";
import { paintMovePad, paintResizeHandles } from "./objectGuides";
import { activeLocale, t } from "./i18n";
import { openWordStore } from "./drafts";
import { noteFloatingChange } from "./floatingArbiter";
import { reflectProofingSwitch } from "./editorSettings";
import { currentScope } from "./scope";

export interface EditorProofingPosition {
  node: string;
  offset: number;
}

export interface EditorProofingSelection {
  anchor: EditorProofingPosition;
  focus: EditorProofingPosition;
}

export interface EditorProofingPage {
  pageNumber: number;
  overlay?: HTMLElement | null;
}

export interface EditorProofingScale {
  rect: DOMRect;
  sx: number;
  sy: number;
}

export interface EditorProofingObjectSelection {
  node: string;
  mode: string;
  canMove?: boolean;
  canMoveInText?: boolean;
  canRotate?: boolean;
}

export interface EditorProofingEd {
  readonly doc: WasmDocument | null;
  readonly pages: EditorProofingPage[];
  readonly pageWindow: { first: number; last: number };
  readonly selection: EditorProofingSelection | null;
  readonly settings: Record<string, unknown>;
  readonly reviewMode: string;
  readonly pagesEl: HTMLElement;
  readonly objectSelection: EditorProofingObjectSelection | null;
  readonly objectCropSession: { node: string } | null;
  readonly tableChrome: {
    invalidate(): void;
    paintCaretColumnHandles(pages: EditorProofingPage[], cellRect: Int32Array): void;
    paintTouchPills(pages: EditorProofingPage[]): void;
  };
  readonly tableRange: {
    invalidate(): void;
    rects(): Int32Array | number[];
    mirrorChanged(): boolean;
  };
  readonly findSession: { paint(): void };
  readonly touchSelection: { paint(pages: EditorProofingPage[]): void };
  readonly tableGutter: { paint(pages: EditorProofingPage[]): void };
  readonly foldView: { syncBodyChevron(): void };
  readonly rulerView: { syncToCaret(): void };
  readonly objectArrange: { multiSelect(): Iterable<{ node: string }> };
  readonly objectTextDrag: {
    arm(event: PointerEvent, page: EditorProofingPage, selection: EditorProofingObjectSelection): void;
  };
  readonly objectResize: {
    start(event: PointerEvent, page: EditorProofingPage, node: string, kind: number): void;
  };
  readonly objectRotate: {
    start(event: PointerEvent, page: EditorProofingPage, node: string): void;
    onKey(event: KeyboardEvent): void;
  };
  place(flat: ArrayLike<number>, className: string): HTMLElement | null;
  saveSettings(): void;
  setStatus(text: string, kind?: string): void;
  updateToolbar(): void;
  runEdit(edit: () => EditResult): Promise<unknown>;
  clearOverlays(): void;
  paintReviewMarkers(): void;
  paintChecklistMarkers(): void;
  paintSelection(selection: EditorProofingSelection): void;
  updateObjectSelectionState(): void;
  updateObjectContextBar(): void;
  updateReviewControls(): void;
  scheduleReviewMarginRender(): void;
  updatePageNumber(): void;
  scheduleChromeRefresh(options: { a11y?: boolean }): void;
  positionSelToolbar(): void;
  paintObjectCrop(): void;
  scaleOf(page: EditorProofingPage): EditorProofingScale;
  startObjectMove(event: PointerEvent, page: EditorProofingPage, node: string): void;
}

export function createProofing(ed: EditorProofingEd) {
  const proofingScope = currentScope();
  const proofing = createProofingChrome({
    getDoc: () => ed.doc,
    pages: () => ed.pages,
    pageWindow: () => ed.pageWindow,
    place: ed.place,
    caret: () => (ed.selection ? ed.selection.focus : null),
    preference: (key: string) => ed.settings[key],
    setPreference: (key: string, value: unknown) => {
      ed.settings[key] = value;
      ed.saveSettings();
      if (key === "spellCheck" || key === "grammarCheck") reflectProofingSwitch(key === "spellCheck" ? "spell" : "grammar", Boolean(value), proofingScope);
    },
    status: (text: string, kind?: string) => ed.setStatus(text, kind),
    repaint: () => paintOverlayLayer(),
    redraw: () => drawSelection(),
    reflect: () => ed.updateToolbar(),
    openWords: () => openWordStore({}),
    runEdit: ed.runEdit,
    reviewMode: () => ed.reviewMode,
    registerModal,
    fallbackFocus: () => ed.pagesEl,
    activeLocale: () => activeLocale(),
    indexedDB: globalThis.indexedDB,
    origin: () => location.origin,
  });
  const spellChecker = proofing.checker;
  const { replaceMisspelling, setSpellCheckEnabled, setGrammarCheckEnabled } = proofing;

  function paintOverlayLayer() {
    if (!ed.doc) return;
    ed.clearOverlays();
    ed.tableChrome.invalidate();
    ed.tableRange.invalidate();
    ed.paintReviewMarkers();
    ed.paintChecklistMarkers();
    spellChecker.paint();
    ed.findSession.paint();
    if (ed.objectSelection && ed.objectSelection.mode === "selected") {
      paintObjectSelection();
    } else if (ed.selection) {
      paintTableSelection();
      const cellRect = ed.doc.cellRect(ed.selection.focus.node);
      paintActiveCell(cellRect);
      ed.paintSelection(ed.selection);
      ed.tableChrome.paintCaretColumnHandles(ed.pages, cellRect);
      ed.tableChrome.paintTouchPills(ed.pages);
      ed.touchSelection.paint(ed.pages);
    }
    ed.tableGutter.paint(ed.pages);
    noteFloatingChange(proofingScope);
  }

  function drawSelection() {
    if (!ed.doc) return;
    paintOverlayLayer();
    ed.foldView.syncBodyChevron();
    ed.updateObjectSelectionState();
    ed.updateObjectContextBar();
    ed.updateToolbar();
    ed.updateReviewControls();
    ed.scheduleReviewMarginRender();
    ed.updatePageNumber();
    if (ed.tableRange.mirrorChanged()) ed.scheduleChromeRefresh({ a11y: true });
    ed.rulerView.syncToCaret();
    ed.positionSelToolbar();
  }

  function paintTableSelection() {
    const rects = ed.tableRange.rects();
    for (let i = 0; i + 4 < rects.length; i += 5) ed.place(rects.slice(i, i + 5), "table-cell-selection");
  }

  function paintActiveCell(flat: Int32Array) {
    if (flat.length >= 5) ed.place(flat, "cell-outline");
  }

  function paintObjectSelection() {
    const objectSelection = ed.objectSelection!;
    const { node } = objectSelection;
    if (ed.objectCropSession && ed.objectCropSession.node === node) {
      ed.paintObjectCrop();
      return;
    }
    const doc = ed.doc!;
    const rect = doc.objectRect(node);
    const outlineEl = ed.place(rect, "object-outline");
    for (const member of ed.objectArrange.multiSelect()) {
      ed.place(doc.objectRect(member.node), "object-outline is-co-selected");
    }
    const padPage = rect.length >= 5 ? ed.pages[rect[0] - 1] : null;
    if ((objectSelection.canMove || objectSelection.canMoveInText) && padPage?.overlay) {
      paintMovePad(padPage.overlay, Array.from(rect.slice(1, 5)) as [number, number, number, number], ed.scaleOf(padPage), (event) =>
        ed.objectSelection!.canMove ? ed.startObjectMove(event, padPage, node) : ed.objectTextDrag.arm(event, padPage, ed.objectSelection!));
    }
    const turned = (doc.objectFrame?.(node) ?? [])[5] ?? 0;
    const rotationDegrees = turned / 1000;
    if (rotationDegrees && outlineEl) outlineEl.style.transform = `rotate(${rotationDegrees}deg)`;
    paintResizeHandles(
      (pageNumber) => {
        const page = ed.pages[pageNumber - 1];
        return page?.overlay ? { overlay: page.overlay, scale: ed.scaleOf(page) } : null;
      },
      doc.objectHandles(node),
      (event, pageNumber, kind) => ed.objectResize.start(event, ed.pages[pageNumber - 1], node, kind),
      {
        rotationDegrees,
        rotateLabel: t("object.rotate.handle"),
        rotateValueText: t("object.rotate.degrees", { degrees: Math.round(rotationDegrees) }),
        onRotateDown: objectSelection.canRotate
          ? (event, pageNumber) => ed.objectRotate.start(event, ed.pages[pageNumber - 1], node)
          : undefined,
        onRotateKey: (event) => ed.objectRotate.onKey(event),
      },
    );
  }

  return {
    drawSelection, paintOverlayLayer, proofing, replaceMisspelling, setGrammarCheckEnabled,
    setSpellCheckEnabled, spellChecker,
  };
}
