// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The editor's PDF module, fetched the first time a PDF is opened
// (`docs/182` §17a).
//
// The main engine module links no PDF reader: hayro, the importer and OCR are
// a second WebAssembly module (`pkg-pdf/`, built by `build.sh`), so opening a
// DOCX never downloads them. This file is the one place that loads it:
//
//   * once: the first successful load is kept, so a second PDF open reuses it
//     (the module's own memory stays alive with it);
//   * with progress: the wasm is fetched as a stream and its bytes counted
//     against `Content-Length`, so the dialog can say how much is left;
//   * cancellable: an `AbortSignal` stops the fetch, and a cancelled or failed
//     load leaves nothing behind, so the next PDF open simply tries again;
//   * wired: on load it hands the PDF module the faces the main module ships
//     (the standard 14 resolve to Liberation, `casual-doc-pdf-read`
//     `provision`), and hands the main module the PDF module's half of the
//     byte-preserving save (`setPdfSavePlanner`): the import's digests, the
//     plan and the hayro half all live there, so the main module only lays
//     out the overlay and writes the update.
//
// No service worker exists in this app, so there is no offline cache to join;
// the browser's HTTP cache keeps the module like every other stamped asset.
//
// URLs carry this module's own `?v=` stamp (`stamp-assets.py`): the import
// map stamps the glue, and the wasm fetched here takes the same query, so a
// deploy can never pair a new glue with a cached old binary.

import { bundledFace, setPdfSavePlanner } from "../pkg/casual_doc_wasm";

const WASM = "../pkg-pdf/casual_doc_wasm_pdf_bg.wasm";

export interface PdfImportJob {
  step(pages: number): string;
  readonly pagesDone: number;
  readonly pageCount: number;
  readonly missingCMaps: string[];
  readonly scannedPages?: number;
  readonly ocrSummaryJson?: string;
  readonly neededCMaps?: string[];
  cancel(): void;
  finish(): Uint8Array;
  finishReflowed(): Uint8Array;
  free(): void;
}

export interface PdfFaceHost {
  face: (family: string, bold: boolean, italic: boolean) => Uint8Array | undefined;
}

/** The PDF module's namespace, as this editor uses it. */
export interface PdfModule {
  default(init: { module_or_path: Uint8Array }): Promise<unknown>;
  setFaceHost(host: PdfFaceHost): void;
  planSave(original: unknown, baseline: unknown, documentJson: unknown): unknown;
  beginPdfImport(bytes: Uint8Array): PdfImportJob;
  provideCMap(name: string, bytes: Uint8Array): void;
}

export interface PdfModuleLoadIo {
  onProgress?: (received: number, total: number) => void;
  signal?: AbortSignal;
  base?: string;
  fetch?: (url: URL, init: RequestInit) => Promise<Response>;
}

/** The PDF module is one wasm instance for the page, as the main engine is: every open document shares it, as
 *  they share `i18n`'s catalogues. */
const pdfWasm = {
  /** The loaded module's namespace, once a load has succeeded. */
  loaded: null as PdfModule | null,
  /** The load in flight, shared by concurrent callers. */
  pending: null as Promise<PdfModule> | null,
  /** How many times the wasm was actually fetched (the e2e's reuse check). */
  fetches: 0,
};

/** Whether the PDF module is loaded. */
export function pdfModuleLoaded(): boolean {
  return pdfWasm.loaded !== null;
}

/** The loaded module, or null. */
export function loadedPdfModule(): PdfModule | null {
  return pdfWasm.loaded;
}

/** The stamped URL of `path`, relative to this module. */
function stamped(path: string | URL, base: string): URL {
  const url = new URL(path, base);
  url.search = new URL(base).search;
  return url;
}

/**
 * Reads `response`'s body, reporting bytes as they arrive.
 *
 * @returns {Promise<Uint8Array>}
 */
async function readWithProgress(
  response: Response,
  onProgress: ((received: number, total: number) => void) | undefined,
): Promise<Uint8Array> {
  const total = Number(response.headers.get("content-length")) || 0;
  if (!response.body?.getReader) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    onProgress?.(bytes.length, total || bytes.length);
    return bytes;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  onProgress?.(0, total);
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress?.(received, total);
  }
  const bytes = new Uint8Array(received);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.length;
  }
  return bytes;
}

