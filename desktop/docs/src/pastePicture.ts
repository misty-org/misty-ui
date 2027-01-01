// SPDX-License-Identifier: Apache-2.0

import type { PictureRaster, WasmDocument } from "../pkg/misty_docs_wasm";
import { extractMarker, htmlToRuns } from "./clipboard";
import { t } from "./i18n";

export interface PictureRun {
  text?: string;
  paragraphBreak?: boolean;
  [field: string]: unknown;
}

export function pictureDpi(devicePixelRatio = 1): number {
  const ratio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  return Math.min(288, 96 * Math.max(2, ratio));
}

export function textToRuns(text: string | null | undefined): PictureRun[] {
  const runs: PictureRun[] = [];
  String(text ?? "")
    .split(/\r\n|\r|\n/)
    .forEach((line, index) => {
      if (index > 0) runs.push({ paragraphBreak: true });
      if (line) runs.push({ text: line });
    });
  return runs;
}

export function markerRuns(markerJson: string): PictureRun[] | null {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(markerJson);
  } catch {
    return null;
  }
  if (Array.isArray(parsed)) return parsed as PictureRun[];
  const runs = parsed && typeof parsed === "object" ? (parsed as { runs?: unknown }).runs : undefined;
  return Array.isArray(runs) ? (runs as PictureRun[]) : null;
}

const REFUSAL_KEYS: Readonly<Record<string, string>> = Object.freeze({
  "paste.picture-empty": "pastePicture.empty",
  "paste.picture-too-large": "pastePicture.tooLarge",
});

export interface PastePictureEditor {
  doc: WasmDocument | null;
  selection: { focus: { node: string } } | null;
  reviewMode?: string;
  blockMutationInViewing(): boolean;
  blockUntrackedInSuggesting(): boolean;
  insertImageFromBlob(blob: Blob, size?: { widthPx: number; heightPx: number }): Promise<unknown> | unknown;
  setStatus(text: string, kind?: string): void;
}

export interface PastePictureClipboard {
  read?: () => Promise<ClipboardItems>;
  readText?: () => Promise<string>;
}

export interface PastePictureIo {
  clipboard?: PastePictureClipboard;
  devicePixelRatio?: () => number;
}

export interface PasteRunsOptions {
  beforeInsert?: (() => unknown) | null;
}

export function createPasteAsPicture(ed: PastePictureEditor, io: PastePictureIo = {}) {
  const clipboard = (): PastePictureClipboard | undefined => io.clipboard ?? globalThis.navigator?.clipboard;
  const ratio = (): number => io.devicePixelRatio?.() ?? globalThis.devicePixelRatio ?? 1;

  function blocked(): boolean {
    if (!ed.doc || !ed.selection) return true;
    if (ed.blockMutationInViewing()) return true;
    return ed.blockUntrackedInSuggesting();
  }

  async function pasteRunsAsPicture(runs: readonly PictureRun[] | null | undefined, { beforeInsert = null }: PasteRunsOptions = {}): Promise<boolean> {
    if (blocked()) return false;
    if (!Array.isArray(runs) || !runs.some((run: PictureRun) => run.text && run.text.trim())) {
      ed.setStatus(t("pastePicture.empty"), "error");
      return false;
    }
    let raster: PictureRaster;
    try {
      raster = ed.doc!.rasterizeClipboard(ed.selection!.focus.node, JSON.stringify(runs), pictureDpi(ratio()));
    } catch (err) {
      const code = err && typeof err === "object" ? (err as { code?: unknown }).code : undefined;
      ed.setStatus(t((typeof code === "string" ? REFUSAL_KEYS[code] : undefined) ?? "pastePicture.failed"), "error");
      return false;
    }
    const png = raster.png;
    const scale = 96 / raster.dpi;
    const size = { widthPx: raster.widthPx * scale, heightPx: raster.heightPx * scale };
    raster.free?.();
    if (beforeInsert) await beforeInsert();
    await ed.insertImageFromBlob(new Blob([png as BlobPart], { type: "image/png" }), size);
    return true;
  }

  async function pasteAsPicture(): Promise<void> {
    if (blocked()) return;
    const board = clipboard();
    let items: ClipboardItems = [];
    let refused = 0;
    try {
      items = board?.read ? await board.read() : [];
    } catch {
      items = [];
      refused += 1;
    }
    for (const item of items) {
      const imageType = item.types.find((type) => type.startsWith("image/"));
      if (!imageType) continue;
      await ed.insertImageFromBlob(await item.getType(imageType));
      return;
    }
    for (const item of items) {
      if (!item.types.includes("text/html")) continue;
      const html = await (await item.getType("text/html")).text();
      const marker = extractMarker(html);
      const runs: PictureRun[] | null = marker ? markerRuns(marker) : htmlToRuns(new DOMParser().parseFromString(html, "text/html").body);
      if (runs?.length) {
        await pasteRunsAsPicture(runs);
        return;
      }
    }
    let text = "";
    try {
      text = (await board?.readText?.()) ?? "";
    } catch {
      text = "";
      refused += 1;
    }
    if (text) {
      await pasteRunsAsPicture(textToRuns(text));
      return;
    }
    ed.setStatus(t(refused === 2 ? "pastePicture.blocked" : "pastePicture.nothing"), "error");
  }

  return { pasteAsPicture, pasteRunsAsPicture };
}
