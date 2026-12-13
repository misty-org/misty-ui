// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The three commands a PDF-origin document offers (`docs/182` §4, §17a, §18,
// §20):
//
//   * "Keep exact page layout" (`file.pdf.keepExactLayout`). A PDF opens as a
//     flowing document, as Word's PDF Reflow and Google Docs open one
//     (`docs/182` §4.2); this opens the same PDF again with every page as it
//     is drawn, in positioned frames (`docs/182` §4.1), the only layout whose
//     save goes back into the original. Offered on a flowing PDF session.
//   * "Convert to flowing document" (`file.pdf.convertToFlowing`): the other
//     direction, from a session opened with its exact layout. It builds a NEW
//     document from the PDF as it was opened (`PdfImport::reflow`), never an
//     edit of the open one, and that document keeps no PDF.
//   * "Recognise text in scanned pages" (`file.pdf.recogniseText`). Acrobat
//     calls it "Recognize Text", Google Drive does it silently on upload; here
//     it runs on its own when a scanned PDF opens, as Drive's does, and by
//     hand from this command, which asks before a download.
//
// Both import the PDF again in the PDF module, behind the same progress dialog
// and Cancel as File ▸ Open (`pdf_import.mjs`), from the original the session
// kept (`WasmDocument.pdfOriginal()`), and both replace what is on screen the
// way Open does — through `confirmDiscardIfEdited` first.
//
// Surfaces (SKILL §10, at least two): the command registry (palette, the File
// menu's PDF band, the File page) and the PDF summary dialog's actions
// (`compat_findings.mjs`); the first open also offers "Keep exact page
// layout" in its own progress dialog (`pdf_import.mjs`). No command is ever
// removed: for a document that is not a PDF, a PDF already in that layout, or
// a PDF with nothing to recognise, it is DISABLED WITH THE REASON.
//
// The models: the host names a manifest (`?pdfOcrModels=`, `ocr_models.mjs`),
// or the deployment ships one. A scanned PDF is recognised on its own right
// after it opens, downloading the models without a prompt (owner, 2026-10-30);
// asked for by hand, the command confirms first, naming the size and origin,
// unless the models are already loaded or kept. Verified files are kept in
// IndexedDB, so a later use, or one offline, downloads nothing.
//
// Everything about recognition runs in the OCR worker (`ocr_service.mjs`,
// `docs/182` §17a.5): the download, the check, the cache, the engine and every
// page. The engine is kept there for the session and reused by every later
// recognition, Keep exact page layout and Convert to flowing document; the
// first scanned page the open reads starts it loading (`preload`).
import { t } from "./i18n";
import { hostParams } from "./capabilities";
import type { PdfImportOutcome, PdfImportRunOptions } from "./pdf_import";

export const CONVERT_COMMAND = "file.pdf.convertToFlowing";
export const RECOGNISE_COMMAND = "file.pdf.recogniseText";
export const KEEP_LAYOUT_COMMAND = "file.pdf.keepExactLayout";
/** View ▸ Page display ▸ PDF layout, the palette and the status-bar chip
 *  (`pdf_layout_chip.mjs`): the SWITCH between the two layouts a PDF opens in,
 *  as a pair of radio rows (owner, 2026-11-01, `docs/109` UX-051). It is
 *  symmetric by owner decision: either direction reopens the ORIGINAL PDF the
 *  session kept, so the document stays a PDF session and can be switched back.
 *  "Convert to flowing document" stays what it was — a new document that keeps
 *  no PDF — and is a different question ("make this a Word document"). */
export const LAYOUT_FLOWING_COMMAND = "view.pdfLayout.flowing";
export const LAYOUT_EXACT_COMMAND = "view.pdfLayout.exact";

/** What these rules read of a document. */
export interface PdfLayoutSource {
  readonly pdfOrigin?: boolean;
  readonly pdfLayout?: string;
}

export type PdfLayoutName = "" | "flowing" | "exact";

/** The layout a document is in, as the switch names it: `"flowing"`,
 *  `"exact"`, or `""` for a document that did not come from a PDF. Pure, O(1). */
export function pdfLayoutOf(doc: PdfLayoutSource | null | undefined): PdfLayoutName {
  if (!doc?.pdfOrigin) return "";
  return String(doc.pdfLayout ?? "") === "fixed" ? "exact" : "flowing";
}

/** Why the switch cannot move to `target` (`"flowing"` | `"exact"`) now, as a
 *  catalogue key, or `""` when it can. Pure. */
export function layoutSwitchRefusal(doc: PdfLayoutSource | null | undefined, target: "flowing" | "exact"): string {
  const layout = pdfLayoutOf(doc);
  if (!layout) return "pdfLayout.notPdf";
  if (layout === target) return target === "exact" ? "pdfFixed.already" : "pdfReflow.alreadyFlowing";
  return "";
}

