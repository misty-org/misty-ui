// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Find and Replace, and resolving a typed reference to a place to go.
//
// Split out of the single `editor.js` under `MNT-005`. The shared state
// stays in `editor.js` and is imported here as a live binding.
//
// Find and Replace is Excel's dialog (fit-gap XL-UX-024/025): Find and Replace
// tabs, Options >> for Within / Search / Look in / Match case / Match entire
// cell contents, Find All with its results list, and Find Next walking from the
// active cell. It is **modeless**, as Excel's is — the grid underneath keeps
// taking clicks and keys — and what it has to say about the search is said in
// Excel's message box over it (docs/95 rule 8, XL-UX-168). The search itself is the
// engine's `session_find_ex`; Replace All is `session_replace_all_ex`, one
// undo step. There is no second matcher here.

import { editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";
import {
  A1,
  canvas,
  draw,
  effectiveRange,
  el,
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

type FindTab = "find" | "replace";
type FindWithin = "sheet" | "workbook";
type FindSearch = "rows" | "columns";
type FindLookIn = "formulas" | "values" | "notes";
type SelectKey = "within" | "search" | "lookIn";
type CheckKey = "matchCase" | "whole";

interface DefinedNameEntry {
  name: string;
  refersTo?: string;
}

interface ResolvedLocation {
  sheet: number;
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}

interface FindReplaceState {
  what: string;
  with: string;
  within: FindWithin;
  search: FindSearch;
  lookIn: FindLookIn;
  matchCase: boolean;
  whole: boolean;
  options: boolean;
  tab: FindTab;
  left?: string;
  top?: string;
  root: HTMLDivElement | null;
  sync: (() => void) | null;
  teardown: ((refocus: boolean) => void) | null;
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

// ---- Find and Replace (XL-UX-024/025) ----------------------------------------

/// Excel's words, verbatim. NOT_FOUND as Microsoft Q&A quotes it
/// (learn.microsoft.com/en-us/answers/questions/5173659); it had lost its
/// second sentence here.
const NOT_FOUND = "We couldn't find what you were looking for. Click Options for more ways to search.";
const NOTHING_TO_REPLACE = "We couldn't find anything to replace. Click Options for more ways to search.";

/// Find All draws at most this many rows; the count above it is always the
/// true total. A list of a million DOM rows would hang the tab it is in.
const RESULT_ROWS = 1000;

/// What the dialog remembers between openings, as Excel's does for the session.
const fr: FindReplaceState = {
  what: "",
  with: "",
  within: "sheet",
  search: "rows",
  lookIn: "formulas",
  matchCase: false,
  whole: false,
  options: false,
  tab: "find",
  /// The open dialog's root inside `#misty-sheets-modal-body`, or null.
  root: null,
  /// How to put the dialog's controls back in step with `fr`, while open.
  sync: null,
  /// Tear the open dialog down.
  teardown: null,
};

/// The engine options for the current settings. Replace reads formulas only,
/// as Excel's Replace tab does.
function engineOpts(forReplace: boolean): string {
  return JSON.stringify({
    matchCase: fr.matchCase,
    wholeCell: fr.whole,
    lookIn: forReplace ? "formulas" : fr.lookIn,
    allSheets: fr.within === "workbook",
    byColumns: fr.search === "columns",
  });
}

function search(forReplace = false): FindMatch[] {
  if (!fr.what) return [];
  try { return JSON.parse(wasm.session_find_ex(state.sheet, fr.what, engineOpts(forReplace))) as FindMatch[]; }
  catch { return []; }
}

/// Where a cell sits in the order Find Next walks: sheet, then row-major or
/// column-major. The engine returns hits in this order already.
function orderKey(s: number, r: number, c: number): [number, number, number] {
  return fr.search === "columns" ? [s, c, r] : [s, r, c];
}
function cmpKey(a: [number, number, number], b: [number, number, number]): number {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

function goTo(m: FindMatch): void {
  // A workbook-wide hit can be on another sheet: follow it there.
  if (m.s !== state.sheet) switchSheet(m.s);
  select(m.r, m.c);
  updateNameBox();
}

/// Excel's message box over the dialog (or over the grid, for Shift+F4 with
/// the dialog closed). OK returns to Find what with its text selected.
function say(text: string, icon: "warning" | "info" = "warning"): void {
  if (!text) return;
  const what = fr.root?.isConnected ? fr.root.querySelector<HTMLInputElement>("#misty-sheets-fr-what") : null;
  messageBox(text, { icon, field: what });
}

/// Find Next (dir 1) or Find Previous (dir -1) from the active cell, wrapping.
/// Returns whether anything was found.
export function findStep(dir = 1): boolean {
  const matches = search();
  findState.matches = matches;
  if (!matches.length) {
    findState.idx = -1;
    say(fr.what ? NOT_FOUND : "");
    draw();
    return false;
  }
  const here = orderKey(state.sheet, state.sel.row, state.sel.col);
  let idx: number;
  if (dir > 0) {
    idx = matches.findIndex((m) => cmpKey(orderKey(m.s, m.r, m.c), here) > 0);
    if (idx < 0) idx = 0;
  } else {
    idx = -1;
    for (let i = matches.length - 1; i >= 0; i -= 1) {
      if (cmpKey(orderKey(matches[i].s, matches[i].r, matches[i].c), here) < 0) { idx = i; break; }
    }
    if (idx < 0) idx = matches.length - 1;
  }
  findState.idx = idx;
  goTo(matches[idx]);
  return true;
}

/// The single-cell names in the workbook, keyed `sheet-index:row:col`, for
/// Find All's Name column.
function cellNames(): Map<string, string> {
  const out = new Map<string, string>();
  let names: DefinedNameEntry[] = [];
  let sheets: string[] = [];
  try {
    names = JSON.parse(wasm.session_names()) as DefinedNameEntry[];
    sheets = JSON.parse(wasm.session_sheet_names()) as string[];
  } catch { return out; }
  for (const n of names) {
    const m = /^=?(?:'((?:[^']|'')+)'|([^!]+))!\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(n.refersTo || "");
    if (!m) continue;
    const sheetName = (m[1] ?? m[2]).replace(/''/g, "'");
    const s = sheets.findIndex((x) => x.toLowerCase() === sheetName.toLowerCase());
    const c = colFromName(m[3]);
    if (s < 0 || c === null) continue;
    const key = `${s}:${parseInt(m[4], 10) - 1}:${c}`;
    out.set(key, out.has(key) ? `${out.get(key)}, ${n.name}` : n.name);
  }
  return out;
}

function findAll(): void {
  const root = fr.root;
  if (!root) return;
  const matches = search();
  findState.matches = matches;
  findState.idx = -1;
  const wrap = root.querySelector<HTMLElement>(".misty-sheets-fr-results-wrap");
  const tbody = root.querySelector<HTMLTableSectionElement>("#misty-sheets-fr-results tbody");
  const count = root.querySelector<HTMLElement>("#misty-sheets-fr-count");
  if (!wrap || !tbody || !count) return;
  tbody.textContent = "";
  if (!matches.length) {
    wrap.hidden = true;
    count.textContent = "";
    say(fr.what ? NOT_FOUND : "");
    draw();
    return;
  }
  let sheets: string[] = [];
  try { sheets = JSON.parse(wasm.session_sheet_names()) as string[]; } catch {}
  const book = elementOf(currentScope(), "doc-name")?.textContent?.trim() || "";
  const names = cellNames();
  for (const [i, m] of matches.slice(0, RESULT_ROWS).entries()) {
    const tr = document.createElement("tr");
    tr.className = "misty-sheets-fr-row";
    tr.tabIndex = -1;
    const cells = [book, sheets[m.s] ?? "", names.get(`${m.s}:${m.r}:${m.c}`) ?? "",
      `$${colName(m.c)}$${m.r + 1}`, m.v, m.f.startsWith("=") ? m.f : ""];
    for (const text of cells) {
      const td = document.createElement("td");
      td.textContent = text;
      td.title = text;
      tr.appendChild(td);
    }
    tr.addEventListener("click", () => {
      for (const o of tbody.querySelectorAll("tr.on")) o.classList.remove("on");
      tr.classList.add("on");
      findState.idx = i;
      goTo(m);
    });
    tbody.appendChild(tr);
  }
  wrap.hidden = false;
  count.textContent = `${matches.length} cell(s) found`;
  draw();
}

/// Run an edit the way `tryEdit` does, but answer a refusal in the dialog.
function edit<T>(fn: () => T): T | undefined {
  syncVolatileClock();
  let out: T | undefined;
  try { out = fn(); }
  catch (e) { say(errText(e)); out = undefined; }
  invalidateGrowth();
  draw();
  return out;
}

function replaceOne(): void {
  if (!fr.what) return;
  const matches = search(true);
  const here = matches.find((m) => m.s === state.sheet && m.r === state.sel.row && m.c === state.sel.col);
  if (here) {
    const did = edit(() => wasm.session_replace_at_ex(state.sheet, here.r, here.c, fr.what, fr.with, engineOpts(true)));
    if (did === undefined) return;
  }
  // Excel's Replace: rewrite the active cell if it matches, then go on.
  findStep(1);
}

function replaceAll(): void {
  if (!fr.what) return;
  const n = edit(() => wasm.session_replace_all_ex(state.sheet, fr.what, fr.with, engineOpts(true)));
  if (n === undefined) return;
  findState.matches = [];
  if (n > 0) say(`All done. We made ${n} replacement${n === 1 ? "" : "s"}.`, "info");
  else say(NOTHING_TO_REPLACE);
  const wrap = fr.root?.querySelector<HTMLElement>(".misty-sheets-fr-results-wrap");
  if (wrap) wrap.hidden = true;
}

/// Open the dialog on `tab`, or switch an open one to it.
function openDialog(tab: FindTab): void {
  const modal = elementOf(currentScope(), "misty-sheets-modal");
  if (fr.root && fr.root.isConnected && modal && !modal.hidden) {
    fr.tab = tab;
    fr.sync?.();
    focusFirst();
    return;
  }
  fr.tab = tab;
  buildDialog();
  focusFirst();
}

function focusFirst(): void {
  // Ctrl+H lands the caret in Replace with — the contract UX-KEY-02 set and
  // editor.excel-shortcuts.spec.mjs pins; Ctrl+F lands it in Find what.
  const target = fr.tab === "replace" ? "#misty-sheets-fr-with" : "#misty-sheets-fr-what";
  const f = fr.root?.querySelector<HTMLInputElement>(target);
  if (!f) return;
  f.focus();
  f.select();
}

export function openFind(): void { openDialog("find"); }

// Excel's Ctrl+H: the same dialog on its Replace tab.
export function openReplace(): void { openDialog("replace"); }

export function closeFind(): void {
  if (fr.teardown) fr.teardown(true);
}

function buildDialog(): void {
  const modalEl = elementOf(currentScope(), "misty-sheets-modal");
  const bodyEl = elementOf(currentScope(), "misty-sheets-modal-body");
  const boxEl = modalEl?.querySelector<HTMLElement>(".misty-sheets-modal-box");
  const titleEl = elementOf(currentScope(), "misty-sheets-modal-title");
  const xEl = elementOf(currentScope(), "misty-sheets-modal-x");
  if (!modalEl || !bodyEl || !boxEl || !titleEl || !xEl) return;
  const modal: HTMLElement = modalEl;
  const body: HTMLElement = bodyEl;
  const box: HTMLElement = boxEl;
  const title: HTMLElement = titleEl;
  const x: HTMLElement = xEl;
  title.textContent = "Find and Replace";
  body.textContent = "";

  const root = el("div", "misty-sheets-fr") as HTMLDivElement;
  fr.root = root;

  // Tabs.
  const tabs = el("div", "fc-tabs misty-sheets-fr-tabs");
  tabs.setAttribute("role", "tablist");
  const tabBtn = (id: FindTab, label: string): HTMLButtonElement => {
    const b = el("button", "fc-tab", label) as HTMLButtonElement;
    b.type = "button";
    b.id = `misty-sheets-fr-tab-${id}`;
    b.setAttribute("role", "tab");
    b.addEventListener("click", () => { fr.tab = id; sync(); focusFirst(); });
    tabs.appendChild(b);
    return b;
  };
  const findTab = tabBtn("find", "Find");
  const replaceTab = tabBtn("replace", "Replace");

  // Fields.
  const field = (id: string, label: string): [HTMLLabelElement, HTMLInputElement] => {
    const l = el("label", "misty-sheets-form-label", label) as HTMLLabelElement;
    l.htmlFor = id;
    const i = document.createElement("input");
    i.type = "text";
    i.id = id;
    i.className = "misty-sheets-form-field";
    i.spellcheck = false;
    i.autocomplete = "off";
    return [l, i];
  };
  const [whatLabel, what] = field("misty-sheets-fr-what", "Find what:");
  const [withLabel, withInput] = field("misty-sheets-fr-with", "Replace with:");
  what.value = fr.what;
  withInput.value = fr.with;
  what.addEventListener("input", () => { fr.what = what.value; });
  withInput.addEventListener("input", () => { fr.with = withInput.value; });
  const fields = el("div", "misty-sheets-fr-fields");
  fields.append(whatLabel, what, withLabel, withInput);

  // Options.
  const opts = el("div", "misty-sheets-fr-options");
  opts.id = "misty-sheets-fr-options";
  const choice = (
    id: string,
    label: string,
    items: [string, string][],
    key: SelectKey,
  ): [HTMLLabelElement, HTMLSelectElement] => {
    const l = el("label", "misty-sheets-form-label", label) as HTMLLabelElement;
    l.htmlFor = id;
    const s = document.createElement("select");
    s.id = id;
    s.className = "misty-sheets-form-field";
    s.dataset.items = JSON.stringify(items);
    s.addEventListener("change", () => {
      if (key === "within") fr.within = s.value as FindWithin;
      else if (key === "search") fr.search = s.value as FindSearch;
      else fr.lookIn = s.value as FindLookIn;
    });
    return [l, s];
  };
  const [withinL, within] = choice("misty-sheets-fr-within", "Within:", [["sheet", "Sheet"], ["workbook", "Workbook"]], "within");
  const [searchL, searchSel] = choice("misty-sheets-fr-search", "Search:", [["rows", "By Rows"], ["columns", "By Columns"]], "search");
  const [lookL, lookIn] = choice("misty-sheets-fr-lookin", "Look in:", [], "lookIn");
  const check = (id: string, label: string, key: CheckKey): HTMLLabelElement => {
    const l = el("label", "misty-sheets-check") as HTMLLabelElement;
    const c = document.createElement("input");
    c.type = "checkbox";
    c.id = id;
    c.checked = fr[key];
    c.addEventListener("change", () => { fr[key] = c.checked; });
    l.append(c, document.createTextNode(label));
    return l;
  };
  const selects = el("div", "misty-sheets-fr-selects");
  selects.append(withinL, within, searchL, searchSel, lookL, lookIn);
  const checks = el("div", "misty-sheets-fr-checks");
  checks.append(check("misty-sheets-fr-case", "Match case", "matchCase"), check("misty-sheets-fr-whole", "Match entire cell contents", "whole"));
  opts.append(selects, checks);

  const optBtn = el("button", "misty-sheets-btn misty-sheets-fr-options-btn", "") as HTMLButtonElement;
  optBtn.type = "button";
  optBtn.setAttribute("aria-controls", "misty-sheets-fr-options");
  optBtn.addEventListener("click", () => { fr.options = !fr.options; sync(); });
  const optRow = el("div", "misty-sheets-fr-options-row");
  optRow.append(optBtn);

  // Footer, in Excel's order. No button is primary: Find Next is the default
  // (Enter), and Excel draws none of them filled.
  const actions = el("div", "misty-sheets-confirm-actions misty-sheets-fr-actions");
  const button = (label: string, run: (e: MouseEvent) => void): HTMLButtonElement => {
    const b = el("button", "misty-sheets-btn", label) as HTMLButtonElement;
    b.type = "button";
    b.addEventListener("click", run);
    actions.appendChild(b);
    return b;
  };
  const replaceAllBtn = button("Replace All", replaceAll);
  const replaceBtn = button("Replace", replaceOne);
  button("Find All", findAll);
  button("Find Next", (e) => findStep(e.shiftKey ? -1 : 1));
  button("Close", () => close(true));

  // Find All's results.
  const resultsWrap = el("div", "misty-sheets-fr-results-wrap");
  resultsWrap.hidden = true;
  const scroller = el("div", "misty-sheets-fr-scroll");
  const table = document.createElement("table");
  table.id = "misty-sheets-fr-results";
  table.className = "misty-sheets-fr-table";
  const thead = document.createElement("thead");
  const hr = document.createElement("tr");
  for (const h of ["Book", "Sheet", "Name", "Cell", "Value", "Formula"]) {
    const th = document.createElement("th");
    th.textContent = h;
    hr.appendChild(th);
  }
  thead.appendChild(hr);
  table.append(thead, document.createElement("tbody"));
  scroller.appendChild(table);
  const count = el("div", "misty-sheets-fr-count");
  count.id = "misty-sheets-fr-count";
  count.setAttribute("role", "status");
  resultsWrap.append(scroller, count);

  root.append(tabs, fields, opts, optRow, actions, resultsWrap);
  body.appendChild(root);

  function sync(): void {
    const rep = fr.tab === "replace";
    findTab.classList.toggle("on", !rep);
    replaceTab.classList.toggle("on", rep);
    findTab.setAttribute("aria-selected", String(!rep));
    replaceTab.setAttribute("aria-selected", String(rep));
    withLabel.hidden = !rep;
    withInput.hidden = !rep;
    replaceAllBtn.hidden = !rep;
    replaceBtn.hidden = !rep;
    // Look in: Replace reads formulas only.
    const lookItems: [string, string][] = rep
      ? [["formulas", "Formulas"]]
      : [["formulas", "Formulas"], ["values", "Values"], ["notes", "Notes"]];
    lookIn.dataset.items = JSON.stringify(lookItems);
    if (rep) fr.lookIn = "formulas";
    const selectPairs: [HTMLSelectElement, SelectKey][] = [
      [within, "within"],
      [searchSel, "search"],
      [lookIn, "lookIn"],
    ];
    for (const [s, key] of selectPairs) {
      s.textContent = "";
      const items = JSON.parse(s.dataset.items || "[]") as [string, string][];
      for (const [v, label] of items) {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = label;
        s.appendChild(o);
      }
      s.value = fr[key];
    }
    opts.hidden = !fr.options;
    optBtn.textContent = fr.options ? "Options <<" : "Options >>";
    optBtn.setAttribute("aria-expanded", String(fr.options));
  }
  fr.sync = sync;
  sync();

  // Modeless: no backdrop, the grid stays live, and the box can be dragged by
  // its title. The shared frame is reused so the dialog looks like every other
  // one; the class comes off again when anything else takes the frame.
  modal.classList.add("misty-sheets-modeless");
  box.setAttribute("aria-modal", "false");
  box.style.left = fr.left ?? "";
  box.style.top = fr.top ?? "";
  modal.hidden = false;
  findState.open = true;

  const drag = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    e.preventDefault();
    const x0 = e.clientX - (parseFloat(box.style.left) || 0);
    const y0 = e.clientY - (parseFloat(box.style.top) || 0);
    const move = (ev: PointerEvent): void => {
      box.style.left = `${ev.clientX - x0}px`;
      box.style.top = `${ev.clientY - y0}px`;
    };
    const up = (): void => {
      fr.left = box.style.left;
      fr.top = box.style.top;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move, { signal: editorSignal() });
    window.addEventListener("pointerup", up, { signal: editorSignal() });
  };
  title.addEventListener("pointerdown", drag);
  title.classList.add("misty-sheets-drag-handle");

  // Keys reach the dialog only while focus is inside it; on the grid they
  // belong to the grid, as with Excel's modeless dialog.
  const inside = (e: KeyboardEvent): boolean => {
    const target = e.composedPath ? e.composedPath()[0] : e.target;
    return target instanceof Node && root.contains(target);
  };
  const onKey = (e: KeyboardEvent): void => {
    if (!root.isConnected) { teardown(false); return; }
    if (!inside(e)) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (k === "f" || k === "h")) {
      // Ctrl+F / Ctrl+H from inside switch tabs rather than open the browser's own find.
      e.stopPropagation(); e.preventDefault();
      fr.tab = k === "h" ? "replace" : "find";
      sync();
      focusFirst();
    } else if (e.key === "F4" && e.shiftKey && !e.altKey) {
      e.stopPropagation(); e.preventDefault();
      findStep(e.ctrlKey || e.metaKey ? -1 : 1);
    } else if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); close(true); }
    else if (e.key === "Enter") {
      const t = e.composedPath ? e.composedPath()[0] : e.target;
      e.stopPropagation(); e.preventDefault();
      if (t instanceof HTMLButtonElement) t.click();
      else findStep(e.shiftKey ? -1 : 1);
    }
  };
  const onX = (): void => close(true);

  // Another dialog reusing the frame, or anything hiding it, ends this one.
  const watch = new MutationObserver(() => {
    if (!root.isConnected || modal.hidden) teardown(false);
  });
  watch.observe(body, { childList: true });
  watch.observe(modal, { attributes: true, attributeFilter: ["hidden"] });

  function teardown(hide: boolean): void {
    if (fr.root !== root) return;
    watch.disconnect();
    document.removeEventListener("keydown", onKey, true);
    x.removeEventListener("click", onX);
    title.removeEventListener("pointerdown", drag);
    title.classList.remove("misty-sheets-drag-handle");
    modal.classList.remove("misty-sheets-modeless");
    box.removeAttribute("aria-modal");
    box.setAttribute("aria-modal", "true");
    box.style.left = "";
    box.style.top = "";
    fr.root = null;
    fr.sync = null;
    fr.teardown = null;
    findState.open = false;
    findState.matches = [];
    if (hide) {
      modal.hidden = true;
      if (root.isConnected) body.textContent = "";
    }
    draw();
  }
  function close(refocus: boolean): void {
    teardown(true);
    if (refocus) canvas.focus();
  }
  fr.teardown = close;
  document.addEventListener("keydown", onKey, { capture: true, signal: editorSignal() });
  x.addEventListener("click", onX);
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

  // A comma-separated list builds a multi-range selection, as in Excel. The
  // active cell is the top-left of the first range (XL-UX-165): `selectBoxes`
  // makes the *last* box the active one, so the first goes to the end.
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

  // A sheet qualifier moves there first, so `Sheet2!B7` lands on Sheet2.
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

  // A range — typed, or a defined name's — is selected with its top-left cell
  // active, as Excel and the Go To dialog (`selectBoxes`) do. The active cell
  // used to be the bottom-right, so what was typed next landed there.
  const box = parseNameRange(text);
  if (box) {
    if (box.r0 === box.r1 && box.c0 === box.c1) { select(box.r0, box.c0); return; }
    selectBoxes(state.sheet, [box]);
    ensureVisible();
    return;
  }
  // An existing defined name → its range, on the sheet it refers to
  // (XL-UX-190). The same resolver links use: case-insensitive, a sheet-scoped
  // name before a workbook one, and a hidden sheet refused. `session_name_target`
  // answered coordinates only, so a name on another sheet was selected on this one.
  try {
    const t = wasm.session_resolve_location(state.sheet, s);
    if (t !== "null") {
      const r = JSON.parse(t) as ResolvedLocation;
      selectBoxes(r.sheet, [{ r0: r.r0, c0: r.c0, r1: r.r1, c1: r.c1 }]);
      ensureVisible();
      return;
    }
  } catch {}
  // A valid new name → define it for the current selection (Excel's name box).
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
