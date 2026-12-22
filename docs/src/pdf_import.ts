// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Opening a PDF: the progress dialog over the engine's staged import
// (`docs/182` §6, P2).
//
// A PDF opens as a FLOWING document (`docs/182` §4), the way Word's PDF
// Reflow and Google Docs open one: the page layout is evidence, and what
// opens is an ordinary document of paragraphs, headings, lists, tables,
// header and footer and footnotes, with no text boxes and no positioned
// frames (the PDF module's `finishReflowed`, opened by the main module's
// `openPdfReflow` with the original kept so the PDF can be opened again).
// "Keep exact page layout" is the explicit choice: a checkbox in this dialog
// (read when the pages are done, so it can be ticked while they are read),
// the host's `?pdfLayout=fixed`, and the `file.pdf.keepExactLayout` command
// (`pdf_commands.mjs`). Fixed layout is the job's `finish`, opened by
// `openPdfImport`: every page as drawn, the only layout whose save goes back
// into the original.
//
// Word converts a PDF behind a modal "Word will now convert your PDF" notice
// and a progress bar; Acrobat opens the file and then rebuilds each page's
// text as you edit it. Both keep the user out of the document while the
// conversion is half done, and so does this: the dialog is modal, because the
// document on screen is about to be replaced and an edit made to it now would
// be discarded the moment the import finishes. What neither offers, and this
// does, is Cancel at any page, with the open document left exactly as it was:
// nothing reaches the editor until the engine's atomic `finish` succeeds.
//
// The work is the PDF module's; the slicing is `pdf_import_scheduler.mjs`'s.
// This module is the dialog and the sequence:
//
//   open the dialog → let it paint → load the PDF module the first time
//   (`pdf_module.mjs`, its own bar in megabytes, Cancel aborts the fetch) →
//   predefined CMaps the file names, from the host's source → `beginPdfImport`
//   (admission, one task) → slices of pages → "Laying out" → the atomic finish
//   (the PDF module's package) → the main module's `openPdfImport` → close, and
//   hand the new document to `openBytes`.
//
// The PDF module is a second WebAssembly module (`docs/182` §17a), so the
// editor's own download carries no PDF reader. Nothing about the open document
// changes while it loads; Cancel during the fetch is the same promise as
// Cancel at any page.
//
// The same dialog and sequence serve the two commands that import a PDF
// again (`pdf_commands.mjs`): "Convert to flowing document" (`mode:
// "reflow"`, finished by the job's `finishReflowed` and opened by the main
// module's `openPdfReflow` as a NEW document) and "Recognise text in scanned
// pages" (`recognition`). An import WITH recognition never runs here: it runs
// in the OCR worker (`ocr_service.mjs`, `docs/182` §17a.5), models, engine,
// pages and finish, and this dialog only paints what the worker reports and
// terminates it on Cancel. A page's recognition is seconds inside one wasm
// call, which no slicing between pages can bound, so on this thread it froze
// the tab. Only the main module's open of the finished package runs here.
//
// PRELOAD. The import without recognition (the first open) reports the first
// scanned page it reads through `onScans`, once, so the models start loading
// in the worker while the rest of the PDF is read (`pdf_commands.mjs`).
//
// The document behind the dialog stays scrollable: the wheel over the
// backdrop scrolls it (`scrollTarget`), while focus stays in the dialog, so
// it can be read during a long run but not edited into a state the finished
// import would replace.
//
// Escape, the backdrop and the close button all cancel, through the one modal
// contract (`modal.mjs`): a dialog whose only safe dismissal is Cancel says so
// by making every dismissal Cancel. The words are written at OPEN, never at
// boot, because the catalogue lands later (SKILL §11, `chrome-raw-keys`).
//
// The bar is a `role="progressbar"` with its value and a value text ("Page 3
// of 10") a screen reader reads on demand; the polite live region announces
// only the phases (reading, laying out, cancelling), so a reader is not handed
// a number per slice.
import { openPdfImport, openPdfReflow } from "../pkg/misty_docs_wasm";
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { hostPdfLayout } from "./pdf_commands";
import { loadPdfModule, pdfModuleLoaded } from "./pdf_module";
import type { PdfImportJob, PdfModule, PdfModuleLoadIo } from "./pdf_module";
import { n, t } from "./i18n";
import { idleSlices, runStagedImport } from "./pdf_import_scheduler";
import type { IdleSliceScope } from "./pdf_import_scheduler";
import { defineModal } from "./modal";
import { commit, currentScope, defineLocal, defineSlice, elementOf } from "./scope";

