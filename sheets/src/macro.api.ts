// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The ONLYOFFICE-compatible Office API a macro sees (`MACRO-01`, docs/99 §2).
//
// A macro written for ONLYOFFICE's spreadsheet editor runs here unchanged, so
// the names, argument order, return types and indexing below follow ONLYOFFICE's
// published reference, not our taste:
//
//   https://api.onlyoffice.com/docs/office-api/usage-api/spreadsheet-api/
//   (source: github.com/ONLYOFFICE/api.onlyoffice.com,
//    site/docs/office-api/usage-api/spreadsheet-api/{Api,ApiWorksheet,ApiRange,
//    ApiColor,ApiFreezePanes}/Methods/*.md)
//
// The indexing is ONLYOFFICE's and it is mixed, so it is worth stating once:
//
//   * `ApiWorksheet.GetRangeByNumber(row, col)`, `SetColumnWidth(col, …)` and
//     `SetRowHeight(row, …)` are **0-based** (their samples address column A as
//     0 and walk rows from 0).
//   * `ApiRange.GetRow()` / `GetCol()` return **1-based** numbers, as a user
//     reads them off the headers.
//   * `ApiWorksheet.GetRows(n)`, `ApiRange.GetRows(n)` and `ApiRange.GetCols(n)`
//     are **1-based** ("starts counting from 1, the 0 value returns an error").
//   * `ApiWorksheet.GetIndex()` is 0-based.
//
// **This module holds no workbook.** It is handed `engine` — the wasm bindings
// of a private *copy* of the workbook living in the macro's worker — and
// `record`, which it calls with every mutating engine call it made. Each
// mutation goes to the copy first, so the macro's own later reads see it
// (recalculated, by the same engine), and only a call the copy accepted is
// recorded. The editor then replays the recorded calls against the real
// workbook as one undo step (`editor.macros.js`). Reads never leave the
// worker; writes leave it only as that list.
//
// **An unimplemented method throws, never no-ops.** Every object is wrapped in
// a proxy that answers any capitalised name it does not define with a function
// throwing `NotSupported: ApiRange.SetSort` — a macro that silently skipped a
// step would report success on a workbook it had not finished changing.

export const MAX_ROWS = 1048576;
export const MAX_COLS = 16384;

/// The most cells one call may touch. A whole-column format is 1,048,576
/// cells; the bound is there so `GetRange("A:XFD").SetBold(true)` is refused by
/// name rather than taking the tab down.
const MAX_CELLS_PER_CALL = 2_000_000;

export class NotSupported extends Error {
  constructor(what: string) {
    super(`NotSupported: ${what}`);
    this.name = "NotSupported";
  }
}

export class MacroError extends Error {
  constructor(name: string, message: string) {
    super(`${name}: ${message}`);
    this.name = name;
  }
}

export interface ParsedRef {
  sheetName: string | null;
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}

export interface MacroSelection {
  sheet: number;
  r0: number;
  c0: number;
  r1: number;
  c1: number;
  row: number;
  col: number;
}

export type MacroUiOp =
  | { op: "select"; sheet: number; r0: number; c0: number; r1: number; c1: number }
  | { op: "activate"; sheet: number };

export interface MacroEngine {
  session_sheet_names(): string;
  session_used_bounds(sheet: number): string;
  session_cell_input(sheet: number, row: number, col: number): string;
  session_evaluate(sheet: number, text: string): string;
  session_cells(sheet: number, first_row: number, first_col: number, last_row: number, last_col: number): string;
  session_cell_format(sheet: number, row: number, col: number): string;
  session_range_bold(sheet: number, r0: number, c0: number, r1: number, c1: number): boolean;
  session_col_width(sheet: number, col: number): number;
  session_row_height(sheet: number, row: number): number;
  session_col_px(sheet: number, first: number, count: number): string;
  session_row_px(sheet: number, first: number, count: number): string;
  session_frozen(sheet: number): string;
  session_sheet_visibility(): string;
  session_set_cell(sheet: number, row: number, col: number, input: string): void;
  session_clear_range(sheet: number, r0: number, c0: number, r1: number, c1: number): void;
  session_clear_contents(sheet: number, r0: number, c0: number, r1: number, c1: number): void;
  session_clear_formats(sheet: number, r0: number, c0: number, r1: number, c1: number): void;
  session_toggle_bold(sheet: number, r0: number, c0: number, r1: number, c1: number): void;
  session_toggle_italic(sheet: number, r0: number, c0: number, r1: number, c1: number): void;
  session_toggle_strike(sheet: number, r0: number, c0: number, r1: number, c1: number): void;
  session_toggle_underline(sheet: number, r0: number, c0: number, r1: number, c1: number): void;
  session_set_font_name(sheet: number, r0: number, c0: number, r1: number, c1: number, name: string): void;
  session_set_font_size(sheet: number, r0: number, c0: number, r1: number, c1: number, points: number): void;
  session_set_font_color(sheet: number, r0: number, c0: number, r1: number, c1: number, hex: string, theme_slot: number, theme_tint: number): void;
  session_set_fill(sheet: number, r0: number, c0: number, r1: number, c1: number, hex: string, theme_slot: number, theme_tint: number): void;
  session_set_number_format(sheet: number, r0: number, c0: number, r1: number, c1: number, code: string): void;
  session_set_align(sheet: number, r0: number, c0: number, r1: number, c1: number, align: string): void;
  session_set_valign(sheet: number, r0: number, c0: number, r1: number, c1: number, valign: string): void;
  session_set_text_overflow(sheet: number, r0: number, c0: number, r1: number, c1: number, mode: string): void;
  session_set_border(sheet: number, r0: number, c0: number, r1: number, c1: number, kind: string, style: string, color: string): void;
  session_merge_cells(sheet: number, r0: number, c0: number, r1: number, c1: number): void;
  session_unmerge_cells(sheet: number, r0: number, c0: number, r1: number, c1: number): void;
  session_set_col_width(sheet: number, col: number, px: number): void;
  session_set_row_height(sheet: number, row: number, px: number): void;
  session_hide_rows(sheet: number, r0: number, r1: number): void;
  session_unhide_rows(sheet: number, r0: number, r1: number): void;
  session_hide_cols(sheet: number, c0: number, c1: number): void;
  session_unhide_cols(sheet: number, c0: number, c1: number): void;
  session_set_freeze(sheet: number, rows: number, cols: number): void;
  session_rename_sheet(index: number, name: string): void;
  session_set_sheet_visibility(index: number, state: string): void;
  session_delete_sheet(index: number): void;
  session_add_sheet(): number;
  session_set_gridlines_hidden(sheet: number, hidden: boolean): void;
  session_recalculate(): string;
}

