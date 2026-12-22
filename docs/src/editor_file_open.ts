// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Opening a document: boot (the host's document, or a blank
// document), `openBytes` (parse first, swap only once it parsed), and the
// header's rename. Moved out of `main.js` unchanged (docs/177); it reaches
// the rest of the editor only through the context `ed`.
import { open, openAs } from "../pkg/misty_docs_wasm";
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { ensureDocsWasm } from "./wasm_ready";
import { importFormatForName } from "./format_io";
import { populateSaveFormats } from "./save_formats";
import { openingZoomMode } from "./view_zoom";
import { BLANK_DOCX_PARTS, UNTITLED_DOCUMENT_NAME, zipStore } from "./blank_document";
import { t } from "./i18n";
import { createPdfImport } from "./pdf_import";
import { isPdfBytes } from "./pdf_import_scheduler";
import { createPdfCommands } from "./pdf_commands";
import { createPdfLayoutChip } from "./pdf_layout_chip";
import { registerPopover } from "./popover_manager";
import { shouldFocusOnOpen } from "./open_focus";
import { createEngineBoot, loadEngine } from "./engine_boot";
import { rootSlice, setRootClass, setRootData } from "./root_state";
import { currentScope, defineSlice } from "./scope";
import { docsHost } from "./docs_host";

export interface OpenBytesOptions {
  prepare?: () => Promise<{ cancelled?: boolean; doc?: WasmDocument }>;
  origin?: string | null;
  sourceFormat?: string;
  cancelledStatus?: string;
  failedStatus?: (reason: string) => string;
}

/** The upload card (`#drop`), which `ui/Viewport.tsx` renders: hidden once a document is open. */
export const fileOpenSlice = defineSlice("fileOpen", () => ({ dropHidden: false }));

