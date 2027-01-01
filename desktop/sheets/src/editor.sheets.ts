// SPDX-License-Identifier: Apache-2.0

import { editorSignal } from "./domRoot";
import { chromeSlice, maybeCurrentScope } from "./scope";
import { setSheetsUi } from "./sheetsUiStore";
import { sheetsHost } from "./sheetsHost";
import { syncVolatileClock } from "./editor.selection";
import type { CellRange } from "./editor.selection";
import { asOneUndoStep } from "./editor.formatting";
import { offerAutostartMacros } from "./editor.macros-window";
import { noteOpenedBytes } from "./editor.network";
import { openInWorker, saveInWorker, yieldFrame } from "./editor.files";
import {
  HH,
  HW,
  ZOOM_MAX,
  ZOOM_MIN,
  afterFilterChange,
  allRanges,
  applyCommandRules,
  clearHeightMemo,
  clearKeepWaiting,
  colAtX,
  confirmModal,
  decodeTextBytes,
  download,
  draw,
  endInline,
  errText,
  formatSel,
  friendlyOpenError,
  imageCache,
  invalidateGrowth,
  offerKeepWaiting,
  openBudgetMs,
  recalcBudgetMs,
  renderTabs,
  reportImportIssues,
  resize,
  rowAtY,
  select,
  sheetNameAt,
  sheetViews,
  state,
  status,
  statusError,
  stopMarch,
  syncClock,
  clockReading,
  tabsEl,
  tryEdit,
  wasStopped,
  wasm,
} from "./editor.core";

export interface OutlineLine {
  l: number;
  b?: boolean;
  c?: boolean;
}

export interface ViewOptions {
  formulas: boolean;
  zeros: boolean;
}

export interface CommentReply {
  author?: string;
  text?: string;
  created?: string;
}

export interface CommentThread {
  text?: string;
  author?: string;
  created?: string;
  resolved?: boolean;
  replies?: CommentReply[];
}

export interface SavedAt {
  at: number;
  generation: number;
}

export type DownloadMenuItem = [string, () => Promise<void>];

type WriteRequest =
  | { native: true; ext?: undefined; delim?: undefined; sheet?: undefined }
  | { native?: false; ext: string; delim?: undefined; sheet?: undefined }
  | { native?: false; ext: string; delim: number; sheet: number };

interface WrittenBytes extends SavedAt {
  bytes?: Uint8Array;
  text?: string;
}

interface PreparedOpen {
  ext: string;
  isText: boolean;
  bytes: Uint8Array;
}

function errorPrep(e: unknown): PreparedOpen | undefined {
  if (typeof e === "object" && e !== null && "prep" in e) {
    return (e as { prep?: PreparedOpen }).prep;
  }
  return undefined;
}

export function setZoom(z: number): void {
  const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100));
  if (next === state.zoom) {
    renderZoom();
    return;
  }
  state.zoom = next;
  clearHeightMemo();
  invalidateGrowth();
  resize();
  renderZoom();
}

export function renderZoom(): void {
  const pct = Math.round((state.zoom || 1) * 100);
  const scope = maybeCurrentScope();
  if (scope) chromeSlice.set(scope, { zoomPct: pct });
}

export function wireZoom(): void {
  renderZoom();
}

export function updateSheetNav(): void {}

// Sheet tab navigation is rendered in React inside `SheetBar.tsx`.

export function commitFreezeDrag(axis: "col" | "row", px: number, py: number): void {
  const F = state.freeze;
  let fr = F.fr, fc = F.fc;
  if (axis === "col") {
    fc = px <= HW + 2 ? 0 : Math.max(0, colAtX(px));
  } else {
    fr = py <= HH + 2 ? 0 : Math.max(0, rowAtY(py));
  }
  try { wasm.session_set_freeze(state.sheet, fr, fc); } catch (e) { statusError(errText(e)); }
  status.textContent = (fc || fr) ? "freeze updated" : "unfrozen";
}

export function setEndMode(on: boolean): void {
  if (state.endMode === on) return;
  state.endMode = on;
  if (status) status.textContent = on ? "End mode — press an arrow key" : "";
}