const ID = "pdfImportDialog";

/** Marks the end of the reading phase, for the main-thread guards: tasks
 *  before it are the import's (slices on this thread, or nothing but progress
 *  when the worker reads), the task after it is the open and layout. */
export const FINISH_MARK = "misty-docs:pdf-import:finish";

/** The progress bar as it shows: determinate with its numbers, or indeterminate. */
export interface PdfImportBar {
  state: "determinate" | "indeterminate";
  max: number | null;
  now: number | null;
  text: string | null;
  fill: string | null;
  phase: string | null;
}

/** What the import dialog shows. Every sentence is written here, when the import says it. */
export const pdfImportSlice = defineSlice("pdfImport", () => ({
  mode: "import" as PdfImportMode,
  title: "",
  description: "",
  closeLabel: "",
  closeTitle: "",
  cancelText: "",
  cancelDisabled: false,
  choosing: false,
  keepChecked: false,
  keepDisabled: false,
  keepLabel: "",
  keepHint: "",
  phase: "",
  count: "",
  bar: { state: "indeterminate", max: null, now: null, text: null, fill: null, phase: null } as PdfImportBar,
}));

/** The dialog's controls, for its component. */
export const pdfImportHooks = defineLocal("pdfImport", () => ({
  cancel: (): void => {},
  close: (): void => {},
  wheel: (_event: WheelEvent): void => {},
}));

/** `window`, as the import uses it: idle callbacks, frames, timers, clock. */
export interface PdfImportScope extends IdleSliceScope {
  requestAnimationFrame?: (callback: FrameRequestCallback) => number;
  readonly performance?: Performance;
  readonly location?: { readonly search?: string };
}

export type PdfImportMode = "import" | "fixed" | "reflow" | "ocr";
export type PdfImportLayout = "flowing" | "fixed";

export interface PdfImportIo {
  scope?: PdfImportScope;
  fallbackFocus?: () => HTMLElement | null;
  loadModule?: (io: PdfModuleLoadIo) => Promise<PdfModule>;
  open?: (pkg: Uint8Array, bytes: Uint8Array) => WasmDocument;
  openReflow?: (pkg: Uint8Array, original?: Uint8Array | null) => WasmDocument;
  cmapSource?: () => string | null;
  layout?: () => PdfImportLayout;
  scrollTarget?: () => HTMLElement | null;
}

export interface PdfImportRunOptions {
  mode?: PdfImportMode;
  layout?: PdfImportLayout;
}

export type PdfImportOutcome =
  | { cancelled: true }
  | { cancelled?: undefined; doc: WasmDocument; ocr: unknown; layout: PdfImportLayout };

/** Megabytes, one decimal, for the module bar. */
const mb = (bytes: number) => n(Math.round(bytes / 100_000) / 10);

interface PdfImportModeWords {
  readonly title: string;
  readonly intro: string;
  readonly cancelLabel: string;
}

/** The words of each mode: the title, the intro and Cancel's name. */
const MODES: Readonly<Record<PdfImportMode, PdfImportModeWords>> = Object.freeze({
  import: Object.freeze({ title: "pdfImport.title", intro: "pdfImport.introFlowing", cancelLabel: "pdfImport.cancelLabel" }),
  fixed: Object.freeze({ title: "pdfFixed.title", intro: "pdfImport.intro", cancelLabel: "pdfImport.cancelLabel" }),
  reflow: Object.freeze({ title: "pdfReflow.title", intro: "pdfReflow.intro", cancelLabel: "pdfReflow.cancelLabel" }),
  ocr: Object.freeze({ title: "pdfOcr.title", intro: "pdfOcr.intro", cancelLabel: "pdfOcr.cancelLabel" }),
});