export type MacroMutationName =
  | "session_set_cell"
  | "session_clear_range"
  | "session_clear_contents"
  | "session_clear_formats"
  | "session_toggle_bold"
  | "session_toggle_italic"
  | "session_toggle_strike"
  | "session_toggle_underline"
  | "session_set_font_name"
  | "session_set_font_size"
  | "session_set_font_color"
  | "session_set_fill"
  | "session_set_number_format"
  | "session_set_align"
  | "session_set_valign"
  | "session_set_text_overflow"
  | "session_set_border"
  | "session_merge_cells"
  | "session_unmerge_cells"
  | "session_set_col_width"
  | "session_set_row_height"
  | "session_hide_rows"
  | "session_unhide_rows"
  | "session_hide_cols"
  | "session_unhide_cols"
  | "session_set_freeze"
  | "session_rename_sheet"
  | "session_set_sheet_visibility"
  | "session_delete_sheet"
  | "session_add_sheet"
  | "session_set_gridlines_hidden"
  | "session_recalculate";

type RangeStyleFn =
  | "session_toggle_bold"
  | "session_toggle_italic"
  | "session_toggle_strike"
  | "session_toggle_underline"
  | "session_set_font_name"
  | "session_set_font_size"
  | "session_set_font_color"
  | "session_set_fill"
  | "session_set_number_format"
  | "session_set_align"
  | "session_set_valign"
  | "session_set_text_overflow"
  | "session_set_border";

type Tail5<T extends unknown[]> = T extends [unknown, unknown, unknown, unknown, unknown, ...infer R] ? R : never;

export interface MacroApiContext {
  engine: MacroEngine;
  record(fn: MacroMutationName, args: unknown[]): void;
  ui(op: MacroUiOp): void;
  selection?: MacroSelection | null;
  maxOps?: number;
}

interface SheetHandle {
  index: number;
  deleted: boolean;
}

interface UsedBounds {
  rows: number;
  cols: number;
}

interface CellItem {
  r: number;
  c: number;
  t?: string | null;
}

interface CellFormat {
  b?: boolean;
  i?: boolean;
  st?: boolean;
  u?: boolean;
  w?: boolean;
  bg?: string;
  nf?: string;
}

interface FrozenPanes {
  rows: number;
  cols: number;
}

type RangeKind = "cells" | "rows" | "cols";

// ---------------------------------------------------------------------------
// A1 references.

function colName(c: number): string {
  let s = "";
  let n = c + 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - m) / 26);
  }
  return s;
}

function colIndex(letters: string): number {
  let n = 0;
  for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/// One side of a reference: `A1`, `$B$7`, `C` (a whole column) or `12` (a row).
function parsePart(s: string): { col: number | null; row: number | null } | null {
  const m = /^\$?([A-Za-z]{1,3})?\$?(\d{1,7})?$/.exec(s.trim());
  if (!m || (!m[1] && !m[2])) return null;
  return {
    col: m[1] ? colIndex(m[1]) : null,
    row: m[2] ? Number(m[2]) - 1 : null,
  };
}

/// `"A1:B2"` (optionally `Sheet!`-qualified) to `{ sheetName, r0, c0, r1, c1 }`,
/// 0-based and inclusive. `null` when it is not a reference.
export function parseRef(text: unknown): ParsedRef | null {
  let s = String(text).trim();
  let sheetName: string | null = null;
  const bang = s.lastIndexOf("!");
  if (bang >= 0) {
    sheetName = s.slice(0, bang).replace(/^'(.*)'$/, "$1").replace(/''/g, "'");
    s = s.slice(bang + 1);
  }
  const [a, b, extra] = s.split(":");
  if (extra !== undefined) return null;
  const p = parsePart(a);
  const q = b === undefined ? p : parsePart(b);
  if (!p || !q) return null;
  // A part with only a column or only a row must be paired with its own kind:
  // `A:C` and `1:4` are references, `A:4` is not.
  if ((p.col === null) !== (q.col === null) || (p.row === null) !== (q.row === null)) return null;
  const c0 = p.col ?? 0, c1 = q.col ?? MAX_COLS - 1;
  const r0 = p.row ?? 0, r1 = q.row ?? MAX_ROWS - 1;
  if (r0 < 0 || c0 < 0 || r1 >= MAX_ROWS || c1 >= MAX_COLS) return null;
  return {
    sheetName,
    r0: Math.min(r0, r1), c0: Math.min(c0, c1),
    r1: Math.max(r0, r1), c1: Math.max(c0, c1),
  };
}

// ---------------------------------------------------------------------------

/// Answer every capitalised name the class does not define with a
/// `NotSupported` thrower. Lower-case names (`then`, `toString`, `toJSON`) fall
/// through to ordinary JavaScript, so `await range` and string coercion behave.
function guarded<T extends object>(obj: T, className: string): T {
  return new Proxy(obj, {
    get(target, prop, receiver) {
      if (prop in target) return Reflect.get(target, prop, receiver);
      if (typeof prop === "string" && /^[A-Z]/.test(prop)) {
        return function notSupported(): never { throw new NotSupported(`${className}.${prop}`); };
      }
      return undefined;
    },
  });
}

const intArg = (v: unknown, what: string): number => {
  const n = Number(v);
  if (!Number.isInteger(n)) throw new MacroError("TypeError", `${what} must be an integer, got ${String(v)}`);
  return n;
};

/// How a JavaScript value is typed into a cell: what `SetValue` hands to the
/// engine's typed-entry path, the same one the formula bar uses.
function entryText(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new MacroError("TypeError", `cannot write ${v} to a cell`);
    return String(v);
  }
  if (typeof v === "object" && v instanceof Date) {
    throw new NotSupported("ApiRange.SetValue(Date)");
  }
  return String(v);
}

