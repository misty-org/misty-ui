// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The chart's data, as ONLYOFFICE and Word edit it: a sheet in its own window.
//
// ONLYOFFICE's Chart tab ▸ Edit Data opens a spreadsheet editor over the
// document; Word's Chart Design ▸ Edit Data opens a data sheet. Both are a grid
// of rows (categories) and columns (series) that the chart follows. This module
// is that window — a modal Chart Data dialog — plus the grid arithmetic it runs
// on. The chart's TYPE, elements, style and axes are not here: they are the
// Chart tab's and the settings panel's (`chart_panel.mjs`), all reading one
// command tree (`chart_commands.mjs`), which is ONLYOFFICE's own split.
//
// | Word / ONLYOFFICE | Here |
// | --- | --- |
// | Insert ▸ Chart opens the data straight away | the dialog opens on the new chart, first value focused |
// | row 1 series names, column A categories, the body numbers | the same grid |
// | edits reach the chart as they are made | each committed cell is one undoable write; the chart repaints behind the dialog |
// | paste a block from a spreadsheet | a tab-separated paste fills from the cell it lands in and grows the grid |
//
// A chart the engine will not let anyone change (one using constructs this
// build cannot rewrite, or a combination chart) opens READ-ONLY with the reason
// above the grid — a control that vanishes cannot be told from a bug.
//
// Cost: every read and write is O(series × rows) in the one chart; nothing
// walks the document (`docs/107` §4).

