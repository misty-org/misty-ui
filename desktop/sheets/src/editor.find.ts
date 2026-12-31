// SPDX-License-Identifier: Apache-2.0

// Find and Replace, plus reference parsing and Go To — dialog rendered in React via `SheetsModalHost.tsx`.

import {
  A1,
  draw,
  effectiveRange,
  ensureVisible,
  errText,
  findState,
  messageBox,
  selectBoxes,
  sheetRef,
  invalidateGrowth,
  navBlock,
  select,
  state,
  status,
  statusError,
  switchSheet,
  updateNameBox,
  usedBounds,
  wasm,
} from "./editor.core";
import { syncVolatileClock } from "./editor.selection";
import { getSheetsUi, setSheetsUi, type SheetsFindState } from "./sheetsUiStore";

export interface FindMatch {
  s: number;
  r: number;
  c: number;
  v: string;
  f: string;
}

export interface CellCoord {
  row: number;
  col: number;
}

export interface CellRange {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  kind?: "cols" | "rows";
}

interface ResolvedLocation {
  sheet: number;
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}

export function colName(n: number): string {
  let s = "";
  n += 1;
  while (n > 0) {
    n -= 1;
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }
  return s;
}

export function navTarget(): CellRange | null {
  if (navBlock) return navBlock;
  const r = effectiveRange();
  const multi = r.r1 > r.r0 || r.c1 > r.c0;
  return multi ? r : null;
}

const NOT_FOUND = "We couldn't find what you were looking for. Click Options for more ways to search.";
const NOTHING_TO_REPLACE = "We couldn't find anything to replace. Click Options for more ways to search.";

function currentFind(): SheetsFindState {
  return getSheetsUi()?.findModal ?? {
    open: false,
    tab: "find",
    what: "",
    with: "",
    within: "sheet",
    search: "rows",
    lookIn: "formulas",
    matchCase: false,
    whole: false,
    options: false,
    matches: [],
    activeIdx: -1,
  };
}

function engineOpts(fr: SheetsFindState, forReplace: boolean): string {
  return JSON.stringify({
    matchCase: fr.matchCase,
    wholeCell: fr.whole,
    lookIn: forReplace ? "formulas" : fr.lookIn,
    allSheets: fr.within === "workbook",
    byColumns: fr.search === "columns",
  });
}

function search(fr: SheetsFindState, forReplace = false): FindMatch[] {
  if (!fr.what) return [];
  try { return JSON.parse(wasm.session_find_ex(state.sheet, fr.what, engineOpts(fr, forReplace))) as FindMatch[]; }
  catch { return []; }
}

function orderKey(fr: SheetsFindState, s: number, r: number, c: number): [number, number, number] {
  return fr.search === "columns" ? [s, c, r] : [s, r, c];
}

