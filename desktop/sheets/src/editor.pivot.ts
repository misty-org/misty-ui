// SPDX-License-Identifier: Apache-2.0

// PivotTable data helpers & refresh bridge — panel rendered in React via `SheetsSidePanel.tsx`.

import {
  PIVOT_AREAS,
  activePanel,
  draw,
  errText,
  invalidateGrowth,
  panelPivot,
  state,
  status,
  statusError,
  wasm,
} from "./editor.core";
import { setSheetsUi } from "./sheetsUiStore";

export type PivotAreaKey = "filters" | "cols" | "rows" | "values";

export interface PivotFieldEntry {
  field: number;
  sort?: string;
  subtotal?: boolean;
  aggregate?: string;
  name?: string;
  numberFormat?: string | null;
  selected?: string[];
}

export interface PivotDefinition {
  name: string;
  sourceSheet: number;
  source: [number, number, number, number];
  imported?: boolean;
  style?: string;
  rowGrandTotals?: boolean;
  colGrandTotals?: boolean;
  fields: string[];
  filters: PivotFieldEntry[];
  cols: PivotFieldEntry[];
  rows: PivotFieldEntry[];
  values: PivotFieldEntry[];
  [key: string]: unknown;
}

export interface PivotHit {
  index: number;
  name: string;
}

export interface PivotDropPayload {
  from: "fields" | PivotAreaKey;
  field: number;
  index: number;
}

export function pivotBlocks(row: number, col: number): string {
  try { return wasm.session_pivot_blocks(state.sheet, row, col); } catch { return ""; }
}

export function pivotAt(row: number, col: number): PivotHit | null {
  try {
    return JSON.parse(wasm.session_pivot_at(state.sheet, row, col)) as PivotHit | null;
  } catch { return null; }
}

export function currentPivot(): PivotDefinition | null {
  if (!panelPivot) return null;
  try {
    const all = JSON.parse(wasm.session_pivots(panelPivot.sheet)) as PivotDefinition[];
    return all[panelPivot.index] || null;
  } catch { return null; }
}

export function applyPivot(p: PivotDefinition): void {
  if (!panelPivot) return;
  try {
    wasm.session_set_pivot(panelPivot.sheet, panelPivot.index, JSON.stringify(p));
    status.textContent = p.values.length ? "pivot refreshed" : "add a field to Values";
  } catch (e) {
    statusError(errText(e));
  }
  invalidateGrowth();
  draw();
  refreshPivotPanel();
}

export function refreshPivotPanel(): void {
  if (activePanel !== "pivot") return;
  setSheetsUi((s) => ({ panelTick: s.panelTick + 1 }));
}

export function pivotPlacement(p: PivotDefinition, field: number): PivotAreaKey | null {
  for (const [key] of PIVOT_AREAS) {
    const areaKey = key as PivotAreaKey;
    if (p[areaKey].some((f) => f.field === field)) return areaKey;
  }
  return null;
}

export function pivotFieldIsNumeric(_p: PivotDefinition, field: number): boolean {
  if (!panelPivot) return false;
  let items: string[] = [];
  try {
    items = JSON.parse(wasm.session_pivot_items(panelPivot.sheet, panelPivot.index, field)) as string[];
  } catch { return false; }
  if (!items.length) return false;
  return items.every((v) => v === "(blank)" || (v.trim() !== "" && !Number.isNaN(Number(v))));
}

export function pivotItemsFor(field: number): string[] {
  if (!panelPivot) return [];
  try {
    return JSON.parse(wasm.session_pivot_items(panelPivot.sheet, panelPivot.index, field)) as string[];
  } catch {
    return [];
  }
}

export function pivotAddField(p: PivotDefinition, field: number, area?: PivotAreaKey): void {
  const target: PivotAreaKey = area ?? (pivotFieldIsNumeric(p, field) ? "values" : "rows");
  if (target !== "values" && p[target].some((f) => f.field === field)) return;
  if (target === "values") {
    p.values.push({ field, aggregate: pivotFieldIsNumeric(p, field) ? "sum" : "count" });
  } else {
    p[target].push({ field, sort: "asc", subtotal: false });
  }
  applyPivot(p);
}

export const pivotAdd = pivotAddField;

export function refreshPivotHere(): void {
  const hit = pivotAt(state.sel.row, state.sel.col);
  const target = hit ? { sheet: state.sheet, index: hit.index } : panelPivot;
  if (!target) { status.textContent = "select a cell inside a PivotTable first"; return; }
  try {
    wasm.session_refresh_pivot(target.sheet, target.index);
    status.textContent = "pivot refreshed";
  } catch (e) { statusError(errText(e)); }
  invalidateGrowth();
  draw();
  refreshPivotPanel();
}

export function refreshAllPivots(): void {
  let count = 0;
  try { count = (JSON.parse(wasm.session_sheet_names()) as string[]).length; } catch {}
  let refreshed = 0;
  for (let s = 0; s < count; s++) {
    let pivots: PivotDefinition[] = [];
    try { pivots = JSON.parse(wasm.session_pivots(s)) as PivotDefinition[]; } catch {}
    for (let i = 0; i < pivots.length; i++) {
      try { wasm.session_refresh_pivot(s, i); refreshed += 1; } catch {}
    }
  }
  invalidateGrowth();
  draw();
  refreshPivotPanel();
  status.textContent = refreshed ? `refreshed ${refreshed} pivot table${refreshed === 1 ? "" : "s"}` : "no pivot tables to refresh";
}

export function pivotRemoveField(p: PivotDefinition, field: number): void {
  for (const [key] of PIVOT_AREAS) {
    const k = key as PivotAreaKey;
    p[k] = p[k].filter((f) => f.field !== field);
  }
  applyPivot(p);
}
