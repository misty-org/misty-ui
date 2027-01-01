// SPDX-License-Identifier: Apache-2.0

import type { PageBitmap, WasmDocument } from "../pkg/misty_docs_wasm";
import { defineLocal, type DocsScope } from "./scope";
import { TWIPS_PER_INCH } from "./units";

const PRINT_DPI = 150;

const printLocal = defineLocal("print", () => ({
  container: null as HTMLElement | null,
  style: null as HTMLStyleElement | null,
}));

function teardownPrint(scope: DocsScope): void {
  const local = printLocal(scope);
  local.container?.remove();
  local.container = null;
  local.style?.remove();
  local.style = null;
}

export interface PrintPageSize {
  widthTwip: number;
  heightTwip: number;
}

export interface NamedPageRules {
  rules: string;
  names: string[];
}

export function namedPageRules(sizes: ReadonlyArray<PrintPageSize>): NamedPageRules {
  const byKey = new Map<string, string>();
  const rules: string[] = [];
  const names = sizes.map(({ widthTwip, heightTwip }) => {
    const key = `${Math.round(widthTwip)}x${Math.round(heightTwip)}`;
    if (!byKey.has(key)) {
      const name = `misty-docs-sheet-${byKey.size}`;
      byKey.set(key, name);
      const w = widthTwip / TWIPS_PER_INCH;
      const h = heightTwip / TWIPS_PER_INCH;
      rules.push(`@page ${name} { size: ${w}in ${h}in; margin: 0; }`);
    }
    return byKey.get(key) as string;
  });
  return { rules: rules.join("\n  "), names };
}

function buildPrintStyle(wIn: number, hIn: number, namedRules = ""): HTMLStyleElement {
  const style = document.createElement("style");
  style.id = "printStyle";
  style.textContent = `
#printContainer { display: none; }
@media print {
  html, body, .misty-docs-html, .misty-docs-root { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  body *:not(#printContainer):not(#printContainer *):not(:has(#printContainer)) { display: none !important; }
  body :has(#printContainer) { display: block !important; position: static !important; inset: auto !important; width: auto !important; height: auto !important; min-width: 0 !important; min-height: 0 !important; max-width: none !important; max-height: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important; overflow: visible !important; transform: none !important; contain: none !important; background: #fff !important; }
  #printContainer { display: block !important; }
  #printContainer .print-page { display: block; break-after: page; page-break-after: always; }
  #printContainer .print-page:last-child { break-after: auto; page-break-after: auto; }
  @page { size: ${wIn}in ${hIn}in; margin: 0; }
  ${namedRules}
}`;
  return style;
}

const PDF_FORMAT = "application.pdf";

const PRINT_FRAME_TTL_MS = 120_000;

const PRINT_FRAME_LOAD_TIMEOUT_MS = 4_000;

async function printViaPdf(doc: WasmDocument, root: HTMLElement): Promise<boolean> {
  let bytes: Uint8Array;
  try {
    const artifact = doc.exportAs(PDF_FORMAT, "semantic");
    bytes = artifact.bytes;
    artifact.free();
  } catch (err) {
    console.warn("print: PDF export unavailable, falling back to raster:", (err as Error | undefined)?.message ?? err);
    return false;
  }
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/pdf" }));
  const frame = document.createElement("iframe");
  frame.id = "printFrame";
  frame.setAttribute("aria-hidden", "true");
  frame.setAttribute("tabindex", "-1");
  frame.inert = true;
  const previousFocus = document.activeElement as HTMLElement | null;
  const restoreFocus = () => {
    if (document.activeElement !== frame) return;
    frame.blur();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  };
  frame.style.cssText =
    "position:fixed; right:0; bottom:0; width:1px; height:1px; opacity:0; border:0; pointer-events:none;";
  let loadTimer = 0;
  const loaded = new Promise<unknown>((resolve, reject) => {
    frame.addEventListener("load", resolve, { once: true });
    frame.addEventListener("error", reject, { once: true });
    loadTimer = window.setTimeout(
      () => reject(new Error("the print frame did not load the PDF")),
      PRINT_FRAME_LOAD_TIMEOUT_MS,
    );
  });
  frame.src = url;
  root.appendChild(frame);
  try {
    await loaded;
    clearTimeout(loadTimer);
    const view = frame.contentWindow;
    if (!view) throw new Error("print frame has no view");
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      restoreFocus();
      frame.remove();
      URL.revokeObjectURL(url);
    };
    view.addEventListener?.("afterprint", cleanup, { once: true });
    setTimeout(cleanup, PRINT_FRAME_TTL_MS);
    frame.inert = false;
    view.focus();
    try {
      view.print();
    } finally {
      restoreFocus();
    }
    return true;
  } catch (err) {
    console.warn("print: PDF handoff failed, falling back to raster:", (err as Error | undefined)?.message ?? err);
    clearTimeout(loadTimer);
    frame.remove();
    URL.revokeObjectURL(url);
    return false;
  }
}