/**
 * Fetches the predefined CMaps `names` from the host's source (`pdfCMaps`, a
 * base URL; each file is `<base>/<name>`) into the PDF module. Without a
 * source nothing is fetched and the page that needs one is refused, naming it
 * (`misty-docs-pdf-read` `provision`).
 */
async function provideCMaps(
  module: PdfModule,
  names: readonly string[],
  source: string | null,
  signal: AbortSignal,
): Promise<boolean> {
  if (!source || names.length === 0) return false;
  for (const name of names) {
    const response = await fetch(new URL(encodeURIComponent(name), source.endsWith("/") ? source : `${source}/`), { signal });
    if (!response.ok) continue;
    module.provideCMap(name, new Uint8Array(await response.arrayBuffer()));
  }
  return true;
}

interface ActivePdfImport {
  cancelRequested: boolean;
  abort: AbortController;
}

interface ImportedPdf {
  pkg: Uint8Array;
  ocr: unknown;
  layout: PdfImportLayout;
}

/** The predefined CMaps a failed finish names, when it names any. */
type NeededCMapsError = Error & { neededCMaps?: string[] };

/**
 * @param {object} [io]
 * @param {object} [io.scope] `window`: its idle callbacks, frames and clock.
 * @param {() => HTMLElement} [io.fallbackFocus] where focus goes if the opener is gone.
 * @param {(io: object) => Promise<object>} [io.loadModule] `pdf_module.mjs`'s loader.
 * @param {(pkg: Uint8Array, bytes: Uint8Array) => object} [io.open] the main
 *   module's `openPdfImport`.
 * @param {(pkg: Uint8Array) => object} [io.openReflow] the main module's
 *   `openPdfReflow`.
 * @param {() => string|null} [io.cmapSource] the host's CMap base URL, or null.
 * @param {() => "flowing"|"fixed"} [io.layout] the host's default layout
 *   (`hostPdfLayout` of the page's query).
 * @param {() => HTMLElement|null} [io.scrollTarget] what the wheel over the
 *   dialog's backdrop scrolls (the editor's viewport).
 */