export function readOutline(first: number, count: number, columns: boolean): Record<number, OutlineLine> {
  const f = columns ? state.freeze.fc : state.freeze.fr;
  const from = f > 0 ? 0 : first;
  const span = (first - from) + count + 2;
  const out: Record<number, OutlineLine> = {};
  try {
    const parsed = JSON.parse(wasm.session_outline(state.sheet, from, span, columns)) as { lines: OutlineLine[] };
    parsed.lines.forEach((l, i) => { out[from + i] = l; });
  } catch {}
  return out;
}

export function setCellProtection(which: "locked" | "hidden"): void {
  let now = false;
  try {
    const prot = JSON.parse(
      wasm.session_cell_protection(state.sheet, state.sel.row, state.sel.col)) as Record<string, unknown>;
    now = !!prot[which];
  } catch {}
  formatSel((s: CellRange) => wasm.session_set_cell_protection(
    state.sheet, s.r0, s.c0, s.r1, s.c1, which, !now));
  status.textContent = which === "locked"
    ? (now ? "unlocked — takes effect while the sheet is protected"
           : "locked — takes effect while the sheet is protected")
    : (now ? "formula shown" : "formula hidden while the sheet is protected");
}

export function sheetProtectedNow(): boolean {
  try {
    const list = JSON.parse(wasm.session_sheet_protected()) as unknown[];
    return !!list[state.sheet];
  } catch { return false; }
}

export function viewOptions(): ViewOptions {
  try { return JSON.parse(wasm.session_view_options(state.sheet)) as ViewOptions; }
  catch { return { formulas: false, zeros: true }; }
}

export function setViewOption(which: keyof ViewOptions): void {
  const now = !!viewOptions()[which];
  tryEdit(() => wasm.session_set_view_option(state.sheet, which, !now));
}

export function setFreeze(kind: "gridlines" | "sel" | "row" | "col" | "none"): void {
  if (kind === "gridlines") {
    try { wasm.session_set_gridlines_hidden(state.sheet, !wasm.session_gridlines_hidden(state.sheet)); }
    catch (e) { statusError(errText(e)); }
    draw();
    return;
  }
  let rows = 0, cols = 0;
  if (kind === "sel") { rows = state.sel.row; cols = state.sel.col; }
  else if (kind === "row") rows = 1;
  else if (kind === "col") cols = 1;
  try {
    wasm.session_set_freeze(state.sheet, rows, cols);
    if (kind === "sel") {
      if (rows) state.scrollY = 0;
      if (cols) state.scrollX = 0;
    }
  } catch (e) { statusError(errText(e)); }
  draw();
}

export function applyPersonalFilter(col: number, values: string[]): void {
  if (!wasm) return;
  try {
    const rows = wasm.session_rows_hidden_by_values(state.sheet, col, JSON.stringify(values));
    wasm.session_set_personal_filter(state.sheet, rows);
    const n = (JSON.parse(rows) as unknown[]).length;
    status.textContent = n
      ? `${n} row${n === 1 ? "" : "s"} hidden — for you only`
      : "your view shows every row";
  } catch (why) {
    status.textContent = "could not apply your view";
    console.error("[misty-sheets] personal filter", why);
  }
}

export function clearMyView(): void {
  if (!wasm) return;
  try {
    wasm.session_clear_all_personal_views();
    status.textContent = "your view cleared — showing every row";
    afterFilterChange();
  } catch (why) {
    console.error("[misty-sheets] clear view", why);
  }
}

export function calcMode(): string {
  try { return wasm.session_calculation_mode(); } catch { return "auto"; }
}

export function setCalculationMode(mode: string): void {
  try { wasm.session_set_calculation_mode(mode); } catch (e) { statusError(errText(e)); return; }
  invalidateGrowth();
  draw();
  status.textContent = mode === "manual"
    ? "manual calculation — press F9 to calculate"
    : "automatic calculation";
}