/** The layout the host opens PDFs in (`?pdfLayout=`, matched in any case
 *  like every host option, `capabilities.mjs`'s `hostParams`): `"fixed"`
 *  when it asks to keep the exact page layout, else `"flowing"`. Pure. */
export function hostPdfLayout(search: string | null | undefined): "fixed" | "flowing" {
  try {
    return String(hostParams(search ?? "").get("pdflayout") ?? "").toLowerCase() === "fixed" ? "fixed" : "flowing";
  } catch {
    return "flowing";
  }
}

/** The DOCX format id a converted document saves as by default. */
const DOCX = "org.openxmlformats.wordprocessingml.document";

/** What OCR did when this session's PDF was imported, or null. */
export function ocrSummaryOf(doc: { readonly pdfOcrSummaryJson?: string } | null | undefined): unknown {
  try {
    const json = doc?.pdfOcrSummaryJson;
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

/** A session's PDF facts, as the refusals read them. */
export interface PdfSessionState {
  pdfOrigin: boolean;
  pdfLayout: string;
}

/** Why "Convert to flowing document" cannot run now, or "": it converts a
 *  PDF opened with its exact layout; a flowing PDF already is one. */
export function convertRefusal({ pdfOrigin, pdfLayout }: PdfSessionState): string {
  if (!pdfOrigin) return "pdfReflow.notPdf";
  return pdfLayout === "flowing" ? "pdfReflow.alreadyFlowing" : "";
}

/** Why "Keep exact page layout" cannot run now, or "": it reopens a flowing
 *  PDF session with every page as drawn. */
export function keepLayoutRefusal({ pdfOrigin, pdfLayout }: PdfSessionState): string {
  if (!pdfOrigin) return "pdfFixed.notPdf";
  return pdfLayout === "fixed" ? "pdfFixed.already" : "";
}

/** `report.pdf` → `report (flowing).docx`. */
export function flowingName(name: string | null | undefined): string {
  const stem = String(name ?? "").replace(/\.pdf$/i, "") || "document";
  return t("pdfReflow.fileName", { name: stem });
}

/** The session these commands act on. */
export interface PdfCommandsDocument extends PdfLayoutSource {
  readonly pdfOcrSummaryJson?: string;
  pdfOriginal(): Uint8Array | undefined;
}

/** The editor context these commands read (`docs/177`). */
export interface PdfCommandsEditor {
  readonly doc: PdfCommandsDocument | null;
  readonly currentName: string;
  setStatus(text: string, tone?: string): void;
  confirmDiscardIfEdited(): Promise<boolean>;
}

/** What `openBytes` is handed for a PDF reopen. */
export interface PdfOpenOptions {
  origin: string;
  sourceFormat?: string;
  cancelledStatus: string;
  failedStatus?: (reason: string) => string;
  prepare: () => Promise<PdfImportOutcome>;
}

/** The import controller (`createPdfImport`), as these commands use it. */
export interface PdfCommandsImport {
  run(bytes: Uint8Array | undefined, name: string, options?: PdfImportRunOptions): Promise<PdfImportOutcome>;
}

export interface PdfCommandsIo {
  pdfImport: PdfCommandsImport;
  openBytes(
    bytes: Uint8Array | undefined,
    name: string,
    format: undefined,
    handle: undefined,
    options: PdfOpenOptions,
  ): Promise<unknown>;
  search?: () => string;
  view?: { readonly location?: { readonly search?: string } };
}

/** One registry row these commands offer. */
export interface PdfCommandRow {
  id: string;
  label: string;
  group: string;
  kw: string;
  enabled: boolean;
  disabledReason?: string;
  checked?: boolean;
  radio?: boolean;
  run: () => void;
}

/** One action of the PDF summary dialog. */
export interface PdfSummaryAction {
  id: string;
  label: string;
  enabled: boolean;
  reason: string | undefined;
  run: () => void;
}

/**
 * @param {object} ed the editor context (`docs/177`).
 * @param {object} io
 * @param {object} io.pdfImport `createPdfImport`'s controller.
 * @param {Function} io.openBytes `editor_file_open.mjs`'s open, with `options.prepare`.
 * @param {() => string} [io.search] the page's query (the host's options).
 * @param {object} [io.view] `window`: its `location`.
 */
export function createPdfCommands(ed: PdfCommandsEditor, io: PdfCommandsIo) {
  const view = io.view ?? globalThis;
  const search = io.search ?? (() => view.location?.search ?? "");

  const state = (): PdfSessionState => ({
    pdfOrigin: Boolean(ed.doc?.pdfOrigin),
    pdfLayout: String(ed.doc?.pdfLayout ?? ""),
  });

  /** Opens the session's PDF again with every page as it is drawn. */
  async function keepExactLayout() {
    const refusal = keepLayoutRefusal(state());
    if (refusal) {
      ed.setStatus(t(refusal), "error");
      return;
    }
    const original = ed.doc?.pdfOriginal();
    const name = ed.currentName;
    if (!(await ed.confirmDiscardIfEdited())) return;
    await io.openBytes(original, name, undefined, undefined, {
      origin: "pdf",
      cancelledStatus: t("pdfFixed.cancelled", { name }),
      failedStatus: (reason) => t("pdfFixed.failed", { name, reason }),
      prepare: () => io.pdfImport.run(original, name, { mode: "fixed" }),
    });
  }

  /** Reopens the session's PDF FLOWING, as File ▸ Open opens one, keeping the
   *  original — the switch's way back from the exact layout, so the reader can
   *  switch again (owner, 2026-11-01). The same import, dialog and Cancel as
   *  Open; a session whose scans were read is read again. */
  async function reopenFlowing() {
    const refusal = layoutSwitchRefusal(ed.doc, "flowing");
    if (refusal) {
      ed.setStatus(t(refusal), "error");
      return;
    }
    const original = ed.doc?.pdfOriginal();
    const name = ed.currentName;
    if (!(await ed.confirmDiscardIfEdited())) return;
    await io.openBytes(original, name, undefined, undefined, {
      origin: "pdf",
      cancelledStatus: t("pdfFixed.cancelled", { name }),
      failedStatus: (reason) => t("pdfFixed.failed", { name, reason }),
      prepare: () => io.pdfImport.run(original, name, { layout: "flowing" }),
    });
  }

  /** Builds the flowing document from the session's PDF and opens it as a new
   *  document. */
  async function convertToFlowing() {
    const refusal = convertRefusal(state());
    if (refusal) {
      ed.setStatus(t(refusal), "error");
      return;
    }
    const original = ed.doc?.pdfOriginal();
    const name = ed.currentName;
    if (!(await ed.confirmDiscardIfEdited())) return;
    await io.openBytes(original, flowingName(name), undefined, undefined, {
      origin: "pdfReflow",
      sourceFormat: DOCX,
      cancelledStatus: t("pdfReflow.cancelled", { name }),
      failedStatus: (reason) => t("pdfReflow.failed", { name, reason }),
      prepare: () => io.pdfImport.run(original, name, { mode: "reflow" }),
    });
  }

  return {
    chip: null as { reflect(): void } | null,
    convertToFlowing,
    keepExactLayout,
    reopenFlowing,
    /** The layout switch's rows: View ▸ Page display ▸ PDF layout, the palette
     *  and the status-bar chip. Radio rows, the current layout checked. Both
     *  are enabled for a PDF session, the checked one included, so a reader
     *  can land on it and hear that it is checked; running it says "already
     *  open as …" in the status line. Disabled with the reason for any other
     *  document (SKILL §10). O(1). */
    layoutCommands(): PdfCommandRow[] {
      const layout = pdfLayoutOf(ed.doc);
      const reason = t("pdfLayout.notPdf");
      return [
        {
          id: LAYOUT_FLOWING_COMMAND,
          label: t("pdfLayout.flowingCommand"),
          group: "View",
          kw: "pdf layout flowing reflow paragraphs editable switch view",
          enabled: layout !== "",
          disabledReason: reason,
          checked: layout === "flowing",
          radio: true,
          run: () => void reopenFlowing(),
        },
        {
          id: LAYOUT_EXACT_COMMAND,
          label: t("pdfLayout.exactCommand"),
          group: "View",
          kw: "pdf layout exact fixed page as drawn original frames switch view",
          enabled: layout !== "",
          disabledReason: reason,
          checked: layout === "exact",
          radio: true,
          run: () => void keepExactLayout(),
        },
      ];
    },
    /** The summary dialog's actions: the same two commands, as buttons. */
    summaryActions(): PdfSummaryAction[] {
      return this.commands().map((command) => ({
        id: command.id,
        label: command.label,
        enabled: command.enabled,
        reason: command.disabledReason,
        run: command.run,
      }));
    },
    /** The registry rows: palette, File menu, File page. */
    commands(): PdfCommandRow[] {
      const now = state();
      const reflowRefusal = convertRefusal(now);
      const keepRefusal = keepLayoutRefusal(now);
      return [
        {
          id: KEEP_LAYOUT_COMMAND,
          label: t("pdfFixed.command"),
          group: "File",
          kw: "keep exact page layout fixed frames original pages pdf as drawn positioned",
          enabled: !keepRefusal,
          disabledReason: t(keepRefusal || "pdfFixed.notPdf"),
          run: () => void keepExactLayout(),
        },
        {
          id: CONVERT_COMMAND,
          label: t("pdfReflow.command"),
          group: "File",
          kw: "convert reflow flowing pdf editable paragraphs headings word docx export",
          enabled: !reflowRefusal,
          disabledReason: t(reflowRefusal || "pdfReflow.notPdf"),
          run: () => void convertToFlowing(),
        },
      ];
    },
  };
}

export type PdfCommands = ReturnType<typeof createPdfCommands>;