/// Build the `Api` global for one run.
///
/// `ctx`: `{ engine, record(fn, args), ui(op), selection: {sheet, r0, c0, r1,
/// c1, row, col}, maxOps }`. `record` counts and throws `LimitExceeded` past
/// `maxOps`; this module only calls it.
export function createApi(ctx: MacroApiContext) {
  const E = ctx.engine;

  /// Call an engine mutation on the private copy, then record it. Order is the
  /// point: a call the copy refused (a protected sheet, a bad name) throws to
  /// the macro and is never recorded, so the replay cannot fail where the copy
  /// succeeded.
  function mutate<K extends MacroMutationName>(
    fn: K,
    ...args: Parameters<MacroEngine[K]>
  ): ReturnType<MacroEngine[K]> {
    const out = (E[fn] as (...a: Parameters<MacroEngine[K]>) => ReturnType<MacroEngine[K]>)(...args);
    ctx.record(fn, args);
    return out;
  }

  const sheetNames = (): string[] => JSON.parse(E.session_sheet_names()) as string[];
  const usedBounds = (sheet: number): UsedBounds => JSON.parse(E.session_used_bounds(sheet)) as UsedBounds;

  // Live worksheet handles, so a sheet deleted mid-macro shifts the indices of
  // the ones after it rather than leaving them pointing at a neighbour.
  const handles: SheetHandle[] = [];
  function sheetHandle(index: number): SheetHandle {
    let h = handles.find((x) => x.index === index && !x.deleted);
    if (!h) {
      h = { index, deleted: false };
      handles.push(h);
    }
    return h;
  }

  // ---- ApiColor ------------------------------------------------------------

  class ApiColor {
    _r: number;
    _g: number;
    _b: number;
    constructor(r: number, g: number, b: number) {
      this._r = r & 255; this._g = g & 255; this._b = b & 255;
    }
    GetClassType(): string { return "color"; }
    /// ONLYOFFICE answers a number: `(r << 16) | (g << 8) | b`.
    GetRGB(): number { return (this._r << 16) | (this._g << 8) | this._b; }
    GetHex(): string { return "#" + this._hex(); }
    _hex(): string {
      return [this._r, this._g, this._b].map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase();
    }
  }
  const newColor = (r: number, g: number, b: number): ApiColor => guarded(new ApiColor(r, g, b), "ApiColor");
  const colorFromHex = (hex: unknown): ApiColor | null => {
    const h = String(hex).replace(/^#/, "").replace(/^FF(?=[0-9a-f]{6}$)/i, "");
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    const n = parseInt(h, 16);
    return newColor((n >> 16) & 255, (n >> 8) & 255, n & 255);
  };
  const hexOf = (color: unknown, method: string): string => {
    if (color === null || color === undefined || color === "No Fill") return "";
    if (typeof color === "object" && "_hex" in color && typeof (color as { _hex: unknown })._hex === "function") {
      return (color as { _hex: () => string })._hex();
    }
    throw new MacroError("TypeError", `${method} expects an ApiColor (Api.CreateColorFromRGB)`);
  };

  // ---- ApiRange ------------------------------------------------------------

  class ApiRange {
    _h: SheetHandle;
    _r0: number;
    _c0: number;
    _r1: number;
    _c1: number;
    _kind: RangeKind;

    /// `kind` is `"cells"`, `"rows"` or `"cols"` — what `GetRows()` and
    /// `GetCols()` hand back, which changes what `GetCount()` counts.
    constructor(sheetH: SheetHandle, r0: number, c0: number, r1: number, c1: number, kind: RangeKind = "cells") {
      this._h = sheetH;
      this._r0 = r0; this._c0 = c0; this._r1 = r1; this._c1 = c1;
      this._kind = kind;
    }

    get _sheet(): number {
      if (this._h.deleted) throw new MacroError("InvalidReference", "the range's sheet was deleted");
      return this._h.index;
    }
    _cells(): number { return (this._r1 - this._r0 + 1) * (this._c1 - this._c0 + 1); }
    _bounded(method: string): void {
      if (this._cells() > MAX_CELLS_PER_CALL) {
        throw new MacroError("LimitExceeded", `ApiRange.${method} on ${this._cells()} cells (limit ${MAX_CELLS_PER_CALL})`);
      }
    }
    /// The part of this range that can hold anything: the rest is empty by
    /// definition, so reads and clears stop at the used bounds.
    _used(): { r0: number; c0: number; r1: number; c1: number; empty: boolean } {
      const b = usedBounds(this._sheet);
      const r1 = Math.min(this._r1, b.rows - 1), c1 = Math.min(this._c1, b.cols - 1);
      return { r0: this._r0, c0: this._c0, r1, c1, empty: r1 < this._r0 || c1 < this._c0 };
    }
    _style<K extends RangeStyleFn>(fn: K, ...rest: Tail5<Parameters<MacroEngine[K]>>): true {
      this._bounded(fn);
      const args = [this._sheet, this._r0, this._c0, this._r1, this._c1, ...rest] as unknown as Parameters<MacroEngine[K]>;
      mutate(fn, ...args);
      return true;
    }
    _sub(r0: number, c0: number, r1: number, c1: number, kind: RangeKind = "cells"): ApiRange {
      return newRange(this._h, r0, c0, r1, c1, kind);
    }

    GetClassType(): string { return "range"; }

    // -- addressing

    GetRow(): number { return this._r0 + 1; }
    GetCol(): number { return this._c0 + 1; }
    GetAddress(rowAbs?: unknown, colAbs?: unknown): string {
      const rd = rowAbs ? "$" : "", cd = colAbs ? "$" : "";
      const one = (r: number, c: number): string => `${cd}${colName(c)}${rd}${r + 1}`;
      const fullCols = this._r0 === 0 && this._r1 === MAX_ROWS - 1;
      const fullRows = this._c0 === 0 && this._c1 === MAX_COLS - 1;
      if (fullCols && !fullRows) return `${cd}${colName(this._c0)}:${cd}${colName(this._c1)}`;
      if (fullRows && !fullCols) return `${rd}${this._r0 + 1}:${rd}${this._r1 + 1}`;
      if (this._r0 === this._r1 && this._c0 === this._c1) return one(this._r0, this._c0);
      return `${one(this._r0, this._c0)}:${one(this._r1, this._c1)}`;
    }
    GetWorksheet(): ApiWorksheet { return newSheet(this._h); }
    GetRowsCount(): number { return this._r1 - this._r0 + 1; }
    GetColumnsCount(): number { return this._c1 - this._c0 + 1; }
    GetCellsCount(): number { return this._cells(); }
    /// Rows for a `GetRows()` range, columns for `GetCols()`, cells otherwise.
    GetCount(): number {
      if (this._kind === "rows") return this.GetRowsCount();
      if (this._kind === "cols") return this.GetColumnsCount();
      return this._cells();
    }
    get Count(): number { return this.GetCount(); }

    GetRows(nRow?: unknown): ApiRange | null {
      if (nRow === undefined) return this._sub(this._r0, this._c0, this._r1, this._c1, "rows");
      const n = intArg(nRow, "ApiRange.GetRows(nRow)");
      if (n < 1) throw new MacroError("RangeError", "ApiRange.GetRows counts from 1");
      const r = this._r0 + n - 1;
      if (r >= MAX_ROWS) return null;
      return this._sub(r, this._c0, r, this._c1);
    }
    GetCols(nCol?: unknown): ApiRange | null {
      if (nCol === undefined) return this._sub(this._r0, this._c0, this._r1, this._c1, "cols");
      const n = intArg(nCol, "ApiRange.GetCols(nCol)");
      if (n < 1) throw new MacroError("RangeError", "ApiRange.GetCols counts from 1");
      const c = this._c0 + n - 1;
      if (c >= MAX_COLS) return null;
      return this._sub(this._r0, c, this._r1, c);
    }
    GetEntireRow(): ApiRange { return this._sub(this._r0, 0, this._r1, MAX_COLS - 1); }
    GetEntireColumn(): ApiRange { return this._sub(0, this._c0, MAX_ROWS - 1, this._c1); }
    Offset(rowOffset?: unknown, columnOffset?: unknown): ApiRange | null {
      const dr = intArg(rowOffset ?? 0, "rowOffset"), dc = intArg(columnOffset ?? 0, "columnOffset");
      const r0 = this._r0 + dr, c0 = this._c0 + dc, r1 = this._r1 + dr, c1 = this._c1 + dc;
      if (r0 < 0 || c0 < 0 || r1 >= MAX_ROWS || c1 >= MAX_COLS) return null;
      return this._sub(r0, c0, r1, c1);
    }
    Resize(rowSize: unknown, columnSize: unknown): ApiRange | null {
      const nr = intArg(rowSize, "rowSize"), nc = intArg(columnSize, "columnSize");
      if (nr < 1 || nc < 1) return null;
      const r1 = this._r0 + nr - 1, c1 = this._c0 + nc - 1;
      if (r1 >= MAX_ROWS || c1 >= MAX_COLS) return null;
      return this._sub(this._r0, this._c0, r1, c1);
    }

    /// Calls `fCallback` with a one-cell range for each cell, row by row.
    /// A whole row or column stops at the used bounds — the cells past them
    /// are empty, and visiting a million of them is a hang, not a loop.
    ForEach(fCallback: unknown): true {
      if (typeof fCallback !== "function") throw new MacroError("TypeError", "ApiRange.ForEach expects a function");
      const cb = fCallback as (cell: ApiRange) => void;
      const fullAxis = this._r1 === MAX_ROWS - 1 || this._c1 === MAX_COLS - 1;
      const u = fullAxis ? this._used() : { r0: this._r0, c0: this._c0, r1: this._r1, c1: this._c1, empty: false };
      if (u.empty) return true;
      for (let r = u.r0; r <= u.r1; r += 1) {
        for (let c = u.c0; c <= u.c1; c += 1) cb(this._sub(r, c, r, c));
      }
      return true;
    }

    // -- values

    _grid<T>(read: (r: number, c: number) => T): T | T[][] {
      if (this._r0 === this._r1 && this._c0 === this._c1) return read(this._r0, this._c0);
      // The grid a whole row or column reads as is cut at the used bounds, as
      // ONLYOFFICE's is; a 1,048,576-row array of empty strings helps no one.
      const fullAxis = this._r1 === MAX_ROWS - 1 || this._c1 === MAX_COLS - 1;
      const u = fullAxis ? this._used() : { r0: this._r0, c0: this._c0, r1: this._r1, c1: this._c1, empty: false };
      if (u.empty) return [];
      this._bounded("GetValue");
      const out: T[][] = [];
      for (let r = u.r0; r <= u.r1; r += 1) {
        const row: T[] = [];
        for (let c = u.c0; c <= u.c1; c += 1) row.push(read(r, c));
        out.push(row);
      }
      return out;
    }
    /// The cell's value without its number format, as a string — a formula's
    /// computed result, a date's serial number, `""` for an empty cell. This
    /// is ONLYOFFICE's behaviour (`getValueWithoutFormat`).
    _valueAt(r: number, c: number): string {
      const sheet = this._sheet;
      if (E.session_cell_input(sheet, r, c) === "") return "";
      const shown = E.session_evaluate(sheet, `${colName(c)}${r + 1}`);
      // `session_evaluate` writes text the way Excel's dialogs show it, in
      // quotes; a value is wanted, not its display.
      if (shown.length >= 2 && shown.startsWith('"') && shown.endsWith('"')) {
        return shown.slice(1, -1).replace(/""/g, '"');
      }
      return shown;
    }
    GetValue(): string | string[][] { return this._grid((r, c) => this._valueAt(r, c)); }
    GetValue2(): string | string[][] { return this.GetValue(); }
    get Value(): string | string[][] { return this.GetValue(); }
    GetText(): string | string[][] {
      return this._grid((r, c) => {
        const items = JSON.parse(E.session_cells(this._sheet, r, c, r, c)) as CellItem[];
        const it = items.find((x) => x.r === r && x.c === c);
        return it && it.t != null ? String(it.t) : "";
      });
    }
    get Text(): string | string[][] { return this.GetText(); }
    GetFormula(): string | string[][] { return this._grid((r, c) => E.session_cell_input(this._sheet, r, c)); }

    /// A scalar fills every cell; a 2-D array fills cell by cell from the
    /// top-left (a 1-D array is one row), stopping at the range's edge.
    SetValue(data: unknown): true {
      const sheet = this._sheet;
      const write = (r: number, c: number, v: unknown): void => mutate("session_set_cell", sheet, r, c, entryText(v));
      if (Array.isArray(data)) {
        const rows: unknown[] = Array.isArray(data[0]) ? data : [data];
        for (let i = 0; i < rows.length && this._r0 + i <= this._r1; i += 1) {
          const row: unknown[] = Array.isArray(rows[i]) ? (rows[i] as unknown[]) : [rows[i]];
          for (let j = 0; j < row.length && this._c0 + j <= this._c1; j += 1) {
            write(this._r0 + i, this._c0 + j, row[j]);
          }
        }
        return true;
      }
      this._bounded("SetValue");
      const text = entryText(data);
      for (let r = this._r0; r <= this._r1; r += 1) {
        for (let c = this._c0; c <= this._c1; c += 1) write(r, c, text);
      }
      return true;
    }
    set Value(v: unknown) { this.SetValue(v); }
    /// Formula entry and typed entry are one path in the engine, as in the
    /// formula bar: `=` makes a formula.
    SetFormula(data: unknown): true { return this.SetValue(data); }

    Clear(): true {
      const u = this._used();
      if (!u.empty) mutate("session_clear_range", this._sheet, u.r0, u.c0, u.r1, u.c1);
      return true;
    }
    ClearContents(): void {
      const u = this._used();
      if (!u.empty) mutate("session_clear_contents", this._sheet, u.r0, u.c0, u.r1, u.c1);
    }
    ClearFormats(): void {
      const u = this._used();
      if (!u.empty) mutate("session_clear_formats", this._sheet, u.r0, u.c0, u.r1, u.c1);
    }

    // -- formatting

    _format(r = this._r0, c = this._c0): CellFormat {
      return JSON.parse(E.session_cell_format(this._sheet, r, c)) as CellFormat;
    }
    /// Whether every cell carries `flag` in `session_cell_format`. Cells past
    /// the used bounds carry no style, so a range reaching past them is not
    /// uniformly anything.
    _all(flag: "b" | "i" | "st" | "u"): boolean {
      const b = usedBounds(this._sheet);
      if (this._r1 >= b.rows || this._c1 >= b.cols) return false;
      for (let r = this._r0; r <= this._r1; r += 1) {
        for (let c = this._c0; c <= this._c1; c += 1) if (!this._format(r, c)[flag]) return false;
      }
      return true;
    }
    /// Set a font flag through the toolbar's toggle, which sets the whole
    /// range one way and keeps every other property of each cell. A toggle
    /// sets "on" unless the range is already all on, so "off" over a mixed
    /// range is on-then-off — both halves inside the run's one undo step.
    _flag(
      fn: "session_toggle_bold" | "session_toggle_italic" | "session_toggle_strike" | "session_toggle_underline",
      flag: "b" | "i" | "st" | "u",
      on: boolean,
    ): true {
      this._bounded(fn);
      const all = flag === "b"
        ? E.session_range_bold(this._sheet, this._r0, this._c0, this._r1, this._c1)
        : this._all(flag);
      if (on && all) return true;
      if (!on && !all) this._style(fn);
      if (!on || !all) this._style(fn);
      return true;
    }
    SetBold(isBold: unknown): true { return this._flag("session_toggle_bold", "b", !!isBold); }
    SetItalic(isItalic: unknown): true { return this._flag("session_toggle_italic", "i", !!isItalic); }
    SetStrikeout(isStrikeout: unknown): true { return this._flag("session_toggle_strike", "st", !!isStrikeout); }
    SetUnderline(type: unknown): true {
      const t = type === true ? "single" : type === false ? "none" : String(type);
      if (t === "none") return this._flag("session_toggle_underline", "u", false);
      if (t === "single") return this._flag("session_toggle_underline", "u", true);
      throw new NotSupported(`ApiRange.SetUnderline("${t}")`);
    }
    SetFontName(sName: unknown): true { return this._style("session_set_font_name", String(sName)); }
    SetFontSize(nSize: unknown): true {
      const n = Number(nSize);
      if (!(n > 0 && n <= 409)) throw new MacroError("RangeError", `font size ${nSize} is outside 1–409`);
      return this._style("session_set_font_size", n);
    }
    SetFontColor(oColor: unknown): true { return this._style("session_set_font_color", hexOf(oColor, "SetFontColor"), -1, 0); }
    SetFillColor(oColor: unknown): true { return this._style("session_set_fill", hexOf(oColor, "SetFillColor"), -1, 0); }
    /// The top-left cell's fill, or the string `'No Fill'`.
    GetFillColor(): ApiColor | "No Fill" {
      const bg = this._format().bg;
      return (bg && colorFromHex(bg)) || "No Fill";
    }
    SetNumberFormat(sFormat: unknown): true { return this._style("session_set_number_format", String(sFormat ?? "")); }
    GetNumberFormat(): string { return this._format().nf ?? "General"; }
    SetAlignHorizontal(s: unknown): true {
      const v = String(s);
      if (!["left", "right", "center", "justify"].includes(v)) throw new MacroError("RangeError", `unknown horizontal alignment "${v}"`);
      return this._style("session_set_align", v);
    }
    SetAlignVertical(s: unknown): true {
      const v = String(s);
      if (!["center", "bottom", "top", "distributed", "justify"].includes(v)) throw new MacroError("RangeError", `unknown vertical alignment "${v}"`);
      return this._style("session_set_valign", v);
    }
    SetWrap(isWrap: unknown): true { return this._style("session_set_text_overflow", isWrap ? "wrap" : "overflow"); }
    GetWrapText(): boolean { return !!this._format().w; }
    /// ONLYOFFICE's `BordersIndex` and `LineStyle`, mapped to the line styles
    /// the editor's own border menu applies. A style the model has no exact
    /// counterpart for is refused rather than approximated.
    SetBorders(bordersIndex: unknown, lineStyle: unknown, oColor: unknown): true {
      const kinds: Record<string, string> = {
        Top: "top", Bottom: "bottom", Left: "left", Right: "right",
        InsideHorizontal: "horizontal", InsideVertical: "vertical",
        DiagonalDown: "diagdown", DiagonalUp: "diagup",
      };
      const styles: Record<string, string> = {
        Thin: "thin", Medium: "medium", Thick: "thick", Dashed: "dashed", Dotted: "dotted", Double: "double",
      };
      const kindKey = String(bordersIndex);
      const styleKey = String(lineStyle);
      const kind = Object.prototype.hasOwnProperty.call(kinds, kindKey) ? kinds[kindKey] : undefined;
      const style = Object.prototype.hasOwnProperty.call(styles, styleKey) ? styles[styleKey] : undefined;
      if (!kind || !style) throw new NotSupported(`ApiRange.SetBorders("${bordersIndex}", "${lineStyle}")`);
      return this._style("session_set_border", kind, style, hexOf(oColor, "SetBorders"));
    }

    // -- structure

    Merge(isAcross?: unknown): true {
      if (isAcross) {
        for (let r = this._r0; r <= this._r1; r += 1) mutate("session_merge_cells", this._sheet, r, this._c0, r, this._c1);
      } else {
        mutate("session_merge_cells", this._sheet, this._r0, this._c0, this._r1, this._c1);
      }
      return true;
    }
    UnMerge(): true {
      mutate("session_unmerge_cells", this._sheet, this._r0, this._c0, this._r1, this._c1);
      return true;
    }
    /// Width in ONLYOFFICE's unit: characters of the default font, one being
    /// 7 px, plus the 5 px cell padding Excel adds.
    SetColumnWidth(nWidth: unknown): void {
      const px = Math.max(0, Math.round(Number(nWidth) * 7) + 5);
      for (let c = this._c0; c <= this._c1; c += 1) mutate("session_set_col_width", this._sheet, c, px);
    }
    GetColumnWidth(): number { return Math.max(0, (E.session_col_width(this._sheet, this._c0) - 5) / 7); }
    /// Points, as ONLYOFFICE's reference says; the engine sizes in px at 96 dpi.
    SetRowHeight(nHeight: unknown): true {
      const px = Math.max(0, Math.round((Number(nHeight) * 96) / 72));
      for (let r = this._r0; r <= this._r1; r += 1) mutate("session_set_row_height", this._sheet, r, px);
      return true;
    }
    GetRowHeight(): number { return (E.session_row_height(this._sheet, this._r0) * 72) / 96; }
    /// "The specified range must span an entire column or row."
    SetHidden(isHidden: unknown): true {
      const sheet = this._sheet;
      if (this._c0 === 0 && this._c1 === MAX_COLS - 1) {
        mutate(isHidden ? "session_hide_rows" : "session_unhide_rows", sheet, this._r0, this._r1);
      } else if (this._r0 === 0 && this._r1 === MAX_ROWS - 1) {
        mutate(isHidden ? "session_hide_cols" : "session_unhide_cols", sheet, this._c0, this._c1);
      } else {
        throw new MacroError("RangeError", "ApiRange.SetHidden needs whole rows or whole columns");
      }
      return true;
    }
    GetHidden(): boolean {
      const sheet = this._sheet;
      if (this._r0 === 0 && this._r1 === MAX_ROWS - 1 && !(this._c0 === 0 && this._c1 === MAX_COLS - 1)) {
        return (JSON.parse(E.session_col_px(sheet, this._c0, 1)) as number[])[0] === 0;
      }
      return (JSON.parse(E.session_row_px(sheet, this._r0, 1)) as number[])[0] === 0;
    }

    /// The selection is the editor's, not the workbook's: recorded as a UI
    /// step applied after the batch, never as an edit.
    Select(): true {
      ctx.ui({ op: "select", sheet: this._sheet, r0: this._r0, c0: this._c0, r1: this._r1, c1: this._c1 });
      ctx.selection = { sheet: this._sheet, r0: this._r0, c0: this._c0, r1: this._r1, c1: this._c1, row: this._r0, col: this._c0 };
      return true;
    }
  }
  const newRange = (h: SheetHandle, r0: number, c0: number, r1: number, c1: number, kind?: RangeKind): ApiRange =>
    guarded(new ApiRange(h, r0, c0, r1, c1, kind), "ApiRange");

  // ---- ApiFreezePanes ------------------------------------------------------

  class ApiFreezePanes {
    _h: SheetHandle;
    constructor(h: SheetHandle) { this._h = h; }
    GetClassType(): string { return "freezePanes"; }
    /// "The range provided corresponds to the cells that will be frozen in the
    /// top- and left-most pane" — so its far corner is the last frozen cell.
    FreezeAt(frozenRange: unknown): void {
      const rg = typeof frozenRange === "string" ? newSheet(this._h).GetRange(frozenRange) : frozenRange;
      if (!rg || typeof rg !== "object" || !("_r1" in rg) || (rg as ApiRange)._r1 === undefined) {
        throw new MacroError("TypeError", "FreezeAt expects a range");
      }
      const range = rg as ApiRange;
      mutate("session_set_freeze", this._h.index, range._r1 + 1, range._c1 + 1);
    }
    FreezeColumns(count?: unknown): void {
      mutate("session_set_freeze", this._h.index, 0, intArg(count ?? 1, "count"));
    }
    FreezeRows(count?: unknown): void {
      mutate("session_set_freeze", this._h.index, intArg(count ?? 1, "count"), 0);
    }
    Unfreeze(): void { mutate("session_set_freeze", this._h.index, 0, 0); }
    GetLocation(): ApiRange | null {
      const f = JSON.parse(E.session_frozen(this._h.index)) as FrozenPanes;
      if (!f.rows && !f.cols) return null;
      return newRange(this._h, 0, 0, Math.max(0, f.rows - 1), Math.max(0, f.cols - 1));
    }
  }

  // ---- ApiWorksheet --------------------------------------------------------

  class ApiWorksheet {
    _h: SheetHandle;
    constructor(h: SheetHandle) { this._h = h; }
    get _index(): number {
      if (this._h.deleted) throw new MacroError("InvalidReference", "the worksheet was deleted");
      return this._h.index;
    }
    GetClassType(): string { return "worksheet"; }
    GetName(): string { return sheetNames()[this._index]; }
    get Name(): string { return this.GetName(); }
    SetName(sName: unknown): void { mutate("session_rename_sheet", this._index, String(sName)); }
    set Name(v: unknown) { this.SetName(v); }
    GetIndex(): number { return this._index; }
    get Index(): number { return this._index; }
    GetVisible(): boolean { return (JSON.parse(E.session_sheet_visibility()) as string[])[this._index] === "visible"; }
    SetVisible(isVisible: unknown): true {
      mutate("session_set_sheet_visibility", this._index, isVisible ? "visible" : "hidden");
      return true;
    }
    SetActive(): true {
      ctx.ui({ op: "activate", sheet: this._index });
      ctx.selection = { sheet: this._index, r0: 0, c0: 0, r1: 0, c1: 0, row: 0, col: 0 };
      return true;
    }
    Delete(): true {
      const i = this._index;
      mutate("session_delete_sheet", i);
      this._h.deleted = true;
      for (const h of handles) if (!h.deleted && h.index > i) h.index -= 1;
      return true;
    }

    /// `GetRange("A1:B2")`, `GetRange("A1", "C3")`, or ranges in place of
    /// either string.
    GetRange(range1: unknown, range2?: unknown): ApiRange | null {
      const one = (x: unknown): ApiRange | null => {
        if (x && typeof x === "object" && "_r0" in x && (x as ApiRange)._r0 !== undefined) return x as ApiRange;
        const p = parseRef(x);
        if (!p) return null;
        if (p.sheetName !== null) {
          const i = sheetNames().indexOf(p.sheetName);
          if (i < 0) return null;
          return newRange(sheetHandle(i), p.r0, p.c0, p.r1, p.c1);
        }
        return newRange(this._h, p.r0, p.c0, p.r1, p.c1);
      };
      const a = one(range1);
      if (!a) return null;
      if (range2 === undefined) return a;
      const b = one(range2);
      if (!b) return null;
      return newRange(a._h, Math.min(a._r0, b._r0), Math.min(a._c0, b._c0), Math.max(a._r1, b._r1), Math.max(a._c1, b._c1));
    }
    /// 0-based, as ONLYOFFICE's samples use it (column A is 0).
    GetRangeByNumber(nRow: unknown, nCol: unknown): ApiRange | null {
      const r = intArg(nRow, "nRow"), c = intArg(nCol, "nCol");
      if (r < 0 || c < 0 || r >= MAX_ROWS || c >= MAX_COLS) return null;
      return newRange(this._h, r, c, r, c);
    }
    /// A number is a 1-based row; a string is a row range like `"1:4"`.
    GetRows(value?: unknown): ApiRange | null {
      if (typeof value === "number") {
        const n = intArg(value, "GetRows(value)");
        if (n < 1 || n > MAX_ROWS) return null;
        return newRange(this._h, n - 1, 0, n - 1, MAX_COLS - 1, "rows");
      }
      if (value === undefined) return newRange(this._h, 0, 0, MAX_ROWS - 1, MAX_COLS - 1, "rows");
      const p = parseRef(value);
      if (!p) return null;
      return newRange(this._h, p.r0, 0, p.r1, MAX_COLS - 1, "rows");
    }
    /// Whole columns spanned by a reference such as `"A1:C1"` or `"A:C"`.
    GetCols(sRange?: unknown): ApiRange | null {
      if (sRange === undefined) return newRange(this._h, 0, 0, MAX_ROWS - 1, MAX_COLS - 1, "cols");
      const p = parseRef(sRange);
      if (!p) return null;
      return newRange(this._h, 0, p.c0, MAX_ROWS - 1, p.c1, "cols");
    }
    /// From A1 to the last used row and column — the shape ONLYOFFICE's own
    /// samples index into with `GetRangeByNumber(row, col)` from 0.
    GetUsedRange(): ApiRange {
      const b = usedBounds(this._index);
      return newRange(this._h, 0, 0, Math.max(0, b.rows - 1), Math.max(0, b.cols - 1));
    }
    GetSelection(): ApiRange {
      const s = ctx.selection;
      if (!s || s.sheet !== this._index) return newRange(this._h, 0, 0, 0, 0);
      return newRange(this._h, s.r0, s.c0, s.r1, s.c1);
    }
    get Selection(): ApiRange { return this.GetSelection(); }
    GetActiveCell(): ApiRange {
      const s = ctx.selection;
      if (!s || s.sheet !== this._index) return newRange(this._h, 0, 0, 0, 0);
      return newRange(this._h, s.row, s.col, s.row, s.col);
    }
    get ActiveCell(): ApiRange { return this.GetActiveCell(); }
    /// 0-based column, width in characters (one = 7 px) plus the 5 px padding
    /// unless `bWithoutPaddings`.
    SetColumnWidth(nColumn: unknown, nWidth: unknown, bWithoutPaddings?: unknown): true {
      const c = intArg(nColumn, "nColumn");
      const px = Math.max(0, Math.round(Number(nWidth) * 7) + (bWithoutPaddings ? 0 : 5));
      mutate("session_set_col_width", this._index, c, px);
      return true;
    }
    /// 0-based row, height in points.
    SetRowHeight(nRow: unknown, nHeight: unknown): true {
      const r = intArg(nRow, "nRow");
      mutate("session_set_row_height", this._index, r, Math.max(0, Math.round((Number(nHeight) * 96) / 72)));
      return true;
    }
    SetDisplayGridlines(isDisplayed: unknown): true {
      mutate("session_set_gridlines_hidden", this._index, !isDisplayed);
      return true;
    }
    GetFreezePanes(): ApiFreezePanes { return guarded(new ApiFreezePanes(this._h), "ApiFreezePanes"); }
  }
  const newSheet = (h: SheetHandle): ApiWorksheet => guarded(new ApiWorksheet(h), "ApiWorksheet");

  // ---- Api -----------------------------------------------------------------

  const activeIndex = (): number => ctx.selection?.sheet ?? 0;

  class ApiRoot {
    GetActiveSheet(): ApiWorksheet { return newSheet(sheetHandle(activeIndex())); }
    get ActiveSheet(): ApiWorksheet { return this.GetActiveSheet(); }
    GetSheets(): ApiWorksheet[] { return sheetNames().map((_, i) => newSheet(sheetHandle(i))); }
    get Sheets(): ApiWorksheet[] { return this.GetSheets(); }
    /// A name or a 0-based index; `null` when there is no such sheet.
    GetSheet(nameOrIndex: unknown): ApiWorksheet | null {
      const names = sheetNames();
      const i = typeof nameOrIndex === "number" ? nameOrIndex : names.indexOf(String(nameOrIndex));
      if (!Number.isInteger(i) || i < 0 || i >= names.length) return null;
      return newSheet(sheetHandle(i));
    }
    /// "The new worksheet becomes the active sheet."
    AddSheet(sName?: unknown): ApiWorksheet {
      const i = mutate("session_add_sheet");
      if (sName !== undefined && sName !== null && String(sName) !== sheetNames()[i]) {
        mutate("session_rename_sheet", i, String(sName));
      }
      ctx.ui({ op: "activate", sheet: i });
      ctx.selection = { sheet: i, r0: 0, c0: 0, r1: 0, c1: 0, row: 0, col: 0 };
      return newSheet(sheetHandle(i));
    }
    GetRange(sRange: unknown): ApiRange | null { return this.GetActiveSheet().GetRange(sRange); }
    GetSelection(): ApiRange { return this.GetActiveSheet().GetSelection(); }
    get Selection(): ApiRange { return this.GetSelection(); }
    CreateColorFromRGB(r: unknown, g: unknown, b: unknown): ApiColor { return newColor(Number(r), Number(g), Number(b)); }
    RGB(r: unknown, g: unknown, b: unknown): ApiColor { return newColor(Number(r), Number(g), Number(b)); }
    HexColor(hexString: unknown): ApiColor {
      const c = colorFromHex(hexString);
      if (!c) throw new MacroError("TypeError", `"${hexString}" is not a hex colour`);
      return c;
    }
    RecalculateAllFormulas(): true {
      mutate("session_recalculate");
      return true;
    }
  }

  return guarded(new ApiRoot(), "Api");
}

/// The engine calls a recorded operation may name. The main thread replays
/// only these: an operation list is data from a sandbox, and a name outside
/// this set is refused rather than looked up on the engine.
export const REPLAYABLE: Set<string> = new Set([
  "session_set_cell",
  "session_clear_range",
  "session_clear_contents",
  "session_clear_formats",
  "session_toggle_bold",
  "session_toggle_italic",
  "session_toggle_strike",
  "session_toggle_underline",
  "session_set_font_name",
  "session_set_font_size",
  "session_set_font_color",
  "session_set_fill",
  "session_set_number_format",
  "session_set_align",
  "session_set_valign",
  "session_set_text_overflow",
  "session_set_border",
  "session_merge_cells",
  "session_unmerge_cells",
  "session_set_col_width",
  "session_set_row_height",
  "session_hide_rows",
  "session_unhide_rows",
  "session_hide_cols",
  "session_unhide_cols",
  "session_set_freeze",
  "session_rename_sheet",
  "session_set_sheet_visibility",
  "session_delete_sheet",
  "session_add_sheet",
  "session_set_gridlines_hidden",
  "session_recalculate",
]);