export function recalculateNow(budgetMs: number | undefined = undefined): void {
  syncVolatileClock();
  let outcome = "full";
  clearKeepWaiting();
  tryEdit(() => {
    syncClock(true);
    wasm.session_set_time_budget_ms(budgetMs === undefined ? recalcBudgetMs : budgetMs);
    try {
      outcome = wasm.session_recalculate();
    } finally {
      wasm.session_clear_time_budget();
    }
  });
  if (outcome === "cancelled" || outcome === "over-budget") {
    statusError("calculation stopped — some values are still out of date");
    offerKeepWaiting("calculating", () => recalculateNow(-1));
    return;
  }
  status.textContent = "recalculated";
}

export function readOnly(): boolean {
  try { return wasm.session_read_only(); } catch { return false; }
}

export function setReadOnly(on: boolean): void {
  try { wasm.session_set_read_only(!!on); } catch (e) { statusError(errText(e)); return; }
  applyCommandRules();
  invalidateGrowth();
  draw();
}

export function needsRecalc(): boolean {
  try { return wasm.session_needs_recalculation(); } catch { return false; }
}

export function printSheet(): void {
  let html = "";
  try { html = wasm.session_print_html(state.sheet); } catch (e) { statusError(errText(e)); return; }
  if (!html) { status.textContent = "nothing to print"; return; }
  const w = window.open("", "_blank");
  if (!w) { statusError("the browser blocked the print window"); return; }
  w.document.write(html);
  w.document.close();
  w.addEventListener("load", () => { w.focus(); w.print(); });
}

export function commentAuthor(): string {
  try { return localStorage.getItem("misty-sheets-comment-author") || ""; } catch { return ""; }
}

export function setCommentAuthor(name: string): void {
  try { localStorage.setItem("misty-sheets-comment-author", name); } catch {}
}

export function commentStamp(): string {
  return new Date().toISOString().replace("Z", "").slice(0, 22);
}

export function readThread(row: number, col: number): CommentThread | null {
  try { return JSON.parse(wasm.session_comment_thread(state.sheet, row, col)) as CommentThread | null; }
  catch { return null; }
}

export function clearAll(): void {
  asOneUndoStep(allRanges(), (s) => wasm.session_clear_range(state.sheet, s.r0, s.c0, s.r1, s.c1));
  draw();
}

let savedAtEdits = 0;

function editsApplied(): number {
  try {
    return wasm ? wasm.session_edits_applied() : 0;
  } catch {
    return Number.NaN;
  }
}

export function markSaved(written?: SavedAt): void {
  if (written === undefined) {
    savedAtEdits = editsApplied();
  } else if (written.generation === documentGeneration) {
    savedAtEdits = written.at;
  }
}

let documentGeneration = 0;

async function writeBytes(what: WriteRequest, name: string): Promise<WrittenBytes | null> {
  const written: SavedAt = { at: editsApplied(), generation: documentGeneration };
  const ext = what.native ? wasm.session_format() : what.ext;
  const verbatim = !what.delim && wasm.session_save_is_verbatim(ext);
  if (!verbatim) {
    const r = await saveInWorker({ ext, delim: what.delim, sheet: what.sheet }, name);
    if (r.outcome === "ok") return { ...written, bytes: r.bytes, text: r.text };
    if (r.outcome === "cancelled") return null;
    if (r.outcome === "error") throw r.error;
    if (r.outcome === "busy") throw new Error("a file is already being opened or saved");
  }
  if (what.delim) return { ...written, text: wasm.session_save_delimited(what.sheet, what.delim) };
  return { ...written, bytes: what.native ? wasm.session_save_native() : wasm.session_save_as(ext) };
}

export function isDirty(): boolean {
  return editsApplied() !== savedAtEdits;
}

