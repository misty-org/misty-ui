// SPDX-License-Identifier: Apache-2.0

import { open, openAs } from "../pkg/misty_docs_wasm";
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { ensureDocsWasm } from "./wasmReady";
import { importFormatForName, isPdfBytes } from "./formatIo";
import { populateSaveFormats } from "./saveFormats";
import { openingZoomMode } from "./viewZoom";
import { BLANK_DOCX_PARTS, UNTITLED_DOCUMENT_NAME, zipStore } from "./blankDocument";
import { t } from "./i18n";
import { shouldFocusOnOpen } from "./openFocus";
import { createEngineBoot, loadEngine } from "./engineBoot";
import { rootSlice, setRootClass, setRootData } from "./rootState";
import { currentScope, defineSlice } from "./scope";
import { docsHost } from "./docsHost";

export const fileOpenSlice = defineSlice("fileOpen", () => ({ dropHidden: false }));

export interface EditorFileOpenEd {
  doc: WasmDocument | null;
  measurement: { reflect(): void };
  fileEl: HTMLInputElement;
  openBtn: HTMLButtonElement | null;
  saveBtn: HTMLButtonElement | null;
  saveFormatEl: HTMLSelectElement;
  statusEl: HTMLElement;
  docTitleEl: HTMLInputElement;
  documentChrome: HTMLElement | null;
  railOutline: HTMLButtonElement;
  railPages: HTMLButtonElement;
  versionHistory: { resume(): void; closePreview(): Promise<unknown>; adopt(): Promise<unknown>; reflect(): void };
  comparePanel: { closeView(): Promise<unknown> };
  pointerHover: { clear(): void };
  backgroundMeasure: { stop(): void } | null;
  fontState: { provisionedFallbackKeys: Set<string>; inFlightFallbackKeys: Set<string>; retired: boolean };
  objectPresence: { forget(): void };
  currentSourceFormat: string | null;
  selection: { anchor: { node: string; offset: number }; focus: { node: string; offset: number } } | null;
  implicitCaretAt: { node: string; offset: number } | null;
  tableRange: { clear(): void };
  objectCropSession: unknown;
  readOnlyReason: string;
  reviewSidebarPreference: boolean | null;
  activeReviewCommentId: string | null;
  activeReviewItemId: string | null;
  reviewComposerState: unknown;
  reviewDeleteConfirmId: string | null;
  reviewLayout: unknown[];
  reviewCardCache: { clear(): void };
  commentEdit: { end(): void };
  commentQuotes: { clear(): void; prime(doc: WasmDocument, comments: unknown): void };
  reviewTracking: { openMode(sessionMode: string, trackRevisions: boolean): string };
  reviewMode: string;
  currentName: string;
  activatingRestore: boolean;
  spellChecker: { reset(): void; loadPersonal(): Promise<unknown>; statusNote(): string };
  compatFindings: { show(reportJson: string, kind: string): unknown };
  reflowView: { setEnabled(): void };
  formattingMarks: { adopt(): void };
  compactToolbarUi: { render(): void } | null;
  showingChanges: boolean;
  zoomMode: string;
  zoomFactor: number;
  referenceCommands: { numbering: { refresh(): void } };
  tocCommands: { fields: { refresh(): void } };
  documentIsDirty(): boolean;
  setStatus(message: string, kind?: string): void;
  startDrafts(): Promise<unknown>;
  setReviewMode(mode: string, opts?: { restoreFocus?: boolean }): void;
  confirmDiscardIfEdited(): Promise<boolean>;
  focusEditorSurface(): void;
  hideLinkChip(): void;
  handOverDraftBeforeOpen(): void;
  applyActiveAuthorToDocument(): void;
  editorSurfaceHasFocus(): boolean;
  readReviewData(doc: WasmDocument): { comments?: unknown };
  breakTypingSession(): void;
  resetDirtyTracking(name: string): void;
  adoptDraftDocument(name: string, bytes: Uint8Array): void;
  setDocumentState(state: string): void;
  populateStyles(): void;
  populateTableStyles(): void;
  documentHasTrackedChanges(): boolean;
  reflectShowingChangesState(): void;
  computeFitZoom(mode: string): number;
  renderAll(): Promise<unknown>;
  buildOutline(): void;
  buildAccessibilityTree(): void;
  drawSelection(): void;
  armBackgroundMeasure(): void;
  provisionFonts(name: string, doc: WasmDocument): Promise<string[]>;
  noteDraftDirty(): void;
}

