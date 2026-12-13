// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Chart selection and the chart panel.
//
// Split out of the single `editor.js` under `MNT-005`. The shared state
// stays in `editor.js` and is imported here as a live binding: every
// function below only *reads* it, which is what made the move safe to do
// without touching a single body.

import { currentScope, elementOf } from "./scope";
import {
  activePanel,
  buildChartPanel,
  chartDrag,
  chartFrames,
  draw,
  errText,
  invalidateGrowth,
  panelChart,
  state,
  status,
  statusError,
  wasm,
} from "./editor.core";

export interface ChartFrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
  index?: number;
}

export function chartHandlePoints(f: ChartFrameRect): [number, number][] {
  const mx = f.x + f.w / 2, my = f.y + f.h / 2;
  return [
    [f.x, f.y], [f.x + f.w, f.y], [f.x, f.y + f.h], [f.x + f.w, f.y + f.h],
    [mx, f.y], [mx, f.y + f.h], [f.x, my], [f.x + f.w, my],
  ];
}

export function chartDragRect(): ChartFrameRect | null {
  const drag = chartDrag;
  if (!drag) return null;
  const f = chartFrames.find((x) => x.index === drag.index);
  if (!f) return null;
  const dx = drag.px - drag.x0, dy = drag.py - drag.y0;
  if (drag.handle === null) return { x: f.x + dx, y: f.y + dy, w: f.w, h: f.h };
  // Which edges the grabbed handle moves. A mid-edge handle moves one.
  const [hx, hy] = chartHandlePoints(f)[drag.handle];
  const left = Math.abs(hx - f.x) < 1, right = Math.abs(hx - (f.x + f.w)) < 1;
  const top = Math.abs(hy - f.y) < 1, bottom = Math.abs(hy - (f.y + f.h)) < 1;
  let { x, y, w, h } = f;
  if (left) { x += dx; w -= dx; }
  if (right) { w += dx; }
  if (top) { y += dy; h -= dy; }
  if (bottom) { h += dy; }
  return { x, y, w: Math.max(24, w), h: Math.max(24, h) };
}

export function chartAt(row: number, col: number): unknown {
  try { return JSON.parse(wasm.session_chart_at(state.sheet, row, col)); } catch { return null; }
}

export interface ChartSeriesDef {
  name: string;
  categories: string | null;
  values: string;
}

export interface ChartDef {
  imported?: boolean;
  kind: string;
  title: string;
  xTitle: string;
  yTitle: string;
  legend: string | null;
  series: ChartSeriesDef[];
  [key: string]: unknown;
}

export function currentChart(): ChartDef | null {
  if (!panelChart) return null;
  try {
    const defs = JSON.parse(wasm.session_chart_defs(panelChart.sheet)) as ChartDef[];
    return defs[panelChart.index] || null;
  } catch { return null; }
}

export function applyChart(c: unknown): void {
  if (!panelChart) return;
  try {
    const dropped = wasm.session_set_chart(panelChart.sheet, panelChart.index, JSON.stringify(c));
    if (status) {
      status.textContent = dropped
        ? "chart updated — Excel's own chart definition was replaced"
        : "chart updated";
    }
  } catch (e) { statusError(errText(e)); }
  invalidateGrowth();
  draw();
  refreshChartPanel();
}

export function refreshChartPanel(): void {
  if (activePanel !== "chart") return;
  const body = elementOf(currentScope(), "side-panel-body");
  if (!body) return;
  body.textContent = "";
  buildChartPanel(body);
}
