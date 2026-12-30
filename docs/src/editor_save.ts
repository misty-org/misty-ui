// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Save and export: exporting the document in a chosen format, and Save itself.
// Moved out of `main.js` unchanged; it reaches the rest of the
// editor only through the context `ed`.
import type { WasmDocument, WasmExportArtifact } from "../pkg/misty_docs_wasm";
import { docsHost } from "./docs_host";
import { downloadBytes } from "./save_formats";
import { findingTotals } from "./compat_findings";
import { downloadNameForFormat } from "./format_io";

export interface SaveContext {
  readonly doc: WasmDocument | null;
  readonly currentSourceFormat: string;
  readonly currentName: string;
  markDocumentSaved(): void;
  compatFindings: { show(reportJson: string, kind: string): unknown };
  setStatus(text: string, kind?: string): void;
  saveFormatEl?: HTMLSelectElement | null;
  saveBtn?: HTMLElement | null;
}

/** Installs this domain on the editor context `ed` and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createSave(ed: SaveContext) {
  const docs = docsHost();
  /** Exports and downloads the document. */
  function exportDocumentAs(targetFormat: string, intent = "export") {
    if (!ed.doc || !targetFormat) return;
    try {
      let artifact: WasmExportArtifact;
      if (targetFormat === ed.currentSourceFormat) {
        try {
          artifact = ed.doc!.exportAs(targetFormat, "exact_if_unchanged");
        } catch {
          artifact = ed.doc!.exportAs(targetFormat, "preserve_when_safe");
        }
      } else {
        artifact = ed.doc!.exportAs(targetFormat, "semantic");
      }
      const bytes = artifact.bytes;
      const mimeType = artifact.mimeType;
      const extension = artifact.suggestedExtension;
      const report = artifact.reportJson;
      const findings = findingTotals(report).headline; // the chip's count: Word's bookkeeping excluded
      artifact.free();
      const named = downloadNameForFormat(ed.currentName, extension);
      const host = intent === "save" ? docs : null;
      const saved = host?.save ? (void host.save({ bytes, name: named, mimeType, format: targetFormat }), named) : downloadBytes(bytes, mimeType, named, document);
      ed.markDocumentSaved();
      ed.compatFindings.show(report, "export");
      ed.setStatus(
        findings === 0
          ? `Saved ${saved}`
          : `Saved ${saved} with ${findings.toLocaleString()} compatibility finding${findings === 1 ? "" : "s"}`,
      );
    } catch (err) {
      console.error(err);
      ed.setStatus(`Save failed: ${(err as { message?: string } | null)?.message ?? err}`, "error");
    }
  }

  /** Saves using the format chosen in the Save-format selector (default: source). */
  function saveDocument() {
    exportDocumentAs(ed.saveFormatEl && ed.saveFormatEl.value ? ed.saveFormatEl.value : ed.currentSourceFormat, "save");
  }
  ed.saveBtn?.addEventListener("click", saveDocument);

  /** Moves the caret to an engine Caret result (document bounds). Shift extends. */
  return { exportDocumentAs, saveDocument };
}
