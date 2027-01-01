// SPDX-License-Identifier: Apache-2.0

import {
  cellsFromClipboardHtml,
  clipToOS,
  draw,
  effectiveRange,
  lastClipTsv,
  messageBox,
  state,
  status,
  stopMarch,
  wasm,
} from "./editor.core";

export interface CellRange {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}

export interface SelectionGrid {
  rows: number[];
  cols: number[];
}

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
};

export function htmlText(raw: unknown): string {
  return String(raw).replace(/[&<>"']/g, (c) => HTML_ENTITIES[c] ?? c);
}

/// Hand a produced file to whatever can put it somewhere.
///
/// Every download funnels through here: an anchor download, which resolves at
/// once to the file's name.
export function download(
  data: string | Uint8Array,
  name: string,
  type: string,
): Promise<string | null> {
  const part: BlobPart = typeof data === "string" ? data : new Uint8Array(data);
  const blob = new Blob([part], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
  return Promise.resolve(name);
}

const OS_CLIPBOARD_REFUSED = "the system clipboard was refused — other applications will not see it";

const MULTIPLE_SELECTIONS = "This action won't work on multiple selections.";

export function selectionGrid(areas: readonly CellRange[]): SelectionGrid | null {
  const cuts = [...new Set(areas.flatMap((a) => [a.r0, a.r1 + 1]))].sort((p, q) => p - q);
  const rows: number[] = [];
  let cols: number[] | null = null;
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [b0, b1] = [cuts[i], cuts[i + 1] - 1];
    const here = areas.filter((a) => a.r0 <= b0 && a.r1 >= b1);
    if (!here.length) continue;
    const set = new Set<number>();
    for (const a of here) for (let c = a.c0; c <= a.c1; c++) set.add(c);
    const band = [...set].sort((p, q) => p - q);
    if (here.reduce((n, a) => n + a.c1 - a.c0 + 1, 0) !== band.length) return null;
    if (cols && (cols.length !== band.length || cols.some((c, k) => c !== band[k]))) return null;
    cols = band;
    for (let r = b0; r <= b1; r++) rows.push(r);
  }
  return cols ? { rows, cols } : null;
}

function selectedAreas(): CellRange[] {
  return state.ranges.concat([effectiveRange()]);
}

export async function doCopy(): Promise<void> {
  const areas = selectedAreas();
  let grid: SelectionGrid | null = null;
  if (areas.length > 1) {
    grid = selectionGrid(areas);
    if (!grid) { messageBox(MULTIPLE_SELECTIONS); return; }
  }
  const outline: CellRange = grid
    ? { r0: grid.rows[0], c0: grid.cols[0], r1: grid.rows[grid.rows.length - 1], c1: grid.cols[grid.cols.length - 1] }
    : effectiveRange();
  status.textContent = (await clipToOS(outline, false, grid))
    ? ""
    : `copied here — ${OS_CLIPBOARD_REFUSED}`;
}

export async function doCut(): Promise<void> {
  if (state.ranges.length) { messageBox(MULTIPLE_SELECTIONS); return; }
  status.textContent = (await clipToOS(effectiveRange(), true))
    ? ""
    : `cut here — ${OS_CLIPBOARD_REFUSED}`;
}

export function doPasteMode(mode: string): void {
  try {
    if (!wasm.session_clip_has()) { status.textContent = "clipboard is empty"; return; }
    wasm.session_clip_paste_mode(state.sheet, state.sel.row, state.sel.col, mode);
    if (!wasm.session_clip_has()) stopMarch();
    draw();
    status.textContent = "";
  } catch { status.textContent = "paste blocked"; }
}

export async function clipboardHtml(event?: ClipboardEvent | null): Promise<string> {
  const fromEvent = event?.clipboardData?.getData("text/html");
  if (fromEvent) return fromEvent;
  try {
    for (const item of await navigator.clipboard.read()) {
      if (item.types.includes("text/html")) return await (await item.getType("text/html")).text();
    }
  } catch {}
  return "";
}

export async function doPaste(event?: ClipboardEvent | null): Promise<void> {
  try {
    let osText = event?.clipboardData?.getData("text/plain") ?? "";
    if (!osText) { try { osText = await navigator.clipboard.readText(); } catch {} }
    if (wasm.session_clip_has() && (osText === lastClipTsv || osText === "")) {
      wasm.session_clip_paste(state.sheet, state.sel.row, state.sel.col);
    } else {
      const cells = cellsFromClipboardHtml(await clipboardHtml(event));
      if (cells) {
        wasm.session_paste_html(state.sheet, state.sel.row, state.sel.col, JSON.stringify(cells));
      } else {
        wasm.session_paste_tsv(state.sheet, state.sel.row, state.sel.col, osText);
      }
    }
    if (!wasm.session_clip_has()) stopMarch();
    draw();
    status.textContent = "";
  } catch { status.textContent = "paste blocked"; }
}

export function decodeTextBytes(bytes: Uint8Array): Uint8Array {
  const enc = (label: string): Uint8Array => new TextEncoder().encode(new TextDecoder(label).decode(bytes));
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) return enc("utf-16le");
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) return enc("utf-16be");
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return bytes.slice(3);
  }
  const probe = bytes.subarray(0, Math.min(bytes.length, 512));
  let zeros = 0;
  for (const b of probe) if (b === 0) zeros += 1;
  if (probe.length > 8 && zeros > probe.length / 4) {
    return enc(bytes[0] === 0 ? "utf-16be" : "utf-16le");
  }
  return bytes;
}