/**
 * Loads the PDF module, or returns the one already loaded.
 *
 * @param {object} [io]
 * @param {(received: number, total: number) => void} [io.onProgress] bytes of
 *   the wasm received so far, and the total when the server said it (else 0).
 * @param {AbortSignal} [io.signal] aborts the fetch; the promise rejects with
 *   an `AbortError` and nothing is kept.
 * @param {string} [io.base] the URL the module paths resolve against
 *   (`import.meta.url`; a test passes its own).
 * @param {(url: URL, init: object) => Promise<Response>} [io.fetch]
 * @returns {Promise<object>} the module's namespace.
 */
export async function loadPdfModule(io: PdfModuleLoadIo = {}): Promise<PdfModule> {
  if (pdfWasm.loaded) return pdfWasm.loaded;
  if (pdfWasm.pending) return pdfWasm.pending;
  const base = io.base ?? import.meta.url;
  const doFetch = io.fetch ?? ((url: URL, init: RequestInit) => fetch(url, init));
  pdfWasm.pending = (async () => {
    try {
      const glue: PdfModule = await import("../pkg-pdf/casual_doc_wasm_pdf");
      pdfWasm.fetches += 1;
      const wasm = io.base === undefined ? new URL("../pkg-pdf/casual_doc_wasm_pdf_bg.wasm", import.meta.url) : WASM;
      const response = await doFetch(stamped(wasm, base), { signal: io.signal });
      if (!response.ok) throw new Error(`the PDF module returned ${response.status}`);
      const bytes = await readWithProgress(response, io.onProgress);
      io.signal?.throwIfAborted?.();
      await glue.default({ module_or_path: bytes });
      // The faces the PDF module draws the standard 14 with are the main
      // module's own: asked for once each, by family and style.
      glue.setFaceHost({ face: (family, bold, italic) => bundledFace(family, bold, italic) });
      // And the main module's save asks this one what changed and for the
      // original's edited pages (`docs/182` §17a).
      setPdfSavePlanner({
        planSave: (original: unknown, baseline: unknown, documentJson: unknown) =>
          glue.planSave(original, baseline, documentJson),
      });
      pdfWasm.loaded = glue;
      return glue;
    } finally {
      pdfWasm.pending = null;
    }
  })();
  return pdfWasm.pending;
}

const PDF_FORMAT = "application.pdf";

/**
 * Whether saving a `sourceFormat` document as `targetFormat` needs the PDF
 * module on THIS thread first: a PDF session saved as PDF, before the module
 * has registered its save planner here.
 *
 * Since HF-423 a PDF is read in the OCR worker, which loads its own copy of
 * the PDF module, so opening a PDF no longer loads one on the main thread —
 * and with it went the `setPdfSavePlanner` registration `loadPdfModule`
 * makes. The main module's PDF save asks the planner synchronously and, with
 * none registered, fell back to the semantic writer: an edited PDF saved as a
 * brand-new file instead of an incremental update appended to the original
 * (`docs/182` §17a). The module is now loaded at the first save that needs
 * it, not at open, so an open still fetches it once.
 *
 * Complexity: O(1).
 */
export function needsPdfSavePlanner(sourceFormat: string, targetFormat: string): boolean {
  return pdfWasm.loaded === null && sourceFormat === PDF_FORMAT && targetFormat === PDF_FORMAT;
}

/**
 * Loads the PDF module on this thread so its save planner is registered.
 * Resolves `false` when it cannot be loaded (offline, a failed fetch): the save
 * then goes ahead on the semantic writer, which reports itself, rather than
 * not saving at all.
 *
 * @returns {Promise<boolean>}
 */
export async function ensurePdfSavePlanner(): Promise<boolean> {
  if (pdfWasm.loaded) return true;
  try {
    await loadPdfModule();
    return true;
  } catch {
    return false;
  }
}

/** For the e2e and diagnostics: how many times the wasm was fetched. */
export function pdfModuleFetches(): number {
  return pdfWasm.fetches;
}