export function createPdfImport(io: PdfImportIo = {}) {
  const editor = currentScope();
  const scope: PdfImportScope = io.scope ?? globalThis;
  const loadModule = io.loadModule ?? loadPdfModule;
  const openImport = io.open ?? openPdfImport;
  const openReflow = io.openReflow ?? openPdfReflow;
  const cmapSource = io.cmapSource ?? (() => null);
  const hostLayout = io.layout ?? (() => hostPdfLayout(scope.location?.search ?? ""));
  const view = (patch: Partial<ReturnType<typeof pdfImportSlice.get>>) => pdfImportSlice.set(editor, patch);
  /** The import in flight, or null. One at a time: the dialog is modal. */
  let active: ActivePdfImport | null = null;
  const modal = defineModal("pdfImport", {
    initialFocus: () => elementOf(editor, "pdfImportDialogCancel"),
    fallbackFocus: io.fallbackFocus,
    // Every dismissal but our own close is Cancel.
    onClose: (reason: string) => {
      if (reason !== "done" && active) requestCancel();
    },
  }, editor);

  function requestCancel() {
    if (!active || active.cancelRequested) return;
    active.cancelRequested = true;
    active.abort.abort();
    view({ cancelDisabled: true });
    say(t("pdfImport.cancelling"));
  }

  function paintProgress(done: number, total: number) {
    const bar = pdfImportSlice.get(editor).bar;
    if (total > 0) {
      const text = t("pdfImport.progress", { done: n(done), total: n(total) });
      view({ count: text, bar: { ...bar, state: "determinate", max: total, now: done, text, fill: `${Math.round((done / total) * 100)}%` } });
    } else {
      view({ count: "", bar: { ...bar, state: "indeterminate", now: null, text: null } });
    }
  }

  function renderOpen(name: string, mode: PdfImportMode, layout: PdfImportLayout) {
    const words = MODES[mode] ?? MODES.import;
    // The choice is offered where it is still open: a first open, and a
    // recognition run (which opens the PDF again in whichever layout).
    const choosing = mode === "import" || mode === "ocr";
    view({
      choosing,
      keepChecked: layout === "fixed",
      keepDisabled: !choosing,
      keepLabel: t("pdfImport.keepLayout"),
      keepHint: t("pdfImport.keepLayoutHint"),
      mode,
      title: t(words.title, { name }),
      description: t(words.intro),
      closeLabel: t(words.cancelLabel),
      closeTitle: t("pdfImport.cancel"),
      cancelText: t("pdfImport.cancel"),
      cancelDisabled: false,
    });
    say(t("pdfImport.reading"));
    paintProgress(0, 0);
  }

  /** One frame and one task, so what was just written is on screen before the
   *  next synchronous engine call holds the thread. */
  const painted = () =>
    new Promise<void>((resolve) => {
      if (typeof scope.requestAnimationFrame === "function") {
        scope.requestAnimationFrame(() => scope.setTimeout(() => resolve(), 0));
      } else scope.setTimeout(() => resolve(), 0);
    });

  /** The module bar: megabytes received of the total, or indeterminate. */
  function paintModule(received: number, total: number) {
    if (total > 0) {
      const text = t("pdfImport.moduleProgress", { done: mb(received), total: mb(total) });
      const bar = pdfImportSlice.get(editor).bar;
      view({
        count: text,
        bar: { ...bar, state: "determinate", max: total, now: Math.min(received, total), text, fill: `${Math.round((Math.min(received, total) / total) * 100)}%` },
      });
    } else paintProgress(0, 0);
  }

  /** Loads the PDF module behind the open dialog, the first time only. */
  async function ensureModule(): Promise<PdfModule> {
    if (pdfModuleLoaded() && !io.loadModule) return loadModule({});
    say(t("pdfImport.loadingModule"));
    paintProgress(0, 0);
    view({ bar: { ...pdfImportSlice.get(editor).bar, phase: "module" } });
    try {
      return await loadModule({ onProgress: paintModule, signal: active!.abort.signal });
    } finally {
      view({ bar: { ...pdfImportSlice.get(editor).bar, phase: null } });
    }
  }

  /** Writes the dialog's status line. */
  function say(text: string) {
    view({ phase: text });
  }

  /** One staged import without recognition, sliced on this thread; `null`
   *  when the reader cancelled. */
  async function importOnce(module: PdfModule, bytes: Uint8Array, mode: PdfImportMode): Promise<ImportedPdf | null> {
    let job: PdfImportJob | null = null;
    try {
      job = module.beginPdfImport(bytes);
      const started = job;
      await provideCMaps(module, started.missingCMaps, cmapSource(), active!.abort.signal);
      if (active!.cancelRequested) return null;
      paintProgress(0, started.pageCount);
      say(t("pdfImport.reading"));
      const clock = scope.performance ?? globalThis.performance;
      const result = await runStagedImport(started, {
        nextSlice: idleSlices(scope),
        now: () => clock.now(),
        cancelled: () => active!.cancelRequested,
        onProgress: (done, total) => {
          paintProgress(done, total);
        },
      });
      if (result.status === "cancelled") return null;
      say(t("pdfImport.finishing"));
      view({ cancelDisabled: true });
      // The layout is decided now, when the pages are read: the reader may
      // have ticked "Keep exact page layout" while they were.
      const layout = layoutOf(mode);
      view({ keepDisabled: true });
      await painted();
      if (active!.cancelRequested) return null;
      clock.mark?.(FINISH_MARK);
      try {
        const pkg = layout === "flowing" ? started.finishReflowed() : started.finish();
        const ocr: unknown = started.ocrSummaryJson ? JSON.parse(started.ocrSummaryJson) : null;
        return { pkg, ocr, layout };
      } catch (error) {
        // A page needed predefined CMaps nobody had: fetch them and import
        // once more, if the host has a source and they are new.
        const needed = started.neededCMaps ?? [];
        const err: NeededCMapsError = new Error(String((error as Error | null)?.message ?? error));
        err.neededCMaps = needed;
        throw err;
      }
    } finally {
      job?.free();
    }
  }

  /**
   * Imports `bytes` behind the dialog.
   *
   * @param {Uint8Array} bytes
   * @param {string} name
   * @param {object} [options]
   * @param {"import"|"fixed"|"reflow"|"ocr"} [options.mode] what the dialog
   *   says and how the job finishes: `import` and `ocr` in the layout the
   *   dialog's checkbox ends on, `fixed` in the exact page layout, `reflow`
   *   as a new flowing document that keeps no PDF.
   * @param {"flowing"|"fixed"} [options.layout] where the checkbox starts
   *   (default: the host's `?pdfLayout=`, else flowing).
   * @returns {Promise<{doc: object, ocr: object|null, layout: string} | {cancelled: true}>}
   *   the new document, not yet adopted by the editor, and what OCR did; or a
   *   cancellation, with nothing changed.
   * @throws the engine's refusal or a failed page, as an `Error`.
   */
  async function run(bytes: Uint8Array, name: string, options: PdfImportRunOptions = {}): Promise<PdfImportOutcome> {
    if (active) throw new Error(t("pdfImport.busy"));
    active = {
      cancelRequested: false,
      abort: new AbortController(),
    };
    const mode = options.mode ?? "import";
    commit(() => renderOpen(name, mode, options.layout ?? hostLayout()));
    modal.open();
    try {
      await painted();
      if (active.cancelRequested) return { cancelled: true };
      let imported: ImportedPdf | null;
      let module: PdfModule;
      try {
        module = await ensureModule();
      } catch (error) {
        if (active.cancelRequested || (error as Error | null)?.name === "AbortError") return { cancelled: true };
        throw new Error(t("pdfImport.moduleFailed", { reason: String((error as Error | null)?.message ?? error) }));
      }
      if (active.cancelRequested) return { cancelled: true };
      try {
        imported = await importOnce(module, bytes, mode);
      } catch (error) {
        const source = cmapSource();
        const needed = (error as NeededCMapsError | null)?.neededCMaps;
        if (!source || !needed?.length) throw error;
        await provideCMaps(module, needed, source, active.abort.signal);
        view({ cancelDisabled: false });
        imported = await importOnce(module, bytes, mode);
      }
      if (!imported || active.cancelRequested) return { cancelled: true };
      // A flowing document keeps the PDF it was rebuilt from, so it can be
      // opened again in its exact layout or with OCR; a conversion from an
      // open fixed-layout PDF is a new document and keeps none.
      const doc =
        imported.layout === "fixed"
          ? openImport(imported.pkg, bytes)
          : openReflow(imported.pkg, mode === "reflow" ? undefined : bytes);
      return { doc, ocr: imported.ocr, layout: imported.layout };
    } finally {
      active = null;
      if (modal.isOpen) modal.close("done");
    }
  }

  /** The layout `mode` finishes in: a conversion is flowing, a reopen with
   *  the exact layout is fixed, and an open (or a recognition run) is what
   *  the checkbox says. */
  function layoutOf(mode: PdfImportMode): PdfImportLayout {
    if (mode === "reflow") return "flowing";
    if (mode === "fixed") return "fixed";
    return pdfImportSlice.get(editor).keepChecked ? "fixed" : "flowing";
  }

  const hooks = pdfImportHooks(editor);
  hooks.cancel = requestCancel;
  hooks.close = () => modal.close("cancel");
  // The wheel over the backdrop scrolls the document behind it, so a long
  // recognition run can be spent reading the pages. Focus stays in the
  // dialog: reading, not editing, a document the import is about to replace.
  hooks.wheel = (event) => {
    if (!active || elementOf(editor, "pdfImportDialogCard")?.contains(event.target as Node | null)) return;
    const target = io.scrollTarget?.();
    if (!target) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? target.clientHeight : 1;
    target.scrollBy({ top: event.deltaY * unit, left: event.deltaX * unit });
  };

  return {
    run,
    /** Stops the import in flight. */
    cancel: () => {
      if (active) requestCancel();
    },
    /** Whether an import is in flight (a second open waits for it). */
    get running() {
      return active !== null;
    },
  };
}

export type PdfImportController = ReturnType<typeof createPdfImport>;