import type { ClipboardEvent as ReactClipboardEvent, KeyboardEvent as ReactKeyboardEvent } from "react";
import { defineModal } from "./modal";
import { commit as commitRender, currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";
import type { ChartBridge, ChartTranslate, ChartView } from "./chart_commands";

export interface ChartPatch {
  kind: string;
  title: string;
  legend: string;
  series: string[];
  labels: string[];
  cells: string[][];
}

export interface ChartGridLimits {
  maxRows: number;
  maxSeries: number;
}

export interface ChartGridNames {
  row: (n: number) => string;
  series: (n: number) => string;
}

/** Legend positions in ONLYOFFICE's Chart Elements ▸ Legend order, each with
 *  its catalogue key. Spelled out so the locale extractor sees every key. */
export const LEGEND_LABEL_KEYS: Readonly<Record<string, string>> = Object.freeze({
  none: "chart.legend.none",
  top: "chart.legend.top",
  bottom: "chart.legend.bottom",
  left: "chart.legend.left",
  right: "chart.legend.right",
  topRight: "chart.legend.topRight",
});
export const LEGEND_CHOICES: readonly string[] = Object.freeze(Object.keys(LEGEND_LABEL_KEYS));

/** A number as the engine accepts one: Rust's `f64` grammar, finite. Checked
 *  here only so the refusal can name the cell in the reader's language before
 *  the round trip; the engine stays the authority and checks again.
 *
 *  O(text length). */
const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
export function isChartNumber(text: unknown): boolean {
  const trimmed = String(text ?? "").trim();
  return trimmed === "" || (NUMBER.test(trimmed) && Number.isFinite(Number(trimmed)));
}

/** A pasted cell as the number it means, when the spreadsheet formatted it.
 *
 *  Excel and Sheets copy a cell's DISPLAYED text, so a value shown as `1,234`
 *  arrives with its grouping commas. Only the unambiguous English grouping shape
 *  is undone — `1,234` and `-12,345.6` — because `1,5` is a decimal in half the
 *  world and guessing would silently change a number. Anything else is kept as
 *  typed and the engine says whether it is a number.
 *
 *  O(text length). */
export function normalisePastedNumber(text: unknown): string {
  const trimmed = String(text ?? "").trim();
  return /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(trimmed) ? trimmed.replaceAll(",", "") : trimmed;
}

/** Splits clipboard text into rows of cells.
 *
 *  Spreadsheets put tab-separated rows on the clipboard, one per line, with a
 *  trailing newline; that trailing empty line is not a row. A single value with
 *  no tab and no newline is one cell, which is what a plain paste into one cell
 *  is.
 *
 *  O(text length). */
export function parseClipboardGrid(text: unknown): string[][] {
  const lines = String(text ?? "").replace(/\r\n?/g, "\n").split("\n");
  while (lines.length > 1 && lines.at(-1) === "") lines.pop();
  return lines.map((line) => line.split("\t"));
}

/** A copy of `patch` with nothing shared, so an edit to the draft can never
 *  reach the view it was read from. O(cells). */
function clonePatch(patch: ChartPatch): ChartPatch {
  return {
    kind: patch.kind,
    title: patch.title,
    legend: patch.legend,
    series: [...patch.series],
    labels: [...patch.labels],
    cells: patch.cells.map((row) => [...row]),
  };
}

/** The write payload a view describes — the six grid fields `setChartData`
 *  reads. Formatting is sent separately, as `format`, only when it changes. */
export function patchFromView(view: ChartPatch): ChartPatch {
  return clonePatch({
    kind: view.kind,
    title: view.title,
    legend: view.legend,
    series: view.series,
    labels: view.labels,
    cells: view.cells,
  });
}

/** Adds a row after `at` (or at the end). The new row's cells are blank — a
 *  value the model has — never zero, which would plot a point nobody typed. */
export function insertRow(patch: ChartPatch, at: number = patch.labels.length - 1, label = ""): ChartPatch {
  const next = clonePatch(patch);
  const index = Math.min(Math.max(at + 1, 0), next.labels.length);
  next.labels.splice(index, 0, label);
  next.cells.splice(index, 0, next.series.map(() => ""));
  return next;
}

/** Removes row `at`. The last row is never removed: a chart with no data is
 *  refused by the engine, and the button for it is disabled with that reason. */
export function removeRow(patch: ChartPatch, at: number): ChartPatch {
  if (patch.labels.length <= 1) return clonePatch(patch);
  const next = clonePatch(patch);
  next.labels.splice(at, 1);
  next.cells.splice(at, 1);
  return next;
}

/** Adds a series (a column) after `at` (or at the end). */
export function insertSeries(patch: ChartPatch, at: number = patch.series.length - 1, name = ""): ChartPatch {
  const next = clonePatch(patch);
  const index = Math.min(Math.max(at + 1, 0), next.series.length);
  next.series.splice(index, 0, name);
  for (const row of next.cells) row.splice(index, 0, "");
  return next;
}

/** Removes series `at`; never the last one, for the same reason as rows. */
export function removeSeries(patch: ChartPatch, at: number): ChartPatch {
  if (patch.series.length <= 1) return clonePatch(patch);
  const next = clonePatch(patch);
  next.series.splice(at, 1);
  for (const row of next.cells) row.splice(at, 1);
  return next;
}

/** Writes a pasted block into `patch` with its top-left at (`row`, `column`).
 *
 *  Grid coordinates: row -1 is the series-name header, column -1 is the label
 *  column, so a block copied WITH its headers from a spreadsheet and pasted on
 *  the corner lands exactly where the reader expects. The grid grows to fit,
 *  up to the engine's ceilings — what does not fit is reported as a count
 *  rather than dropped silently, and the new rows and series are named the way
 *  Word names them until the reader types better names.
 *
 *  O(pasted cells + grid cells). */
export function pasteBlock(
  patch: ChartPatch,
  row: number,
  column: number,
  block: string[][],
  limits: ChartGridLimits,
  names: ChartGridNames,
): { patch: ChartPatch; clipped: number } {
  let next = clonePatch(patch);
  let clipped = 0;
  const lastRow = row + block.length - 1;
  const lastColumn = column + Math.max(0, ...block.map((cells) => cells.length)) - 1;
  while (next.labels.length - 1 < lastRow && next.labels.length < limits.maxRows) {
    next = insertRow(next, next.labels.length - 1, names.row(next.labels.length + 1));
  }
  while (next.series.length - 1 < lastColumn && next.series.length < limits.maxSeries) {
    next = insertSeries(next, next.series.length - 1, names.series(next.series.length + 1));
  }
  block.forEach((cells, dy) => {
    cells.forEach((raw, dx) => {
      const r = row + dy;
      const c = column + dx;
      if (r >= next.labels.length || c >= next.series.length) {
        clipped += 1;
        return;
      }
      if (r === -1 && c === -1) return; // the corner names nothing
      if (r === -1) next.series[c] = raw.trim();
      else if (c === -1) next.labels[r] = raw.trim();
      else next.cells[r][c] = normalisePastedNumber(raw);
    });
  });
  return { patch: next, clipped };
}

export interface ChartDataModalOptions {
  initialFocus: () => HTMLElement;
  escape: () => boolean;
  fallbackFocus: () => void;
  onClose: () => void;
}

export interface ChartDataModal {
  open: () => unknown;
  close: (reason?: string) => unknown;
  readonly isOpen: boolean;
}

export interface ChartDataDialogIo {
  bridge: ChartBridge;
  registerModal?: (element: HTMLElement, options: ChartDataModalOptions) => ChartDataModal;
  t: ChartTranslate;
  fallbackFocus?: () => void;
}

interface ChartDataFocus {
  row: number;
  col: number;
  keepCaret?: boolean;
}

/** One series' head in the grid: its name field's label and its remove button. */
export interface ChartGridHeadView {
  label: string;
  removeLabel: string;
  removeTitle: string;
  removeDisabled: boolean;
}

/** One row of the grid: its name field's label, each value's label, and its remove button. */
export interface ChartGridRowView {
  label: string;
  cells: string[];
  removeLabel: string;
  removeTitle: string;
  removeDisabled: boolean;
}

/** The grid as the document holds it, in words. */
export interface ChartGridView {
  corner: string;
  editable: boolean;
  xValues: boolean;
  titleLimit: number;
  heads: ChartGridHeadView[];
  rows: ChartGridRowView[];
}

/** What is in the grid's fields: the document's values, then whatever is typed. */
export interface ChartGridValues {
  series: string[];
  labels: string[];
  cells: string[][];
}

/** What the Chart Data dialog renders (`ui/ChartDataDialog.tsx`). */
export const chartDataSlice = defineSlice("chartData", () => ({
  note: "",
  noteError: false,
  reason: "",
  refusal: false,
  grid: null as ChartGridView | null,
  values: { series: [], labels: [], cells: [] } as ChartGridValues,
  invalid: null as { r: number; c: number } | null,
  addRowDisabled: true,
  addRowTitle: "",
  addSeriesDisabled: true,
  addSeriesTitle: "",
}));

/** The grid's and the dialog's handlers, as its fields and buttons call them. */
export interface ChartDataHandlers {
  keyDown(event: ReactKeyboardEvent<HTMLInputElement>, r: number, c: number): void;
  change(r: number, c: number, value: string): void;
  focus(r: number, c: number): void;
  blur(r: number, c: number): void;
  paste(event: ReactClipboardEvent<HTMLInputElement>, r: number, c: number): void;
  removeSeries(c: number): void;
  removeRow(r: number): void;
  addRow(): void;
  addSeries(): void;
  close(): void;
}

const chartDataLocal = defineLocal("chartData", () => ({ handlers: null as ChartDataHandlers | null }));

/** The dialog's handlers for `scope`, once its module has booted. */
export function chartDataHandlers(scope: DocsScope): ChartDataHandlers | null {
  return chartDataLocal(scope).handlers;
}

/** The name a grid field's element is handed over under. */
export const chartCellRef = (r: number, c: number) => `chartCell:${r}:${c}`;

/** The Chart Data dialog.
 *
 *  @param {object} io
 *  @param {ReturnType<import("./chart_commands").createChartBridge>} io.bridge
 *  @param {(key: string, params?: object) => string} io.t
 *  @param {() => void} [io.fallbackFocus]
 */
export function createChartDataDialog(io: ChartDataDialogIo) {
  const t = io.t;
  const scope = currentScope();
  let node: string | null = null;
  let view: ChartView | null = null;
  /** The field the keyboard is in, and whether it was typed in since it took focus. */
  let focused: { r: number; c: number } | null = null;
  let dirty = false;

  function note(message: string, isError = false) {
    chartDataSlice.set(scope, { note: message || "", noteError: !!isError && !!message });
  }

  const names: ChartGridNames = {
    row: (n) => (view?.firstColumn === "x" ? "" : t("chart.newCategory", { n })),
    series: (n) => t("chart.newSeries", { n }),
  };

  const cell = (r: number, c: number) => elementOf<HTMLInputElement>(scope, chartCellRef(r, c));

  /** The grid as a write payload, read from the fields so a value typed and not
   *  yet committed is part of the next write. O(cells). */
  function draft(): ChartPatch | null {
    if (!view) return null;
    const patch = patchFromView(view);
    const typed = chartDataSlice.get(scope).values;
    typed.series.forEach((value, c) => {
      if (c < patch.series.length) patch.series[c] = value;
    });
    typed.labels.forEach((value, r) => {
      if (r < patch.labels.length) patch.labels[r] = value;
    });
    typed.cells.forEach((row, r) => {
      row.forEach((value, c) => {
        if (r < patch.cells.length && c < patch.series.length) patch.cells[r][c] = value;
      });
    });
    return patch;
  }

  /** The first cell whose text is not a number, as a localised sentence. */
  function invalidCell(patch: ChartPatch): { sentence: string; r: number; c: number } | null {
    const check = (text: string, r: number, series: string) =>
      isChartNumber(text) ? "" : t("chart.notANumber", { value: String(text).trim(), row: r + 1, series });
    for (let r = 0; r < patch.cells.length; r += 1) {
      for (let c = 0; c < patch.series.length; c += 1) {
        const sentence = check(patch.cells[r][c], r, patch.series[c] || t("chart.seriesFallback", { n: c + 1 }));
        if (sentence) return { sentence, r, c };
      }
    }
    if (view?.firstColumn === "x") {
      for (let r = 0; r < patch.labels.length; r += 1) {
        const sentence = check(patch.labels[r], r, t("chart.xValues"));
        if (sentence) return { sentence, r, c: -1 };
      }
    }
    return null;
  }

  /** Writes `patch` and redraws from what the engine NOW holds — never from the
   *  patch, so the grid can only show data the document has. */
  async function commit(patch: ChartPatch, focus: ChartDataFocus | null = null): Promise<boolean> {
    if (!node || !view?.editable) return false;
    const bad = invalidCell(patch);
    if (bad) {
      note(bad.sentence, true);
      commitRender(() => chartDataSlice.set(scope, { invalid: { r: bad.r, c: bad.c } }));
      cell(bad.r, bad.c)?.focus();
      return false;
    }
    let refused = "";
    const changed = await io.bridge.write(node, (current) => ({ ...patch, kind: current.kind, title: current.title, legend: current.legend }), {
      onRefused: (sentence) => {
        refused = sentence;
      },
    });
    if (refused) note(refused, true);
    else note("");
    render(focus);
    return changed;
  }

  /** The grid's words, from the view the document holds. */
  function gridView(shown: ChartView): ChartGridView {
    const rows = shown.labels.length;
    const columns = shown.series.length;
    const lastSeries = columns <= 1 ? t("chart.lastSeries") : "";
    const lastRow = rows <= 1 ? t("chart.lastRow") : "";
    const remove = (label: string, disabledReason: string) => ({
      removeLabel: disabledReason ? `${label} — ${disabledReason}` : label,
      removeTitle: disabledReason || label,
      removeDisabled: !shown.editable || !!disabledReason,
    });
    return {
      corner: shown.firstColumn === "x" ? t("chart.xValues") : t("chart.categories"),
      editable: shown.editable,
      xValues: shown.firstColumn === "x",
      titleLimit: shown.titleLimit ?? 0,
      heads: shown.series.map((name, c) => ({
        label: t("chart.seriesNameLabel", { n: c + 1 }),
        ...remove(t("chart.removeSeries", { name: name || t("chart.seriesFallback", { n: c + 1 }) }), lastSeries),
      })),
      rows: shown.labels.map((name, r) => ({
        label: t("chart.rowNameLabel", { n: r + 1 }),
        cells: shown.series.map((seriesName, c) => {
          const series = seriesName || t("chart.seriesFallback", { n: c + 1 });
          const label = name || t("chart.rowFallback", { n: r + 1 });
          return t("chart.cellLabel", { series, label });
        }),
        ...remove(t("chart.removeRow", { name: name || t("chart.rowFallback", { n: r + 1 }) }), lastRow),
      })),
    };
  }

  function render(focus: ChartDataFocus | null = null) {
    if (!node) return;
    // A redraw replaces every value, so without this the cell being typed in
    // loses its caret. The cell keeps focus unless told otherwise.
    if (!focus && focused) {
      focus = { row: focused.r, col: focused.c, keepCaret: true };
    }
    const next = io.bridge.view(node);
    if (!next) {
      close();
      return;
    }
    view = next;
    const notice = !view.editable
      ? io.bridge.routeRefusal(view.code) || view.reason
      : view.replacesWorkbook
        ? t("chart.replacesWorkbook")
        : "";
    const shown = view;
    const rows = shown.labels.length;
    const columns = shown.series.length;
    const fullRows = rows >= shown.maxRows ? t("chart.rowLimit", { n: shown.maxRows }) : "";
    const fullSeries = columns >= shown.maxSeries ? t("chart.seriesLimit", { n: shown.maxSeries }) : "";
    dirty = false;
    commitRender(() =>
      chartDataSlice.set(scope, {
        reason: notice,
        refusal: !shown.editable,
        grid: gridView(shown),
        values: {
          series: [...shown.series],
          labels: [...shown.labels],
          cells: shown.labels.map((_, r) => shown.series.map((__, c) => shown.cells[r]?.[c] ?? "")),
        },
        invalid: null,
        addRowDisabled: !shown.editable || !!fullRows,
        addRowTitle: fullRows,
        addSeriesDisabled: !shown.editable || !!fullSeries,
        addSeriesTitle: fullSeries,
      }),
    );
    if (focused && !cell(focused.r, focused.c)) focused = null;
    if (!focus) return;
    const target = cell(focus.row, focus.col);
    target?.focus();
    if (!focus.keepCaret) target?.select();
  }

  /** Abandons the entry in the focused cell, if it differs from the document's
   *  value or was refused. True when there was one to abandon. */
  function revertPendingCell(): boolean {
    if (!focused || !view) return false;
    const { r, c } = focused;
    const original = (r === -1 ? view.series[c] : c === -1 ? view.labels[r] : view.cells[r]?.[c]) ?? "";
    const state = chartDataSlice.get(scope);
    const typed = valueAt(state.values, r, c);
    const invalid = state.invalid?.r === r && state.invalid?.c === c;
    if (typed === original && !invalid) return false;
    chartDataSlice.set(scope, { values: withValue(state.values, r, c, original), invalid: invalid ? null : state.invalid });
    dirty = false;
    note("");
    return true;
  }

  /** Spreadsheet keys: Enter commits and moves down (adding a row on the last),
   *  Tab across, arrows at the edge of the text. Escape is the modal's, which
   *  asks `revertPendingCell` first. */
  function onGridKey(event: ReactKeyboardEvent<HTMLInputElement>, r: number, c: number) {
    const input = event.currentTarget;
    let to: { row: number; col: number } | null = null;
    if (event.key === "Enter") to = { row: event.shiftKey ? r - 1 : r + 1, col: c };
    else if (event.key === "ArrowDown") to = { row: r + 1, col: c };
    else if (event.key === "ArrowUp") to = { row: r - 1, col: c };
    else if (event.key === "ArrowRight" && input.selectionStart === input.value.length) to = { row: r, col: c + 1 };
    else if (event.key === "ArrowLeft" && input.selectionEnd === 0) to = { row: r, col: c - 1 };
    if (!to) return;
    event.preventDefault();
    const rows = view!.labels.length;
    const columns = view!.series.length;
    if (event.key === "Enter" && to.row >= rows && rows < view!.maxRows && view!.editable) {
      const patch = draft();
      dirty = false;
      if (patch) void commit(insertRow(patch, rows - 1, names.row(rows + 1)), { row: rows, col: c });
      return;
    }
    to.row = Math.min(Math.max(to.row, -1), rows - 1);
    to.col = Math.min(Math.max(to.col, -1), columns - 1);
    const patch = draft();
    const changed = patch && JSON.stringify(patch) !== JSON.stringify(patchFromView(view!));
    dirty = false;
    if (patch && changed) void commit(patch, to);
    else cell(to.row, to.col)?.focus();
  }

  /** What a field's `change` did: a value typed and left is committed. */
  function onGridChange() {
    const patch = draft();
    if (patch) void commit(patch);
  }

  function onGridPaste(event: ReactClipboardEvent<HTMLInputElement>, r: number, c: number) {
    if (!view?.editable) return;
    const block = parseClipboardGrid(event.clipboardData?.getData("text/plain") ?? "");
    if (block.length === 1 && block[0].length === 1) return;
    event.preventDefault();
    const patch = draft();
    if (!patch) return;
    const { patch: next, clipped } = pasteBlock(patch, r, c, block, view, names);
    void commit(next, { row: r, col: c }).then((ok) => {
      if (ok && clipped) note(t("chart.pasteClipped", { count: clipped }), true);
    });
  }

  chartDataLocal(scope).handlers = {
    keyDown: onGridKey,
    change: (r, c, value) => {
      const state = chartDataSlice.get(scope);
      const invalid = state.invalid?.r === r && state.invalid?.c === c;
      dirty = true;
      chartDataSlice.set(scope, { values: withValue(state.values, r, c, value), invalid: invalid ? null : state.invalid });
      if (invalid) note("");
    },
    focus: (r, c) => {
      focused = { r, c };
      dirty = false;
    },
    blur: (r, c) => {
      if (focused?.r === r && focused?.c === c) focused = null;
      if (!dirty) return;
      dirty = false;
      onGridChange();
    },
    paste: onGridPaste,
    removeSeries: (c) => {
      const patch = draft();
      if (patch) void commit(removeSeries(patch, c), { row: -1, col: Math.max(0, c - 1) });
    },
    removeRow: (r) => {
      const patch = draft();
      if (patch) void commit(removeRow(patch, r), { row: Math.max(0, r - 1), col: 0 });
    },
    addRow: () => {
      const patch = draft();
      if (patch) void commit(insertRow(patch, patch.labels.length - 1, names.row(patch.labels.length + 1)), { row: patch.labels.length, col: -1 });
    },
    addSeries: () => {
      const patch = draft();
      if (patch) void commit(insertSeries(patch, patch.series.length - 1, names.series(patch.series.length + 1)), { row: -1, col: patch.series.length });
    },
    close: () => close(),
  };

  const modal = defineModal("chartData", {
    initialFocus: () => cell(0, 0) ?? elementOf(scope, "chartDataDone"),
    // The spreadsheet's two-step Escape: the first abandons a pending entry,
    // the next one closes the window.
    escape: () => revertPendingCell(),
    fallbackFocus: () => void io.fallbackFocus?.(),
    onClose: () => {
      // A value typed and not yet committed is committed on the way out —
      // closing the window is how a spreadsheet user says "done".
      const patch = draft();
      if (patch && JSON.stringify(patch) !== JSON.stringify(patchFromView(view!)) && !invalidCell(patch)) {
        void io.bridge.write(node, () => patch);
      }
      node = null;
      view = null;
      dirty = false;
    },
  }, scope);

  /** Opens the dialog on the chart at `target`. False when it is not a chart. */
  function open(target: string): boolean {
    if (!io.bridge.view(target)) return false;
    node = target;
    note("");
    render();
    modal.open();
    const first = cell(0, 0);
    first?.focus();
    first?.select();
    return true;
  }

  function close() {
    if (modal.isOpen) modal.close("done");
  }

  /** Redraws after an undo or redo changed the data underneath an open dialog,
   *  unless a cell is being typed in. */
  function sync() {
    if (!modal.isOpen || !node) return;
    const current = io.bridge.view(node);
    if (!current) {
      close();
      return;
    }
    if (current.json === view?.json) return;
    if (focused) return;
    render();
  }

  return { open, close, sync, isOpen: () => modal.isOpen, node: () => node };
}

/** The text in the grid field at (`r`, `c`): row -1 is the series names, column -1 the row names. */
export function valueAt(values: ChartGridValues, r: number, c: number): string {
  if (r === -1) return values.series[c] ?? "";
  if (c === -1) return values.labels[r] ?? "";
  return values.cells[r]?.[c] ?? "";
}

function withValue(values: ChartGridValues, r: number, c: number, value: string): ChartGridValues {
  if (r === -1 && c >= 0) return { ...values, series: values.series.map((v, i) => (i === c ? value : v)) };
  if (c === -1 && r >= 0) return { ...values, labels: values.labels.map((v, i) => (i === r ? value : v)) };
  if (r >= 0 && c >= 0) return { ...values, cells: values.cells.map((row, i) => (i === r ? row.map((v, j) => (j === c ? value : v)) : row)) };
  return values;
}
