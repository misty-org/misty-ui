// SPDX-License-Identifier: Apache-2.0

// Rich objects: Tables & Charts — dialogs via `slidesUiSlice`; inline cell editor on slide-frame.

import { register } from "./commands";
import { state, request, status, changed } from "./editor.core";
import { openModal, closeModal, errorDialog } from "./editor.dialogs";
import * as slides from "./editor.slides";
import * as selection from "./editor.selection";
import { editorSignal } from "./domRoot";
import { surfaceOf } from "./scope";
import type { ChartSeries } from "./slidesUiStore";

interface TableGeometry {
  rows: number;
  cols: number;
  widths: number[];
  heights: number[];
}

interface CellPos {
  row: number;
  col: number;
}

interface CellBox {
  x: number;
  y: number;
  cx: number;
  cy: number;
}

interface CellEditorState {
  area: HTMLTextAreaElement;
  node: number;
  row: number;
  col: number;
  index: number;
  original: string;
}

const TABLE = 256, CHART = 512;
const CHART_KINDS: readonly [string, number][] = [["Column", 0], ["Bar", 1], ["Line", 2], ["Pie", 3]];

const has = (): boolean => !!state.deck && state.deck.count > 0;
const sel = (): selection.ShapeBox | null => selection.selectedShape();
const tableSel = (): selection.ShapeBox | null => { const s = sel(); return s && (s.flags & TABLE) ? s : null; };
const chartSel = (): selection.ShapeBox | null => { const s = sel(); return s && (s.flags & CHART) ? s : null; };
export const tableSelected = (): boolean => !!state.deck && !!tableSel();
export const chartSelected = (): boolean => !!state.deck && !!chartSel();

let activeCell: CellPos = { row: 0, col: 0 };

const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

async function call<T = unknown>(fn: string, args: unknown[] = []): Promise<{ value: T; undo?: unknown }> {
  const r = (await request({ op: "build", fn, args }, { priority: 9 })) as { value: T; undo?: unknown };
  selection.noteUndoState(r.undo);
  return r;
}

async function ask<T = unknown>(fn: string, args: unknown[] = []): Promise<T> {
  return ((await request({ op: "build", fn, args }, { priority: 9 })) as { value: T }).value;
}

async function guarded(what: string, f: () => Promise<void>): Promise<void> {
  if (!has()) return;
  try {
    await f();
  } catch (e) {
    errorDialog(`Misty Slides could not ${what}.`, errorMessage(e));
  }
}

async function redraw(select?: number | null): Promise<void> {
  if (select != null) selection.selectNode(select);
  await slides.redrawSlide(state.current);
  changed();
}

/* ── Insert ─────────────────────────────────────────────────────────────── */

function insertTable(rows: number, cols: number): Promise<void> {
  return guarded("insert the table", async () => {
    if (!state.deck) return;
    const W = state.deck.width, H = state.deck.height;
    const cx = Math.round(W * 0.8), cy = Math.round(Math.min(H * 0.6, 370840 * rows));
    const r = await call<number>("insert_table", [state.current, rows, cols, Math.round((W - cx) / 2), Math.round(H * 0.25), cx, cy]);
    activeCell = { row: 0, col: 0 };
    await redraw(r.value);
    status(`Table inserted: ${cols} × ${rows}`);
  });
}

function tablePicker(): void {
  openModal({
    kind: "tablePicker",
    onPick: (rows, cols) => {
      closeModal();
      void insertTable(rows, cols);
    },
  });
}

function insertChart(kind: number): Promise<void> {
  return guarded("insert the chart", async () => {
    if (!state.deck) return;
    const W = state.deck.width, H = state.deck.height;
    const cx = Math.round(W * 0.6), cy = Math.round(H * 0.6);
    const r = await call<number>("insert_chart", [state.current, kind, Math.round((W - cx) / 2), Math.round((H - cy) / 2), cx, cy]);
    await redraw(r.value);
    status("Chart inserted");
    await editData(r.value);
  });
}

function chartPicker(): void {
  openModal({
    kind: "choices",
    title: "Insert Chart",
    items: CHART_KINDS.map(([label, kind], idx) => ({
      label,
      active: idx === 0,
      onPick: () => { closeModal(); void insertChart(kind); },
    })),
  });
}

/* ── Tables ─────────────────────────────────────────────────────────────── */

async function tableShape(node: number): Promise<TableGeometry> {
  const v = Array.from(await ask<ArrayLike<number>>("table_shape", [state.current, node]));
  const rows = v[0], cols = v[1];
  const drawn = v.length >= 2 + cols + 2 * rows ? v.slice(2 + cols + rows, 2 + cols + 2 * rows) : null;
  return { rows, cols, widths: v.slice(2, 2 + cols), heights: drawn || v.slice(2 + cols, 2 + cols + rows) };
}

