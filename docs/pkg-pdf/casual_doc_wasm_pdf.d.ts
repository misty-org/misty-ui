/* tslint:disable */
/* eslint-disable */

/**
 * A PDF import in progress.
 */
export class PdfImportJob {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Stops the job and drops the partial build. Idempotent.
     */
    cancel(): void;
    /**
     * The flowing document (the default open, and "Convert to flowing
     * document", `docs/182` §4): the finished import reconstructed into
     * paragraphs, headings, lists, tables, header and footer, footnotes and
     * columns, as a package for the main module's `openPdfReflow`. Its
     * findings are the whole import's (`PdfImport::flowing`): what reading
     * the pages found, what the reconstruction inferred, and
     * `pdf.import.layout_inferred`. Runs any pages left.
     * O(document log document).
     *
     * # Errors
     *
     * As [`Self::finish`], or a reflow whose result fails validation.
     */
    finishReflowed(): Uint8Array;
    /**
     * The finished import as a package for the main module's
     * `openPdfImport`. Runs any pages left. O(document).
     *
     * # Errors
     *
     * Cancellation, a page that failed (a CMap nobody had sets
     * [`Self::needed_cmaps`]), or an invalid model.
     */
    finish(): Uint8Array;
    /**
     * Imports at most `budget` pages (at least one). O(budget pages).
     */
    step(budget: number): string;
    /**
     * The predefined CMaps the file names that no source has: a host fetches
     * these ([`provide_cmap`]) before the first step, or after a finish that
     * failed for want of one ([`Self::needed_cmaps`]). O(fonts).
     */
    readonly missingCMaps: string[];
    /**
     * After a finish that failed because a page needed CMaps nobody had:
     * their names, so the host can fetch them and import again. O(1).
     */
    readonly neededCMaps: string[];
    /**
     * After a finish: what OCR did, as JSON (`rasterPages`, `hybridPages`,
     * `regionsRecognized`, `regionsSkipped`, `wordsKept`, `provider`), for the
     * summary's "Recognise text" offer. Empty before. O(1).
     */
    readonly ocrSummaryJson: string;
    /**
     * Pages in the PDF. O(1).
     */
    readonly pageCount: number;
    /**
     * Pages imported so far. O(1).
     */
    readonly pagesDone: number;
    /**
     * Pages read so far that need optical recognition (scans, and pages
     * that mix native text with a picture of text). Read between steps: the
     * editor starts loading its recognition models in its OCR worker the
     * first time this is non-zero, while the rest of the import runs
     * (`docs/182` §17a.5). O(pages read).
     */
    readonly scannedPages: number;
    /**
     * `pending`, `done`, `cancelled` or `failed`. O(1).
     */
    readonly status: string;
}

/**
 * A loaded PP-OCRv5 provider, built once and reused by every import.
 */
export class PdfOcrEngine {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Loads the models. O(model bytes).
     *
     * # Errors
     *
     * A model that does not load, or no pack.
     */
    static load(models: PdfOcrModels): PdfOcrEngine;
}

/**
 * OCR model bytes the host obtained (a cache, its own fetch): a detection
 * model and one or more recognition packs (`docs/182` §20).
 */
export class PdfOcrModels {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Adds a recognition pack: its name, ONNX bytes and dictionary text.
     */
    addPack(name: string, model: Uint8Array, dictionary: string): void;
    /**
     * Starts a model set with the PP-OCRv5 detection model's ONNX bytes.
     */
    constructor(detection: Uint8Array);
}

/**
 * Admits `bytes` as a PDF and returns the job, or the reader's refusal.
 * O(document) in bytes (admission).
 *
 * # Errors
 *
 * The reader's refusal (encrypted, a limit, not a PDF), as a sentence.
 */
export function beginPdfImport(bytes: Uint8Array): PdfImportJob;

/**
 * [`begin_pdf_import`] with OCR: scanned pages and unmapped runs are read by
 * `engine` (`docs/182` P5).
 *
 * # Errors
 *
 * As [`begin_pdf_import`].
 */
export function beginPdfImportWithOcr(bytes: Uint8Array, engine: PdfOcrEngine): PdfImportJob;

/**
 * This module's build, for the host's diagnostics and the size guard.
 */
export function pdfModuleVersion(): string;

/**
 * The byte-preserving save's plan (`docs/182` §17a): `baseline` is the
 * package's baseline the main module kept, `document_json` the session's
 * document as `Document::to_json` wrote it. The answer is a
 * `casual-doc-pdf-wire` `SaveAnswer`'s bytes: write the original back, a
 * refusal with its reason, or the pages to rewrite with their parts read
 * from `original`. O(document + original).
 */
export function planSave(original: Uint8Array, baseline: Uint8Array, document_json: Uint8Array): Uint8Array;

/**
 * Registers a predefined CMap's file the host fetched (`UniJIS-UCS2-H`, …).
 * Kept for the module's lifetime; a name that is not predefined is ignored.
 */
export function provideCMap(name: string, bytes: Uint8Array): void;

/**
 * Installs the host's face source for the standard 14 (`provision`). Each
 * face is asked for once and kept.
 */
export function setFaceHost(host: any): void;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_pdfimportjob_free: (a: number, b: number) => void;
    readonly __wbg_pdfocrengine_free: (a: number, b: number) => void;
    readonly __wbg_pdfocrmodels_free: (a: number, b: number) => void;
    readonly beginPdfImport: (a: number, b: number, c: number) => void;
    readonly beginPdfImportWithOcr: (a: number, b: number, c: number, d: number) => void;
    readonly pdfModuleVersion: (a: number) => void;
    readonly pdfimportjob_cancel: (a: number) => void;
    readonly pdfimportjob_finish: (a: number, b: number) => void;
    readonly pdfimportjob_finishReflowed: (a: number, b: number) => void;
    readonly pdfimportjob_missingCMaps: (a: number, b: number) => void;
    readonly pdfimportjob_neededCMaps: (a: number, b: number) => void;
    readonly pdfimportjob_ocrSummaryJson: (a: number, b: number) => void;
    readonly pdfimportjob_pageCount: (a: number) => number;
    readonly pdfimportjob_pagesDone: (a: number) => number;
    readonly pdfimportjob_scannedPages: (a: number) => number;
    readonly pdfimportjob_status: (a: number, b: number) => void;
    readonly pdfimportjob_step: (a: number, b: number, c: number) => void;
    readonly pdfocrengine_load: (a: number, b: number) => void;
    readonly pdfocrmodels_addPack: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
    readonly pdfocrmodels_new: (a: number, b: number) => number;
    readonly planSave: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
    readonly provideCMap: (a: number, b: number, c: number, d: number) => void;
    readonly setFaceHost: (a: number) => void;
    readonly __wbindgen_export: (a: number, b: number) => number;
    readonly __wbindgen_export2: (a: number) => void;
    readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
    readonly __wbindgen_export3: (a: number, b: number, c: number) => void;
    readonly __wbindgen_export4: (a: number, b: number, c: number, d: number) => number;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
