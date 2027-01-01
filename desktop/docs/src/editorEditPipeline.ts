// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { readRevision } from "./editErrors";
import { createImageTextEdit } from "./imageTextEdit";
import { editorSignal } from "./domRoot";

export interface EditorEditPipelinePosition {
  node: string;
  offset: number;
}

export interface EditorEditPipelineSelection {
  anchor: EditorEditPipelinePosition;
  focus: EditorEditPipelinePosition;
}

export interface EditorEditPipelineObjectEntry {
  node: string;
  kind?: string;
  anchored?: boolean;
  [field: string]: unknown;
}

export interface EditorEditPipelineObjectSelection {
  node: string;
  mode?: string;
  kind?: string;
  anchored?: boolean;
  ref: { subject: string; root: string };
  [field: string]: unknown;
}

export interface EditorEditPipelineEd {
  doc: WasmDocument | null;
  selection: EditorEditPipelineSelection | null;
  pages: ArrayLike<unknown>;
  currentRevision: number;
  implicitCaretAt: unknown;
  verticalGoal: { clear(): void };
  tableRange: { clear(): void };
  objectSelection: EditorEditPipelineObjectSelection | null;
  objectCropSession: unknown;
  typingSessionActive: boolean;
  lastTypingAt: number;
  typingSession: number;
  TYPING_PAUSE_MS: number;
  reviewMode: string;
  noteDocumentEdited(revision: number | null | undefined): void;
  renderAll(): Promise<unknown>;
  repaintPage(index: number): void;
  drawSelection(): void;
  scheduleChromeRefresh(opts: { stats?: boolean; outline?: boolean }): void;
  pasteOptionsShowing(): boolean;
  hidePasteOptions(): void;
  scrollCaretIntoView(): void;
  ensureGlyphCoverage(label: string): Promise<unknown>;
  updateObjectSelectionState(): void;
  updateObjectContextBar(): void;
  objectCapabilities(entry: EditorEditPipelineObjectEntry): Record<string, unknown>;
  setStatus(text: string, kind?: string): void;
  focusEditorSurface(): void;
}

export function createEditPipeline(ed: EditorEditPipelineEd) {
  function adoptEditPosition(node: string, offset: number): EditorEditPipelineSelection {
    const at = { anchor: { node, offset }, focus: { node, offset } };
    try {
      if (ed.doc!.caretRect(node, offset).length >= 5) return at;
    } catch {
    }
    try {
      const fallback = ed.doc!.firstPosition();
      const recovered = { node: fallback.node, offset: fallback.offset };
      fallback.free?.();
      if (ed.doc!.caretRect(recovered.node, recovered.offset).length >= 5) {
        return { anchor: recovered, focus: recovered };
      }
    } catch {
    }
    return at;
  }

  function adoptEditSelection(anchorNode: string, anchorOffset: number, node: string, offset: number): EditorEditPipelineSelection {
    const caret = adoptEditPosition(node, offset);
    if (anchorNode === node && anchorOffset === offset) return caret;
    if (caret.focus.node !== node || caret.focus.offset !== offset) return caret;
    try {
      if (ed.doc!.caretRect(anchorNode, anchorOffset).length >= 5) {
        return { anchor: { node: anchorNode, offset: anchorOffset }, focus: caret.focus };
      }
    } catch {
    }
    return caret;
  }

  async function applyEditResult(res: EditResult, { keepView = false, keepSelection = false }: { keepView?: boolean; keepSelection?: boolean } = {}) {
    const node = res.node;
    const offset = res.offset;
    const anchorNode = res.anchorNode ?? node;
    const anchorOffset = res.anchorOffset ?? offset;
    const dirty = res.dirtyPages;
    const newCount = res.pageCount;
    const revision = readRevision(res);
    res.free();
    if (revision === null || revision !== ed.currentRevision || dirty.length > 0) ed.noteDocumentEdited(revision);
    ed.implicitCaretAt = null;
    ed.verticalGoal.clear();
    if (!keepSelection || !ed.selection) ed.selection = adoptEditSelection(anchorNode, anchorOffset, node, offset);
    ed.tableRange.clear();
    if (ed.pasteOptionsShowing()) ed.hidePasteOptions();
    dropVanishedObjectSelection();
    if (newCount !== ed.pages.length) {
      await ed.renderAll();
    } else {
      for (const i of dirty) ed.repaintPage(i);
      ed.drawSelection();
    }
    ed.scheduleChromeRefresh({ stats: true, outline: true });
    if (!keepView && !ed.objectSelection) ed.scrollCaretIntoView();
    void ed.ensureGlyphCoverage("this edit");
  }

  function dropVanishedObjectSelection() {
    if (!ed.doc || !ed.objectSelection) return;
    let rect: ArrayLike<number> = [];
    try {
      rect = ed.doc.objectRect(ed.objectSelection.node);
    } catch {
      rect = [];
    }
    if (rect.length >= 5) {
      refreshObjectCapabilities();
      return;
    }
    ed.objectSelection = null;
    ed.objectCropSession = null;
    ed.updateObjectSelectionState();
    ed.updateObjectContextBar();
  }

  function refreshObjectCapabilities() {
    const held = ed.objectSelection;
    if (!held || held.mode === "editing") return;
    let entries: unknown;
    try {
      entries =
        held.ref.subject === held.ref.root
          ? JSON.parse(ed.doc!.objectOrder())
          : JSON.parse(ed.doc!.objectDescendants(held.ref.root));
    } catch {
      return;
    }
    const fresh = Array.isArray(entries)
      ? (entries as EditorEditPipelineObjectEntry[]).find((entry) => entry.node === held.node)
      : null;
    if (!fresh) return;
    ed.objectSelection = {
      ...held,
      kind: fresh.kind ?? held.kind,
      anchored: fresh.anchored ?? held.anchored,
      ...ed.objectCapabilities(fresh),
    };
  }

  function breakTypingSession() {
    ed.typingSessionActive = false;
    ed.lastTypingAt = 0;
  }

  function typingSessionForKey(): number {
    const now = performance.now();
    if (!ed.typingSessionActive || now - ed.lastTypingAt > ed.TYPING_PAUSE_MS) {
      ed.typingSession = (ed.typingSession + 1) >>> 0;
      if (ed.typingSession === 0) ed.typingSession = 1;
    }
    ed.typingSessionActive = true;
    ed.lastTypingAt = now;
    return ed.typingSession;
  }

  document.addEventListener("pointerdown", breakTypingSession, { capture: true, signal: editorSignal() });

  function blockUntrackedInSuggesting({ paragraphLevel = false }: { paragraphLevel?: boolean } = {}): boolean {
    if (ed.reviewMode !== "suggesting") return false;
    if (paragraphLevel) return false;
    ed.setStatus("This command cannot be tracked yet; switch to Editing to apply it", "error");
    ed.focusEditorSurface();
    return true;
  }

  const imageText = createImageTextEdit(ed, { applyEditResult });
  const prepareImageTextEdit = () => imageText.prepare();

  return {
    applyEditResult, blockUntrackedInSuggesting, breakTypingSession, imageText,
    prepareImageTextEdit, typingSessionForKey,
  };
}