function cellAt(s: selection.ShapeBox, t: TableGeometry, x: number, y: number): CellPos {
  const rowH = (i: number): number => t.heights[i] || s.cy / t.rows;
  let col = 0, acc = s.x;
  for (; col < t.cols - 1; col++) { acc += t.widths[col]; if (x < acc) break; }
  let row = 0;
  acc = s.y;
  for (; row < t.rows - 1; row++) { acc += rowH(row); if (y < acc) break; }
  return { row, col };
}

function cellBox(s: selection.ShapeBox, t: TableGeometry, row: number, col: number): CellBox {
  let x = s.x, y = s.y;
  for (let c = 0; c < col; c++) x += t.widths[c];
  for (let r = 0; r < row; r++) y += t.heights[r] || s.cy / t.rows;
  return { x, y, cx: t.widths[col] || s.cx / t.cols, cy: t.heights[row] || s.cy / t.rows };
}

let cellEditor: CellEditorState | null = null;

async function editCell(s: selection.ShapeBox, row: number, col: number, whole = true): Promise<void> {
  await closeCellEditor(true);
  const t = await tableShape(s.node);
  if (row >= t.rows || col >= t.cols || !state.deck) return;
  activeCell = { row, col };
  const index = state.current;
  const text = await ask<string>("table_cell_text", [index, s.node, row, col]);
  const b = cellBox(s, t, row, col);
  const frame = surfaceOf().slideFrame;
  if (!frame) return;
  const k = frame.clientWidth / state.deck.width;
  const area = document.createElement("textarea");
  area.className = "misty-slides-cell-editor";
  area.value = text;
  area.setAttribute("aria-label", `Row ${row + 1}, column ${col + 1}`);
  Object.assign(area.style, {
    left: `${b.x * k}px`, top: `${b.y * k}px`,
    width: `${Math.max(24, b.cx * k)}px`, height: `${Math.max(18, b.cy * k)}px`,
  });
  frame.appendChild(area);
  const me: CellEditorState = { area, node: s.node, row, col, index, original: text };
  cellEditor = me;
  area.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      area.value = me.original;
      void closeCellEditor(false);
      surfaceOf().stage?.focus();
    } else if (e.key === "Tab") {
      e.preventDefault();
      const n = row * t.cols + col + (e.shiftKey ? -1 : 1);
      if (n < 0 || n >= t.rows * t.cols) { void closeCellEditor(true); return; }
      void editCell(s, Math.floor(n / t.cols), n % t.cols);
    }
  });
  area.addEventListener("blur", () => { if (cellEditor === me) void closeCellEditor(true); });
  area.focus();
  if (whole) area.select();
  else area.setSelectionRange(area.value.length, area.value.length);
}

async function closeCellEditor(commit: boolean): Promise<void> {
  const c = cellEditor;
  if (!c) return;
  cellEditor = null;
  const value = c.area.value;
  c.area.remove();
  if (!commit || value === c.original) return;
  await guarded("type in the cell", async () => {
    await call("set_table_cell_text", [c.index, c.node, c.row, c.col, value]);
    await redraw(c.node);
  });
}

function tableEdit(what: number, place: (c: CellPos) => number): Promise<void> {
  return guarded("change the table", async () => {
    const s = tableSel();
    if (!s) return;
    await call("edit_table", [state.current, s.node, what, place(activeCell)]);
    if (what === 1) activeCell.row = Math.max(0, activeCell.row - 1);
    if (what === 3) activeCell.col = Math.max(0, activeCell.col - 1);
    await redraw(s.node);
  });
}

function stylesPicker(): Promise<void> {
  return guarded("read the table styles", async () => {
    const s = tableSel();
    if (!s) return;
    const v = await ask<string[]>("table_styles");
    const now = await ask<string>("table_style", [state.current, s.node]);
    const items = [];
    for (let i = 0; i + 1 < v.length; i += 2) {
      const id = v[i];
      items.push({
        label: v[i + 1],
        active: id === now,
        onPick: () => {
          closeModal();
          void guarded("apply the style", async () => {
            await call("set_table_style", [state.current, s.node, id]);
            await redraw(s.node);
          });
        },
      });
    }
    openModal({ kind: "choices", title: "Table Styles", items });
  });
}

const TILE_STYLES: Record<string, string> = {
  "Medium Style 2 - Accent 1": "{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}",
  "Medium Style 2 - Accent 2": "{21E4AEA4-8DFA-4A89-87EB-49C32662AFE8}",
  "Medium Style 2 - Accent 3": "{F5AB1C69-6EDB-4FF4-983F-18BD219EF322}",
  "Medium Style 2 - Accent 4": "{00A15C55-8517-42AA-B614-E9B94910E393}",
  "Medium Style 2 - Accent 5": "{7DF18680-E054-41AD-8BC1-D1AEF772440D}",
  "Medium Style 2 - Accent 6": "{93296810-A885-4BE3-A3E7-6D5BEEA58F35}",
};