export function writableFormats(): string[] {
  try {
    return (JSON.parse(wasm.writable_extensions()) as unknown[])
      .map((x) => String(x).replace(/^[."']+|["']+$/g, ""))
      .filter(Boolean);
  } catch (err) {
    console.error("[misty-sheets] writable_extensions", err);
    return ["xlsx"];
  }
}

const FORMAT_LABELS: Record<string, string> = {
  xlsx: "Excel (.xlsx)",
  xlsm: "Excel macro-enabled (.xlsm)",
  ods: "OpenDocument (.ods)",
  csv: "CSV (.csv)",
  tsv: "Tab-separated (.tsv)",
  psv: "Pipe-separated (.psv)",
};

export function downloadItems(): DownloadMenuItem[] {
  return [
    ["Same format as opened", () => saveAs("native", "download")],
    ...writableFormats().map((ext): DownloadMenuItem => [
      FORMAT_LABELS[ext] || `${ext.toUpperCase()} (.${ext})`,
      () => saveAs(ext, "download"),
    ]),
  ];
}

async function confirmLoss(ext: string, verb: string): Promise<boolean> {
  let loss = "";
  try { loss = wasm.session_save_loss_for(ext); } catch {}
  if (!loss) return true;
  return await confirmModal(
    `.${ext} cannot carry all of this`,
    `${loss}. The file will hold everything a ${ext.toUpperCase()} file can, and nothing else.`,
    `${verb} .${ext}`,
  );
}

export async function doSaveFormat(ext: string): Promise<boolean> {
  if (!(await confirmLoss(ext, "Download"))) return false;
  let written: string | null | undefined;
  let out: WrittenBytes | null;
  try {
    out = await writeBytes({ ext }, `misty-sheets.${ext}`);
    if (!out || !out.bytes) { status.textContent = ""; return false; }
    written = await download(
      out.bytes,
      `misty-sheets.${ext}`,
      wasm.format_content_type(ext),
    );
  } catch (e) {
    statusError(`could not save: ${errText(e)}`);
    return false;
  }
  if (written === null || written === undefined) {
    status.textContent = "";
    return false;
  }
  markSaved(out);
  status.textContent = `downloaded .${ext}`;
  return true;
}

export async function doSaveDelimited(delim: number, ext: string): Promise<boolean> {
  let sheets = 1;
  try { sheets = (JSON.parse(wasm.session_sheet_names()) as unknown[]).length; } catch {}
  let loss = "";
  try { loss = wasm.session_save_loss_for(ext); } catch {}
  if (sheets > 1 || loss) {
    const name = sheetNameAt(state.sheet) ?? "";
    const others = sheets > 1
      ? `the other ${sheets - 1} sheet${sheets === 2 ? "" : "s"} and all formatting, formulas' styling and merges are not part of a ${ext.toUpperCase()} file`
      : `formatting, formulas' styling and merges are not part of a ${ext.toUpperCase()} file`;
    const ok = await confirmModal(
      `.${ext} holds one sheet`,
      `Only "${name}" will be written — ${others}.${loss ? ` And ${loss}.` : ""}`,
      `Export "${name}"`,
    );
    if (!ok) return false;
  }
  let out: WrittenBytes | null;
  try {
    out = await writeBytes({ delim, sheet: state.sheet, ext }, `misty-sheets.${ext}`);
  } catch (e) {
    statusError(`could not save: ${errText(e)}`);
    return false;
  }
  if (!out) { status.textContent = ""; return false; }
  const text = out.text ?? "";
  download("\ufeff" + text, "misty-sheets." + ext, wasm.format_content_type(ext));
  markSaved(out);
  return true;
}

export async function doSaveNative(intent: "save" | "download" = "save"): Promise<boolean> {
  const ext = wasm.session_format();
  const loss = wasm.session_save_loss();
  if (loss) {
    const ok = await confirmModal(
      `.${ext} cannot carry all of this`,
      `${loss}. The file will hold everything a ${ext.toUpperCase()} file can, and nothing else.`,
      intent === "save" ? `Save .${ext}` : `Download .${ext}`,
    );
    if (!ok) return false;
  }
  let out: WrittenBytes | null;
  try {
    out = await writeBytes({ native: true }, openedName || `misty-sheets.${ext}`);
  } catch (e) {
    statusError(`could not save: ${errText(e)}`);
    return false;
  }
  if (!out || !out.bytes) { status.textContent = ""; return false; }
  const host = sheetsHost();
  if (intent === "save" && host?.save) {
    try {
      await host.save({
        bytes: out.bytes,
        name: openedName || `workbook.${ext}`,
        mimeType: wasm.session_format_content_type(),
        format: ext,
      });
    } catch (e) {
      statusError(`could not save: ${errText(e)}`);
      return false;
    }
    markSaved(out);
    status.textContent = "Saved";
    return true;
  }
  let written: string | null | undefined;
  try {
    written = await download(
      out.bytes,
      `misty-sheets.${ext}`,
      wasm.session_format_content_type(),
    );
  } catch (e) {
    statusError(`could not save: ${errText(e)}`);
    return false;
  }
  if (written === null || written === undefined) {
    status.textContent = "";
    return false;
  }
  markSaved(out);
  status.textContent = `downloaded .${ext}`;
  return true;
}

export function newDocument(): void {
  openedName = null;
  documentGeneration += 1;
}

export async function saveAs(fmt: string, intent: "save" | "download" = "save"): Promise<void> {
  try {
    if (fmt === "native") { await doSaveNative(intent); return; }
    const delim = fmt === "csv" ? 44 : fmt === "tsv" ? 9 : fmt === "psv" ? 124 : 0;
    if (delim) {
      if (await doSaveDelimited(delim, fmt)) status.textContent = "downloaded ." + fmt;
      return;
    }
    await doSaveFormat(fmt);
  } catch (e) { statusError(errText(e)); }
}

export function resetView(): void {
  state.scrollX = state.scrollY = 0;
  state.sel = { row: 0, col: 0 };
  state.anchor = { row: 0, col: 0 };
  endInline();
  draw();
}

export function saveSheetView(): void {
  const name = sheetNameAt(state.sheet);
  if (name == null) return;
  sheetViews.set(name, {
    scrollX: state.scrollX,
    scrollY: state.scrollY,
    sel: { ...state.sel },
    anchor: { ...state.anchor },
    selKind: state.selKind,
  });
}

export function switchSheet(i: number, keepEdit = false): void {
  if (i === state.sheet) return;
  saveSheetView();
  state.sheet = i;
  invalidateGrowth();
  if (!keepEdit) endInline();
  const nextName = sheetNameAt(i);
  const v = nextName != null ? sheetViews.get(nextName) : undefined;
  if (v) {
    state.scrollX = v.scrollX;
    state.scrollY = v.scrollY;
    state.sel = { ...v.sel };
    state.anchor = { ...v.anchor };
    state.selKind = v.selKind;
    state.ranges = [];
    draw();
  } else {
    resetView();
  }
  renderTabs();
}

export function moveTab(from: number, to: number): void {
  if (from < 0 || from === to) return;
  try { wasm.session_move_sheet(from, to); } catch (e) { statusError(errText(e)); return; }

  if (state.sheet === from) state.sheet = to;
  else {
    let a = state.sheet > from ? state.sheet - 1 : state.sheet;
    if (a >= to) a += 1;
    state.sheet = a;
  }
  renderTabs();
  draw();
}

export function renameSheet(i: number, _tabEl?: HTMLElement | null): void {
  setSheetsUi({ renamingSheet: i });
}

export function commitRenameSheet(i: number, newName: string | null): void {
  setSheetsUi({ renamingSheet: null });
  if (newName !== null) {
    const trimmed = newName.trim();
    const old = sheetNameAt(i);
    try { if (trimmed && trimmed !== old) wasm.session_rename_sheet(i, trimmed); }
    catch (e) { statusError(errText(e)); }
  }
  renderTabs();
}

let openedName: string | null = null;

export function documentName(): string | null {
  return openedName;
}

export function setDocumentName(name: string | null | undefined): boolean {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return false;
  openedName = trimmed;
  return true;
}

function prepareOpen(raw: Uint8Array, name: string): PreparedOpen {
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : "xlsx";
  const prep: PreparedOpen = { ext, isText: false, bytes: raw };
  let canonical = "";
  try {
    canonical = wasm.format_for_extension(ext);
    prep.isText = !!canonical && wasm.format_is_text(ext);
  } catch {}
  if (!canonical) throw Object.assign(new Error(`.${ext} is not a format this build can open`), { prep });
  if (prep.isText) {
    try { prep.bytes = decodeTextBytes(raw); } catch (e) {
      throw Object.assign(e instanceof Error ? e : new Error(String(e)), { prep });
    }
  }
  return prep;
}

function finishOpen(
  raw: Uint8Array,
  name: string,
  isText: boolean,
  err: unknown,
  retry: () => void,
  clockSet = false,
): boolean {
  let ok = true;
  let stopped = false;
  if (!err) {
    status.textContent = `opened ${name}`;
    reportImportIssues();
  } else {
    status.textContent = friendlyOpenError(err, name, isText);
    stopped = wasStopped(err);
    ok = false;
  }
  invalidateGrowth();
  imageCache.clear();
  if (!clockSet) syncClock();
  try { state.sheet = wasm.session_active_sheet(); } catch { state.sheet = 0; }
  state.scrollX = state.scrollY = 0;
  renderTabs();
  select(0, 0);
  if (stopped) offerKeepWaiting(`opening ${name}`, retry);
  if (ok) { openedName = name; documentGeneration += 1; }
  if (ok) noteOpenedBytes(raw);
  if (ok) offerAutostartMacros(name);
  return ok;
}

export function openBytes(
  raw: Uint8Array,
  name = "workbook.xlsx",
  budgetMs: number | undefined = undefined,
): boolean {
  clearKeepWaiting();
  let prep: { ext?: string; isText: boolean; bytes?: Uint8Array } = { isText: false };
  let err: unknown = null;
  try {
    stopMarch();
    const prepared = prepareOpen(raw, name);
    prep = prepared;
    wasm.session_set_time_budget_ms(budgetMs === undefined ? openBudgetMs : budgetMs);
    try {
      wasm.session_open_as(prepared.ext, prepared.bytes);
    } finally {
      wasm.session_clear_time_budget();
    }
  } catch (e) {
    err = e;
    const ep = errorPrep(e);
    if (ep) prep = ep;
  }
  return finishOpen(raw, name, prep.isText, err, () => openBytes(raw, name, -1));
}

export async function openBytesAsync(
  raw: Uint8Array,
  name = "workbook.xlsx",
  budgetMs: number | undefined = undefined,
): Promise<boolean> {
  clearKeepWaiting();
  let prep: PreparedOpen;
  try {
    stopMarch();
    prep = prepareOpen(raw, name);
  } catch (e) {
    return finishOpen(raw, name, errorPrep(e)?.isText ?? false, e, () => openBytesAsync(raw, name, -1));
  }
  const before = editsApplied();
  const budget = budgetMs === undefined ? openBudgetMs : budgetMs;
  const clock = clockReading();
  const r = await openInWorker(prep.bytes, prep.ext, name, budget, clock);
  if (r.outcome === "unavailable") return openBytes(raw, name, budgetMs);
  if (r.outcome === "busy") {
    statusError("a file is already being opened or saved");
    return false;
  }
  if (r.outcome === "cancelled") {
    status.textContent = "";
    return false;
  }
  if (r.outcome === "error") {
    return finishOpen(raw, name, prep.isText, r.error, () => openBytesAsync(raw, name, -1));
  }
  if (editsApplied() !== before && !(await confirmModal(
    "Open another workbook?",
    `This workbook changed while ${name} was opening. Opening it discards those changes, and undo will not bring them back.`,
    "Discard and open",
  ))) {
    r.discard();
    status.textContent = "";
    return false;
  }
  let err: unknown = null;
  try {
    r.install();
    wasm.session_adopt_clock(clock.serial, clock.seed);
  } catch (e) {
    err = e;
  }
  await yieldFrame();
  return finishOpen(raw, name, prep.isText, err, () => openBytesAsync(raw, name, -1), !err);
}