export function createFileOpen(ed: EditorFileOpenEd) {
  const scope = currentScope();
  const host = docsHost();

  async function boot() {
    window.addEventListener("beforeunload", (e) => {
      if (!ed.documentIsDirty()) return;
      e.preventDefault();
      e.returnValue = "";
    }, { signal: scope.signal });

    await loadEngine(ensureDocsWasm, createEngineBoot(document, scope), { onError: (err: unknown) => console.error(err) });
    ed.measurement?.reflect?.();
    ed.setStatus(t("fileOpen.ready"));
    if (ed.fileEl) ed.fileEl.disabled = false;
    if (ed.openBtn) ed.openBtn.disabled = false;

    const hosted = host?.document ?? null;
    if (hosted) {
      const bytes = hosted.bytes.byteLength > 0 ? hosted.bytes : zipStore(BLANK_DOCX_PARTS);
      await openBytes(bytes, hosted.name);
      if (!rootSlice.get(scope).body.classes["doc-loaded"]) setRootClass("html", "doc-expected", false, scope);
    }

    await ed.startDrafts();
    ed.versionHistory.resume();
  }

  async function newBlankDocument() {
    if (!(await ed.confirmDiscardIfEdited())) return;
    await openBytes(zipStore(BLANK_DOCX_PARTS), UNTITLED_DOCUMENT_NAME, () => {
      ed.focusEditorSurface();
    });
  }

  async function openBytes(bytes: Uint8Array, name: string, onOpened?: () => void, onRendered?: () => void) {
    let replaced = false;
    // A PDF is never a document here, whatever its name says, and one made only of
    // text would otherwise open as plain text and be saved over. The bytes decide,
    // before anything on screen or in a draft is touched.
    if (isPdfBytes(bytes)) {
      ed.setStatus(t("filePick.unsupported"), "error");
      return;
    }
    try {
      ed.setStatus(t("fileOpen.opening", { name }));
      const named = importFormatForName(name);
      const next: WasmDocument = named ? openAs(bytes, named) : open(bytes);
      await ed.versionHistory?.closePreview?.(); await ed.comparePanel?.closeView?.();
      ed.hideLinkChip();
      ed.pointerHover.clear();
      ed.handOverDraftBeforeOpen();
      ed.backgroundMeasure?.stop();
      ed.backgroundMeasure = null;
      ed.fontState.retired = true;
      if (ed.doc) { replaced = true; ed.doc.free(); }
      ed.doc = next;
      const doc = next;
      ed.fontState = { provisionedFallbackKeys: new Set(), inFlightFallbackKeys: new Set(), retired: false };
      setRootData("body", "fontsReady", null, scope);
      ed.objectPresence.forget();
      ed.currentSourceFormat = doc.sourceFormat;
      ed.applyActiveAuthorToDocument();
      const startPosition = doc.firstPosition();
      ed.selection = {
        anchor: { node: startPosition.node, offset: startPosition.offset },
        focus: { node: startPosition.node, offset: startPosition.offset },
      };
      ed.implicitCaretAt = ed.editorSurfaceHasFocus()
        ? null
        : { node: startPosition.node, offset: startPosition.offset };
      startPosition.free();
      ed.tableRange.clear();
      ed.objectCropSession = null;
      ed.readOnlyReason = String(doc.editingUnavailableReason ?? "");
      ed.reviewSidebarPreference = null;
      ed.activeReviewCommentId = null;
      ed.activeReviewItemId = null;
      ed.reviewComposerState = null;
      ed.reviewDeleteConfirmId = null;
      ed.reviewLayout = [];
      ed.reviewCardCache.clear();
      ed.commentEdit.end(); ed.commentQuotes.clear(); ed.commentQuotes.prime(doc, ed.readReviewData(doc).comments);
      const openMode = ed.readOnlyReason ? "viewing" : ed.reviewTracking.openMode("editing", doc.trackRevisions);
      if (openMode !== "editing" || ed.reviewMode !== "editing") ed.setReviewMode(openMode, { restoreFocus: false });
      ed.breakTypingSession();
      ed.currentName = name;
      if (ed.docTitleEl) ed.docTitleEl.value = name;
      if (ed.documentChrome) ed.documentChrome.hidden = false;
      ed.resetDirtyTracking(ed.currentName);
      ed.adoptDraftDocument(name, bytes);
      if (!ed.activatingRestore) void ed.versionHistory.adopt();
      ed.spellChecker.reset();
      void ed.spellChecker.loadPersonal();
      ed.setDocumentState("opened");
      if (ed.saveBtn) ed.saveBtn.disabled = false;
      populateSaveFormats(ed.saveFormatEl, ed.doc ? ed.doc.availableExportFormats() : [], ed.currentSourceFormat, document, scope);
      ed.compatFindings.show(doc.importReportJson, "import");
      if (ed.railOutline) ed.railOutline.disabled = false;
      if (ed.railPages) ed.railPages.disabled = false;
      ed.reflowView.setEnabled();
      ed.formattingMarks.adopt();
      ed.versionHistory.reflect();
      ed.populateStyles();
      ed.populateTableStyles();
      fileOpenSlice.set(scope, { dropHidden: true });
      setRootClass("body", "doc-loaded", true, scope);
      if (rootSlice.get(scope).body.classes["compact-mode"]) ed.compactToolbarUi?.render?.();
      ed.showingChanges = ed.reviewMode === "suggesting" || ed.documentHasTrackedChanges();
      ed.reflectShowingChangesState();
      if (typeof onOpened === "function") onOpened();
      ed.zoomMode = openingZoomMode(ed.computeFitZoom("fit-width"), { mode: ed.zoomMode, factor: ed.zoomFactor });
      await ed.renderAll();
      if (ed.statusEl?.textContent === t("fileOpen.opening", { name })) ed.setStatus(ed.spellChecker.statusNote());
      ed.buildOutline();
      ed.referenceCommands.numbering.refresh();
      ed.tocCommands.fields.refresh();
      ed.buildAccessibilityTree();
      ed.drawSelection();
      if (ed.doc === next && shouldFocusOnOpen({
        activeElement: document.activeElement,
        body: document.body,
        editable: !ed.readOnlyReason && ed.reviewMode !== "viewing",
        coarsePointer: window.matchMedia?.("(pointer: coarse)")?.matches === true,
      })) ed.focusEditorSurface();
      ed.armBackgroundMeasure();
      if (typeof onRendered === "function") onRendered();

      if (ed.doc === next) void ed.provisionFonts(name, next).then(async (fontWarnings) => {
        if (ed.doc !== next) return;
        await ed.renderAll();
        if (ed.doc !== next) return;
        ed.buildOutline();
        ed.buildAccessibilityTree();
        ed.drawSelection();
        if (fontWarnings.length > 0) {
          ed.setStatus(
            `Opened ${name}; unavailable web fonts: ${[...new Set(fontWarnings)].join(", ")}`,
            "error",
          );
        }
        setRootData("body", "fontsReady", "true", scope);
      });
    } catch (err) {
      const message = String((err as { message?: unknown } | null)?.message ?? err);
      if (!/browser editor can hold in memory/.test(message)) console.error(err);
      const kept = replaced ? " — the document you had open was already closed" : ed.doc ? " — the document you had open is still here" : "";
      ed.setStatus(t("fileOpen.openFailed", { name, message }) + kept, "error");
    }
  }

  function commitRename() {
    if (!ed.docTitleEl) return;
    const trimmed = ed.docTitleEl.value.trim();
    if (!trimmed) {
      ed.docTitleEl.value = ed.currentName;
      return;
    }
    const named = /\.docx$/i.test(trimmed) ? trimmed : `${trimmed}.docx`;
    const changed = named !== ed.currentName;
    ed.currentName = named;
    ed.docTitleEl.value = named;
    if (changed) {
      ed.setDocumentState("edited");
      ed.noteDraftDirty();
    }
  }

  ed.docTitleEl?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      ed.docTitleEl?.blur();
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (ed.docTitleEl) {
        ed.docTitleEl.value = ed.currentName;
        ed.docTitleEl.blur();
      }
    }
  });
  ed.docTitleEl?.addEventListener("focus", () => ed.docTitleEl?.select());
  ed.docTitleEl?.addEventListener("blur", commitRename);
  return { boot, newBlankDocument, openBytes };
}