function cmpKey(a: [number, number, number], b: [number, number, number]): number {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

export function goToFindMatch(m: FindMatch, idx?: number): void {
  if (m.s !== state.sheet) switchSheet(m.s);
  select(m.r, m.c);
  updateNameBox();
  if (idx !== undefined) {
    findState.idx = idx;
    setSheetsUi((s) => ({ findModal: { ...s.findModal, activeIdx: idx } }));
  }
}

export function updateFindState(patch: Partial<SheetsFindState>): void {
  setSheetsUi((s) => ({ findModal: { ...s.findModal, ...patch } }));
}

export function openFind(): void {
  setSheetsUi((s) => ({ findModal: { ...s.findModal, open: true, tab: "find" } }));
}

export function openReplace(): void {
  setSheetsUi((s) => ({ findModal: { ...s.findModal, open: true, tab: "replace" } }));
}

export function closeFind(): void {
  findState.matches = [];
  findState.idx = -1;
  setSheetsUi((s) => ({ findModal: { ...s.findModal, open: false, matches: [], activeIdx: -1 } }));
  draw();
}

export function findStep(dir = 1): boolean {
  const fr = currentFind();
  const matches = search(fr);
  findState.matches = matches;
  if (!matches.length) {
    findState.idx = -1;
    setSheetsUi((s) => ({ findModal: { ...s.findModal, matches: [], activeIdx: -1 } }));
    if (fr.what) void messageBox(NOT_FOUND, { icon: "warning" });
    draw();
    return false;
  }
  const here = orderKey(fr, state.sheet, state.sel.row, state.sel.col);
  let idx: number;
  if (dir > 0) {
    idx = matches.findIndex((m) => cmpKey(orderKey(fr, m.s, m.r, m.c), here) > 0);
    if (idx < 0) idx = 0;
  } else {
    idx = -1;
    for (let i = matches.length - 1; i >= 0; i -= 1) {
      if (cmpKey(orderKey(fr, matches[i].s, matches[i].r, matches[i].c), here) < 0) { idx = i; break; }
    }
    if (idx < 0) idx = matches.length - 1;
  }
  findState.idx = idx;
  setSheetsUi((s) => ({ findModal: { ...s.findModal, matches, activeIdx: idx } }));
  goToFindMatch(matches[idx], idx);
  return true;
}

export function findAllAction(): void {
  const fr = currentFind();
  const matches = search(fr);
  findState.matches = matches;
  findState.idx = matches.length ? 0 : -1;
  setSheetsUi((s) => ({ findModal: { ...s.findModal, matches, activeIdx: matches.length ? 0 : -1 } }));
  if (!matches.length && fr.what) void messageBox(NOT_FOUND, { icon: "warning" });
  draw();
}

export function replaceOneAction(): void {
  const fr = currentFind();
  if (!fr.what) return;
  const matches = search(fr, true);
  if (!matches.length) {
    void messageBox(NOTHING_TO_REPLACE, { icon: "warning" });
    return;
  }
  const cur = matches.find((m) => m.s === state.sheet && m.r === state.sel.row && m.c === state.sel.col);
  if (!cur) {
    goToFindMatch(matches[0], 0);
    return;
  }
  try {
    syncVolatileClock();
    const n = wasm.session_replace_at_ex(cur.s, cur.r, cur.c, fr.what, fr.with, engineOpts(fr, true));
    if (n) {
      invalidateGrowth();
      draw();
      status.textContent = "replaced 1 cell";
    }
  } catch (e) {
    statusError(errText(e));
    return;
  }
  findStep(1);
}

export function replaceAllAction(): void {
  const fr = currentFind();
  if (!fr.what) return;
  try {
    syncVolatileClock();
    const n = wasm.session_replace_all_ex(state.sheet, fr.what, fr.with, engineOpts(fr, true));
    invalidateGrowth();
    findState.matches = [];
    findState.idx = -1;
    setSheetsUi((s) => ({ findModal: { ...s.findModal, matches: [], activeIdx: -1 } }));
    draw();
    if (!n) {
      void messageBox(NOTHING_TO_REPLACE, { icon: "warning" });
    } else {
      const msg = `All done. We made ${n} replacement${n === 1 ? "" : "s"}.`;
      status.textContent = msg;
      void messageBox(msg, { icon: "info" });
    }
  } catch (e) {
    statusError(errText(e));
  }
}

export function colFromLetters(s: string): number | null {
  let n = 0;
  for (const ch of s.toUpperCase()) {
    if (ch < "A" || ch > "Z") return null;
    n = n * 26 + (ch.charCodeAt(0) - 64);
  }
  return n > 0 ? n - 1 : null;
}

export function parseA1Cell(s: string): CellCoord | null {
  const m = /^([A-Za-z]+)([0-9]+)$/.exec(s.trim());
  if (!m) return null;
  const col = colFromLetters(m[1]);
  const row = parseInt(m[2], 10) - 1;
  return col === null || row < 0 || !Number.isFinite(row) ? null : { row, col };
}

export function parseNameRange(text: string | null | undefined): CellRange | null {
  const t = (text || "").trim();
  if (!t) return null;
  const b = usedBounds();
  const wholeCols = /^\$?([A-Za-z]{1,3})\s*:\s*\$?([A-Za-z]{1,3})$/.exec(t);
  if (wholeCols) {
    const a = colFromName(wholeCols[1]), z = colFromName(wholeCols[2]);
    if (a === null || z === null) return null;
    return { r0: 0, c0: Math.min(a, z), r1: Math.max(0, b.rows - 1), c1: Math.max(a, z), kind: "cols" };
  }
  const wholeRows = /^\$?(\d+)\s*:\s*\$?(\d+)$/.exec(t);
  if (wholeRows) {
    const a = parseInt(wholeRows[1], 10) - 1, z = parseInt(wholeRows[2], 10) - 1;
    if (a < 0 || z < 0) return null;
    return { r0: Math.min(a, z), c0: 0, r1: Math.max(a, z), c1: Math.max(0, b.cols - 1), kind: "rows" };
  }
  const parts = t.split(":");
  if (parts.length === 2) {
    const p = parseA1Cell(parts[0]), q = parseA1Cell(parts[1]);
    if (!p || !q) return null;
    return {
      r0: Math.min(p.row, q.row), c0: Math.min(p.col, q.col),
      r1: Math.max(p.row, q.row), c1: Math.max(p.col, q.col),
    };
  }
  const c = parseA1Cell(t);
  return c ? { r0: c.row, c0: c.col, r1: c.row, c1: c.col } : null;
}

export function colFromName(letters: string): number | null {
  let n = 0;
  for (const ch of letters.toUpperCase()) {
    const v = ch.charCodeAt(0) - 64;
    if (v < 1 || v > 26) return null;
    n = n * 26 + v;
  }
  return n - 1;
}

export function gotoName(v: string | null | undefined): void {
  const s = (v || "").trim();
  if (!s) { updateNameBox(); return; }

  if (s.includes(",")) {
    const parts = s.split(",").map((x) => x.trim()).filter(Boolean);
    const boxes = parts.map(parseNameRange).filter((b): b is CellRange => b !== null);
    if (boxes.length === parts.length && boxes.length > 1) {
      const first = boxes.shift();
      if (first) boxes.push(first);
      selectBoxes(state.sheet, boxes);
      ensureVisible();
      return;
    }
  }

  let text = s;
  const bang = text.lastIndexOf("!");
  if (bang > 0) {
    const name = text.slice(0, bang).replace(/^'|'$/g, "").replace(/''/g, "'");
    try {
      const sheetNames = JSON.parse(wasm.session_sheet_names()) as string[];
      const idx = sheetNames.findIndex((n) => n.toLowerCase() === name.toLowerCase());
      if (idx >= 0) { switchSheet(idx); text = text.slice(bang + 1); }
    } catch {}
  }

  const box = parseNameRange(text);
  if (box) {
    if (box.r0 === box.r1 && box.c0 === box.c1) { select(box.r0, box.c0); return; }
    selectBoxes(state.sheet, [box]);
    ensureVisible();
    return;
  }
  try {
    const t = wasm.session_resolve_location(state.sheet, s);
    if (t !== "null") {
      const r = JSON.parse(t) as ResolvedLocation;
      selectBoxes(r.sheet, [{ r0: r.r0, c0: r.c0, r1: r.r1, c1: r.c1 }]);
      ensureVisible();
      return;
    }
  } catch {}
  if (/^[A-Za-z_][A-Za-z0-9_.]*$/.test(s)) {
    const r = effectiveRange();
    const names = JSON.parse(wasm.session_sheet_names()) as string[];
    const sn = names[state.sheet] || "Sheet1";
    const q = sheetRef(sn);
    const refers = `${q}!${A1(r.r0, r.c0)}:${A1(r.r1, r.c1)}`;
    try { wasm.session_define_name(s, refers); status.textContent = `defined name “${s}”`; }
    catch (e) { statusError(errText(e)); }
    updateNameBox();
    return;
  }
  status.textContent = `Can't go to “${s}” — type a cell (B12), range (A1:C5), or a name`;
  updateNameBox();
}