export async function printDocument(doc: WasmDocument | null | undefined, scope: DocsScope): Promise<void> {
  if (!doc) return;
  await withPagedLayout(doc, async () => {
    if (await printViaPdf(doc, scope.body)) return;
    printViaRaster(doc, scope);
  });
}

export async function withPagedLayout(doc: WasmDocument, build: () => unknown): Promise<void> {
  let restore: [number, number, number] | null = null;
  try {
    const view: { reflow?: boolean; contentWidthTwip: number; tileHeightTwip: number; gutterTwip: number } = JSON.parse(doc.layoutView ?? "{}");
    if (view.reflow) {
      restore = [view.contentWidthTwip, view.tileHeightTwip, view.gutterTwip];
      doc.setLayoutView(0, 0, 0);
    }
  } catch {
    restore = null;
  }
  const refold = expandFolds(doc);
  try {
    await build();
  } finally {
    refold();
    if (restore) doc.setLayoutView(...restore);
  }
}

function expandFolds(doc: WasmDocument): () => void {
  let folded: unknown[] = [];
  try {
    folded = JSON.parse(doc.foldState()).folded ?? [];
    if (!folded.length) return () => {};
    doc.unfoldAll();
  } catch {
    return () => {};
  }
  return () => {
    try {
      doc.setFoldSet(JSON.stringify(folded));
    } catch {
    }
  };
}

function printViaRaster(doc: WasmDocument, scope: DocsScope): void {
  teardownPrint(scope);
  const count = doc.pageCount;
  if (!count) return;

  const first = doc.pageSize(0);
  const sheetWIn = first.widthTwip / TWIPS_PER_INCH;
  const sheetHIn = first.heightTwip / TWIPS_PER_INCH;
  first.free();

  const container = document.createElement("div");
  container.id = "printContainer";
  container.setAttribute("aria-hidden", "true");

  const sizes: PrintPageSize[] = [];
  for (let i = 0; i < count; i++) {
    const size = doc.pageSize(i);
    sizes.push({ widthTwip: size.widthTwip, heightTwip: size.heightTwip });
    size.free();
  }
  const named = namedPageRules(sizes);

  for (let i = 0; i < count; i++) {
    let bmp: PageBitmap;
    try {
      bmp = doc.renderPage(i, PRINT_DPI);
    } catch (err) {
      console.error(`print render page ${i}`, err);
      continue;
    }
    const canvas = document.createElement("canvas");
    canvas.className = "print-page";
    canvas.width = bmp.widthPx;
    canvas.height = bmp.heightPx;
    (canvas.getContext("2d") as CanvasRenderingContext2D).putImageData(new ImageData(bmp.rgba as Uint8ClampedArray<ArrayBuffer>, bmp.widthPx, bmp.heightPx), 0, 0);
    bmp.free();
    canvas.style.width = `${sizes[i].widthTwip / TWIPS_PER_INCH}in`;
    canvas.style.height = `${sizes[i].heightTwip / TWIPS_PER_INCH}in`;
    canvas.style.page = named.names[i];
    canvas.dataset.printSheet = named.names[i];
    container.appendChild(canvas);
  }

  const local = printLocal(scope);
  local.style = buildPrintStyle(sheetWIn, sheetHIn, named.rules);
  scope.body.appendChild(local.style);
  local.container = container;
  scope.body.appendChild(container);
  try {
    window.print();
  } finally {
    teardownPrint(scope);
  }
}