function pickTableStyle(name: string): Promise<void> {
  const id = TILE_STYLES[name];
  if (!id) return stylesPicker();
  return guarded("apply the style", async () => {
    const s = tableSel();
    if (!s) return;
    await call("set_table_style", [state.current, s.node, id]);
    await redraw(s.node);
  });
}

/* ── Charts: Edit Data ──────────────────────────────────────────────────── */

function editData(nodeArg?: number): Promise<void> {
  return guarded("read the chart's data", async () => {
    const node = nodeArg ?? chartSel()?.node;
    if (node == null) return;
    const index = state.current;
    const v = await ask<string[]>("chart_data", [index, node]);
    const n = Number(v[1]), m = Number(v[2]);
    const cats = v.slice(3, 3 + n);
    const series: ChartSeries[] = [];
    for (let j = 0; j < m; j++) {
      const at = 3 + n + j * (n + 1);
      series.push({ name: v[at], values: v.slice(at + 1, at + 1 + n) });
    }
    openModal({
      kind: "chartData",
      kindCode: v[0],
      cats,
      series,
      onSave: (nextCats, nextSeries) => {
        closeModal();
        void guarded("change the chart's data", async () => {
          const out = [v[0], String(nextCats.length), String(nextSeries.length), ...nextCats];
          for (const s of nextSeries) out.push(s.name, ...nextCats.map((_, k) => String(s.values[k] ?? "")));
          await call("set_chart_data", [index, node, out]);
          await redraw(node);
          status("Chart data changed");
        });
      },
    });
  });
}

function onDoubleClick(e: MouseEvent): void {
  const s = sel();
  const frame = surfaceOf().slideFrame;
  if (!s || !(s.flags & (TABLE | CHART)) || !state.deck || !frame) return;
  const r = frame.getBoundingClientRect();
  const k = frame.clientWidth / state.deck.width;
  const x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
  if (x < s.x || y < s.y || x > s.x + s.cx || y > s.y + s.cy) return;
  e.preventDefault();
  e.stopPropagation();
  if (s.flags & CHART) { void editData(s.node); return; }
  void tableShape(s.node).then((t) => { const c = cellAt(s, t, x, y); void editCell(s, c.row, c.col); });
}

export function init(): void {
  register("insert.table", { label: "Table", enabled: has, run: tablePicker });
  register("insert.chart", { label: "Chart", enabled: has, run: chartPicker });
  for (const [label, kind] of CHART_KINDS) {
    register(`insert.chart.${label.toLowerCase()}`, { label: `${label} Chart`, enabled: has, run: () => { void insertChart(kind); } });
  }
  register("chart.edit-data", { label: "Edit Data", enabled: chartSelected, run: () => { void editData(); } });
  register("table.styles", { label: "Table Styles", enabled: tableSelected, run: () => { void stylesPicker(); }, pick: (name: string) => { void pickTableStyle(name); } });
  register("table.edit-cell", { label: "Edit Cell Text", enabled: tableSelected, run: () => { const s = tableSel(); if (s) void editCell(s, activeCell.row, activeCell.col); } });
  register("table.insert-above", { label: "Insert Above", enabled: tableSelected, run: () => { void tableEdit(0, (c) => c.row); } });
  register("table.insert-below", { label: "Insert Below", enabled: tableSelected, run: () => { void tableEdit(0, (c) => c.row + 1); } });
  register("table.insert-left", { label: "Insert Left", enabled: tableSelected, run: () => { void tableEdit(2, (c) => c.col); } });
  register("table.insert-right", { label: "Insert Right", enabled: tableSelected, run: () => { void tableEdit(2, (c) => c.col + 1); } });
  register("table.delete-rows", { label: "Delete Rows", enabled: tableSelected, run: () => { void tableEdit(1, (c) => c.row); } });
  register("table.delete-columns", { label: "Delete Columns", enabled: tableSelected, run: () => { void tableEdit(3, (c) => c.col); } });
  surfaceOf().slideFrame?.addEventListener("dblclick", onDoubleClick, true);
  selection.onTablePress(async (s, [x, y]) => {
    const held: string[] = [];
    const hold = (e: KeyboardEvent): void => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length === 1) held.push(e.key);
      else if (e.key === "Enter") held.push("\n");
      else if (e.key === "Backspace") held.pop();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener("keydown", hold, { capture: true, signal: editorSignal() });
    try {
      const t = await tableShape(s.node);
      const c = cellAt(s, t, x, y);
      await editCell(s, c.row, c.col, false);
    } finally {
      document.removeEventListener("keydown", hold, true);
    }
    const area = cellEditor?.area;
    if (area && held.length) {
      area.value += held.join("");
      area.setSelectionRange(area.value.length, area.value.length);
    }
  });
}