export interface EditorFileOpenEd {
  doc: WasmDocument | null;
  pagesEl: HTMLElement;
  viewportEl: HTMLElement;
  pdfCommands: ReturnType<typeof createPdfCommands> | null;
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
  compatFindings: { show(reportJson: string, kind: string, opts: { origin: string | null; layout: string | null; ocr: null; actions: (() => ReturnType<typeof createPdfCommands>["summaryActions"] extends () => infer A ? A : never) | null }): void; open(): void };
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

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createFileOpen(ed: EditorFileOpenEd) {
  const scope = currentScope();
  const host = docsHost();
  // The PDF progress dialog (`docs/182` P2). Built now, worded at open.
  // The first scanned page an open reads starts the OCR models loading in
  // their worker (`docs/182` §17a.5); the wheel over the dialog scrolls the
  // document behind it.
  const pdfImport = createPdfImport({
    fallbackFocus: () => ed.pagesEl,
    scrollTarget: () => ed.viewportEl,
  });
  // Convert to flowing document and Recognise text (`docs/182` §17a): both
  // import the session's PDF again through the same dialog, and open the
  // result through `openBytes` below. Installed on `ed` for the palette.
  const pdfCommands = createPdfCommands(ed, { pdfImport, openBytes: (...args: Parameters<typeof openBytes>) => openBytes(...args) });
  ed.pdfCommands = pdfCommands;
  // The status-bar PDF layout chip (UX-051), on the same rows as View ▸ Page
  // display ▸ PDF layout; reflected on every open below.
  // Held on the PDF commands it drives, so the editor context carries no new name.
  pdfCommands.chip = createPdfLayoutChip(ed, { registerPopover });

  async function boot() {
    // Armed before the engine loads, because the hole it closes is open from the
    // first keystroke. The document lives in the wasm heap and nowhere else —
    // there is no server, no autosave and no local copy — so closing the tab,
    // reloading, or pressing Back discarded every edit without a word.
    //
    // A document that has been saved does not warn, because the user has the
    // bytes; `documentIsDirty` decides that from the revision watermark rather
    // than from the state pill, so a save between two edits clears it correctly.
    // Everything past `preventDefault` is legacy the browsers still want, and the
    // wording is the browser's own — a page cannot choose it.
    window.addEventListener("beforeunload", (e) => {
      if (!ed.documentIsDirty()) return;
      e.preventDefault();
      e.returnValue = "";
    }, { signal: scope.signal });

    // The splash's progress bar, the failure card and the inert chrome (UX-064).
    // `loadEngine` returns only once the engine is in: a failed download shows a
    // card with Try again over an inert chrome and waits for it, instead of the
    // red status line it used to leave behind with a ribbon that looked usable.
    await loadEngine(ensureDocsWasm, createEngineBoot(document, scope), { onError: (err: unknown) => console.error(err) });
    // The engine is only now instantiated. `createMeasurementUnits` runs during
    // module evaluation -- long before this line -- so its roster is faulted in
    // rather than read at construction, and THIS is the call that fills the
    // chooser. Reaching for a free function on an uninstantiated wasm module
    // throws `Cannot read properties of undefined (reading
    // '__wbindgen_add_to_stack_pointer')`, and a throw during module evaluation
    // takes the whole editor down: nothing after it runs, so the document never
    // opens at all.
    ed.measurement.reflect();
    ed.setStatus(t("fileOpen.ready"));
    ed.fileEl.disabled = false;
    if (ed.openBtn) ed.openBtn.disabled = false;

    const hosted = host?.document ?? null;
    if (hosted) {
      const bytes = hosted.bytes.byteLength > 0 ? hosted.bytes : zipStore(BLANK_DOCX_PARTS);
      await openBytes(bytes, hosted.name);
      // It did not open: the boot skeleton gives way to the upload card (UX-064).
      if (!rootSlice.get(scope).body.classes["doc-loaded"]) setRootClass("html", "doc-expected", false, scope);
    }

    // Last, and deliberately after the startup document: the recovery bar is an
    // offer about work the user already has a document open next to, and it
    // reads the store rather than the engine, so nothing above waits on it
    // (HF-011, docs/112 §4.6).
    await ed.startDrafts();
    // Last of all: a restore a killed tab left prepared, and the age window. Both
    // are boot-time work by nature (`docs/140` §7.5) and neither blocks anything
    // above — a timeline is not what the user is waiting for.
    ed.versionHistory.resume();
  }

  /** Opens a new, empty document. Goes through the same `confirmDiscardIfEdited`
   *  gate as Open, because it replaces what is on screen exactly as Open does —
   *  a new document that silently discarded the last one would be the worst kind
   *  of data loss, the kind the user asked for without knowing. */
  async function newBlankDocument() {
    if (!(await ed.confirmDiscardIfEdited())) return;
    await openBytes(zipStore(BLANK_DOCX_PARTS), UNTITLED_DOCUMENT_NAME, () => {
      // A brand-new document is where the user wants to type, not somewhere they
      // have to click first.
      ed.focusEditorSurface();
    });
  }

  /**
   * @param {object} [options] for a document another step prepares
   *   (`pdf_commands.mjs`): `prepare()` resolves to `{doc}` or `{cancelled}`
   *   in place of parsing `bytes`; `origin` names the summary to show
   *   (`"pdf"`, `"pdfReflow"`); `sourceFormat` overrides the save format a
   *   converted document defaults to; `cancelledStatus` and
   *   `failedStatus(reason)` are what the status line says.
   */
  async function openBytes(bytes: Uint8Array, name: string, onOpened?: () => void, onRendered?: () => void, options: OpenBytesOptions = {}) {
    let replaced = false; // set where the previous document is freed: past it, nothing is "still here" (HF-381)
    // A PDF is imported in slices behind its own progress dialog (`docs/182` §6),
    // never by the synchronous `open`: the bytes decide, not the name, exactly as
    // detection does for every other format. Cancel returns here with nothing
    // changed, which is the same promise a failed parse below keeps.
    const prepared = typeof options.prepare === "function";
    const pdf = !prepared && isPdfBytes(bytes);
    const origin = options.origin ?? (pdf ? "pdf" : null);
    if ((pdf || prepared) && pdfImport.running) {
      ed.setStatus(t("pdfImport.busy"), "error");
      return;
    }
    try {
      ed.setStatus(t("fileOpen.opening", { name }));
      let next: WasmDocument;
      if (prepared && options.prepare) {
        const made = await options.prepare();
        if (made.cancelled) {
          ed.setStatus(options.cancelledStatus ?? t("pdfImport.cancelledKept", { name }));
          return;
        }
        next = made.doc as WasmDocument;
      } else if (pdf) {
        const imported = await pdfImport.run(bytes, name);
        if (imported.cancelled) {
          ed.setStatus(t(ed.doc ? "pdfImport.cancelledKept" : "pdfImport.cancelled", { name }));
          return;
        }
        next = imported.doc as WasmDocument;
      } else {
        // Markdown and HTML carry no evidence of their own in their bytes, so
        // their NAME selects the reader; every other format is detected.
        const named = importFormatForName(name);
        next = named ? openAs(bytes, named) : open(bytes);
      }
      // Parse BEFORE anything on screen is touched. Freeing the open document
      // first and parsing second meant any file the engine rejected — a corrupt
      // .docx, an unsupported .odt, the wrong file picked by mistake — destroyed
      // the document the user was editing: its pages stayed painted and every
      // control stayed enabled, but `doc` held a freed wrapper, so the next
      // keystroke, click or Save threw "null pointer passed to rust" and there was
      // no way back. Only a successful parse replaces what is on screen; a failed
      // one leaves the previous document open, because the previous document is
      // what the user still has. (`next` is parsed above, by `open` or by the
      // PDF import's atomic finish.)
      await ed.versionHistory.closePreview(); await ed.comparePanel.closeView(); // a borrowed canvas goes home first, or `doc.free()` below frees the preview and strands the live wrapper
      ed.hideLinkChip();
      ed.pointerHover.clear();
      // Only now that the new document has PARSED — a failed open leaves the
      // previous document on screen, and handing its draft over before knowing
      // that would orphan the draft of a document the user is still editing.
      // Still before `free()`, because the snapshot needs the live wrapper: the
      // user may have chosen "Discard and open", but that discards the document
      // from the screen, not the only copy of unsaved work from the disk.
      ed.handOverDraftBeforeOpen();
      // Before the free, not after: a background measure tick calls into this
      // wrapper, and between `free()` and the point further down where the new
      // document arms its own ticker there is an `await` — so an idle tick can
      // land in exactly that gap and read freed memory. Stopping here closes the
      // gap by construction instead of relying on the gap being short.
      ed.backgroundMeasure?.stop();
      ed.backgroundMeasure = null;
      ed.fontState.retired = true;
      if (ed.doc) { replaced = true; ed.doc.free(); }
      ed.doc = next;
      const doc = next;
      ed.fontState = { provisionedFallbackKeys: new Set(), inFlightFallbackKeys: new Set(), retired: false };
      setRootData("body", "fontsReady", null, scope);
      // A different document, so the remembered object answer belongs to a
      // document that no longer exists.
      ed.objectPresence.forget();
      ed.currentSourceFormat = options.sourceFormat ?? doc.sourceFormat;
      ed.applyActiveAuthorToDocument();
      // Word/Docs: an open document always has an insertion point, so Insert ▸
      // Picture / Symbol / Emoji / Field / Table are live the instant it loads
      // instead of demanding a click first. Seeded from the engine's own
      // body-start position — `firstPosition()` walks the body only, so it is
      // never a header, footer or footnote, and it descends into a leading table
      // exactly as Word's insertion point does. Set here, before `onOpened()` and
      // the first render/`drawSelection`, so the very first `updateToolbar` is
      // already correct and the ribbon is never briefly wrong.
      const startPosition = doc.firstPosition();
      ed.selection = {
        anchor: { node: startPosition.node, offset: startPosition.offset },
        focus: { node: startPosition.node, offset: startPosition.offset },
      };
      // ...but only implicit while the surface is UNFOCUSED. If `#pages` already
      // holds focus when a document opens — drop a .docx onto the viewport after
      // clicking into the previous one, and HTML5 drag never moves focus — no
      // `focus` event will fire to promote it, and the pair would sit in the one
      // state that is genuinely a lie: typing accepted, no caret painted. Decide
      // it here from the live focus instead of waiting for an event that has
      // already happened.
      ed.implicitCaretAt = ed.editorSurfaceHasFocus()
        ? null
        : { node: startPosition.node, offset: startPosition.offset };
      startPosition.free();
      ed.tableRange.clear();
      ed.objectCropSession = null; // a new document invalidates any in-progress crop
      // Ask the engine, before anything is offered, whether this document can be
      // edited at all: the mode buttons, the banner, the chrome and every refusal
      // message all read this one answer (`docs/113` §8.7).
      ed.readOnlyReason = String(doc.editingUnavailableReason ?? "");
      ed.reviewSidebarPreference = null;
      ed.activeReviewCommentId = null;
      ed.activeReviewItemId = null;
      ed.reviewComposerState = null;
      ed.reviewDeleteConfirmId = null;
      // A new document invalidates every retained card and its cached geometry.
      ed.reviewLayout = [];
      ed.reviewCardCache.clear();
      ed.commentEdit.end(); ed.commentQuotes.clear(); ed.commentQuotes.prime(doc, ed.readReviewData(doc).comments);
      // The mode this document opens in, through the ONE owner of mode state — which
      // sets `reviewMode`, both banners, the pressed states, the tracking flag and the
      // composed chrome, so none can drift. It used to be called only for a non-editing
      // mode, with four of those five done again by hand beside it; the case that could
      // not cover is an editable document REPLACING a read-only one, which kept the old
      // mode and, now that chrome follows it, the reading chrome. Skipped only where
      // nothing can have changed — editing to editing.
      const openMode = ed.readOnlyReason ? "viewing" : ed.reviewTracking.openMode("editing", doc.trackRevisions);
      if (openMode !== "editing" || ed.reviewMode !== "editing") ed.setReviewMode(openMode, { restoreFocus: false });
      ed.breakTypingSession();
      ed.currentName = name;
      ed.docTitleEl.value = name;
      ed.documentChrome!.hidden = false;
      ed.resetDirtyTracking(ed.currentName);
      // The identity a draft records, computed from the bytes the document was
      // opened from. O(1) in document size — see `documentKey`.
      ed.adoptDraftDocument(name, bytes);
      // And the timeline this document rejoins: `adopt` mints or finds the lineage
      // and records the import baseline (`docs/140` §7.5). See `activatingRestore`
      // for why a restore skips it.
      if (!ed.activatingRestore) void ed.versionHistory.adopt();
      // Ignored words and cached paragraphs belong to the document that is being
      // replaced; the personal dictionary and the fetched word lists do not, and
      // are kept. Reading the personal words is one IndexedDB round trip and
      // never blocks the open.
      ed.spellChecker.reset();
      void ed.spellChecker.loadPersonal();
      ed.setDocumentState("opened");
      if (ed.saveBtn) ed.saveBtn.disabled = false;
      populateSaveFormats(ed.saveFormatEl, ed.doc ? ed.doc.availableExportFormats() : [], ed.currentSourceFormat, document, scope);
      // What the IMPORT lost, not a cleared slate. `importReportJson` was a shipped
      // engine getter with zero consumers: loss was computed on every open and
      // thrown away, while export loss was reported. SKILL §1 names reporting as
      // the condition under which verbatim retention is an advantage at all.
      // A PDF's report is also the import summary docs/182 asks for: what was
      // inferred, approximated or left out, plus what the reconstruction is.
      ed.compatFindings.show(doc.importReportJson, "import", {
        origin,
        // A PDF opens flowing unless its exact layout was kept (`docs/182` §4):
        // the summary says which document this is.
        layout: origin === "pdf" ? doc.pdfLayout || "fixed" : null,
        ocr: null,
        actions: origin ? () => pdfCommands.summaryActions() : null,
      });
      ed.railOutline.disabled = ed.railPages.disabled = false;
      ed.reflowView.setEnabled();
      pdfCommands.chip?.reflect();
      // The reader's formatting-mark preference, replayed onto the new handle: the
      // PREFERENCE is the person's and outlives the document, while the STATE lives on
      // the document because that is where the renderer reads it. Idempotent and O(1)
      // when the two already agree, which is the common case.
      ed.formattingMarks.adopt();
      ed.versionHistory.reflect();
      ed.populateStyles();
      ed.populateTableStyles();
      fileOpenSlice.set(scope, { dropHidden: true });
      setRootClass("body", "doc-loaded", true, scope);
      // The compact bar is built from the command registry, and at import time
      // that registry holds only the `noDoc` commands — so a reload straight into
      // compact mode rendered an EMPTY bar (every lookup missed, leaving just the
      // four adopted controls). Rebuild it now the document exists.
      if (rootSlice.get(scope).body.classes["compact-mode"]) ed.compactToolbarUi!.render();
      // Redline visible by default (Q1): a document that arrives already carrying
      // tracked changes shows markup on open, so struck deletions are never
      // invisible behind a buried toggle. A clean document opens with markup off.
      // Set before the first `renderAll` so it renders the correct layout once.
      // A document that OPENS in Suggesting (its file says Track Changes is on,
      // HF-283, or the host asked for it) keeps the markup Suggesting turned on
      // above: this line used to reset it to "has revisions", so a clean tracked
      // file opened in Suggesting under Simple markup and the reader's typing was
      // tracked but drew no insertion mark.
      ed.showingChanges = ed.reviewMode === "suggesting" || ed.documentHasTrackedChanges();
      ed.reflectShowingChangesState();
      // Apply any caller-supplied opened-document state now — after the review/mode reset above and before the first
      // render, so it renders once in the requested state — rather than making the
      // caller await the network font fetch below.
      if (typeof onOpened === "function") onOpened();
      // Fit a page too wide for its container (`view_zoom.mjs`); after `onOpened`, so a caller's zoom wins.
      ed.zoomMode = openingZoomMode(ed.computeFitZoom("fit-width"), { mode: ed.zoomMode, factor: ed.zoomFactor });
      // Paint from the target-bundled metric-compatible faces FIRST. The named web
      // families are ~9.5 MB of variable fonts from a CDN, and awaiting them here
      // meant the document stayed invisible until every one of them had landed —
      // on top of the engine's own download, seconds of blank editor before a
      // single glyph appeared. The bundled faces are metric-compatible substitutes,
      // so this first pass is laid out on the right advance widths rather than
      // being a throwaway approximation, and the upgrade below re-renders once the
      // real faces register. Word and Docs both show the document before every
      // font it references is resolved; so do browsers, for the same reason.
      await ed.renderAll();
      if (ed.statusEl.textContent === t("fileOpen.opening", { name })) ed.setStatus(ed.spellChecker.statusNote()); // the render clears only its own line
      // Word says what it did to a PDF before you edit it; so does this, once,
      // after the pages are on screen. Not for a restored draft or a version:
      // those were summarised when they were first opened.
      if (origin && !ed.activatingRestore) ed.compatFindings.open();
      ed.buildOutline();
      ed.referenceCommands.numbering.refresh();
      ed.tocCommands.fields.refresh();
      ed.buildAccessibilityTree();
      ed.drawSelection();
      // Open ready to type, as Word and Docs do — unless that would take focus
      // from someone (`open_focus.mjs`, UX-060).
      if (ed.doc === next && shouldFocusOnOpen({
        activeElement: document.activeElement,
        body: document.body,
        editable: !ed.readOnlyReason && ed.reviewMode !== "viewing",
        coarsePointer: window.matchMedia?.("(pointer: coarse)")?.matches === true,
      })) ed.focusEditorSurface();
      ed.armBackgroundMeasure();
      if (typeof onRendered === "function") onRendered();

      // Then upgrade in the background: fetch, register, and re-render. Not
      // awaited, so the caller — and the user — are not held behind the network.
      if (ed.doc === next) void ed.provisionFonts(name, next).then(async (fontWarnings) => {
        // A newer document may have been opened while these bytes were in flight;
        // its own provisioning owns the screen, so this one must not repaint it.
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
        // The signal that the document is now painted with its real faces. Tests
        // wait on this so their geometry assertions are never racing an upgrade
        // repaint; nothing in the product blocks on it.
        setRootData("body", "fontsReady", "true", scope);
      });
    } catch (err) {
      // An admission refusal ("this document is too large for the browser") is an
      // expected answer, not a fault: logging it as a console error made a handled
      // case look like a crash, and every spec that asserts a clean console would
      // fail on a deliberately oversized file.
      const message = String((err as { message?: unknown } | null)?.message ?? err);
      if (!/browser editor can hold in memory/.test(message)) console.error(err);
      // A failed PARSE leaves the previous document open, painted and editable, and
      // the message says so: "could not open" alone reads like the editor is empty.
      // A failure AFTER the previous document was freed must not claim it (HF-381).
      const kept = replaced ? " — the document you had open was already closed" : ed.doc ? " — the document you had open is still here" : "";
      // A refusal with a finding id the reader can act on is said in words.
      if (/pdf\.import\.encrypted_unsupported/.test(message)) {
        ed.setStatus(t("pdfImport.encrypted", { name }) + kept, "error");
        return;
      }
      if (options.failedStatus) {
        ed.setStatus(`${options.failedStatus(message)}${kept}`, "error");
        return;
      }
      ed.setStatus(t("pdfImport.openFailed", { name, message }) + kept, "error");
    }
  }

  // ---- Document rename ---------------------------------------------------------
  // The header title is the input itself (styled as plain text until focused),
  // matching the Word/Docs "click the title to rename" convention. Renaming
  // only changes `currentName` (what Save downloads as); it never touches the
  // open document's own model or its docProps/core.xml `dc:title`.
  function commitRename() {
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
      // A rename changes what Save produces without touching the model, so no
      // revision observes it — but the draft's name is now stale, and a recovery
      // bar naming the old file is a recovery bar the user does not recognise.
      ed.noteDraftDirty();
    }
  }

  ed.docTitleEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      ed.docTitleEl.blur();
    } else if (e.key === "Escape") {
      e.preventDefault();
      ed.docTitleEl.value = ed.currentName;
      ed.docTitleEl.blur();
    }
  });
  ed.docTitleEl.addEventListener("focus", () => ed.docTitleEl.select());
  ed.docTitleEl.addEventListener("blur", commitRename);
  return { boot, newBlankDocument, openBytes };
}
