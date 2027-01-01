// SPDX-License-Identifier: Apache-2.0

import { currentScope, defineSlice, type DocsScope } from "./scope";
import { setDocsUi } from "./docsUiStore";

export interface ZoomState {
  mode: string;
  factor: number;
}

export interface ViewZoomDeps {
  stepZoom(direction: number): unknown;
  setZoom(factor: number): unknown;
  setZoomMode(mode: "fit-width" | "fit-page"): unknown;
  zoomState(): ZoomState;
  root?: Pick<ParentNode, "querySelectorAll">;
}

export function zoomActionActive(action: string | undefined, { mode, factor }: ZoomState): boolean {
  if (action === "fit-width" || action === "fit-page") return mode === action;
  if (action === "actual") return mode === "custom" && Math.abs(factor - 1) < 1e-6;
  return false;
}

export const FIT_ON_OPEN_FLOOR = 0.5;

export function openingZoomMode(fitFactor: number, current: ZoomState): string {
  const untouched = current.mode === "custom" && Math.abs(current.factor - 1) < 1e-6;
  if (!untouched) return current.mode;
  return fitFactor < 0.995 && fitFactor >= FIT_ON_OPEN_FLOOR ? "fit-width" : "custom";
}

const VIEW_ZOOM_BUTTONS = Object.freeze(["viewZoomOut", "viewZoomIn", "viewFitWidth", "viewFitPage", "viewZoomActual"]);

export function createViewZoom({ zoomState }: ViewZoomDeps) {
  const scope = currentScope();
  return {
    setEnabled(_on: boolean) {},
    reflect() {
      const state = zoomState();
      setDocsUi({ zoomPct: Math.round((state.factor || 1) * 100), zoomMode: state.mode || "custom" }, scope);
    },
  };
}

export const ZOOM_STEPS = Object.freeze([0.5, 0.75, 0.9, 1, 1.25, 1.5, 2, 3]);

export function nextZoomStep(current: number, direction: number, clamp: (z: number) => number): number {
  return direction > 0
    ? ZOOM_STEPS.find((s) => s > current + 1e-6) ?? clamp(current + 0.1)
    : [...ZOOM_STEPS].reverse().find((s) => s < current - 1e-6) ?? clamp(current - 0.1);
}

export function fitZoomFactor(
  mode: string,
  page: { widthTwip: number; heightTwip: number },
  viewport: { width: number; height: number },
  { dpi, twipsPerInch }: { dpi: number; twipsPerInch: number },
): number {
  const fitW = Math.max(120, viewport.width - 64) / ((page.widthTwip / twipsPerInch) * dpi);
  if (mode !== "fit-page") return fitW;
  const fitH = Math.max(120, viewport.height - 48) / ((page.heightTwip / twipsPerInch) * dpi);
  return Math.min(fitW, fitH);
}

export function fitPageIndex(viewIndex: number, engineCount: number): number {
  const last = Math.max(0, Math.floor(engineCount) - 1);
  if (!Number.isFinite(viewIndex) || viewIndex < 0) return 0;
  return Math.min(Math.floor(viewIndex), last);
}

export function parseZoomInput(raw: unknown): { mode?: "fit-width" | "fit-page"; factor?: number } {
  const text = String(raw ?? "").trim().toLowerCase();
  if (text.startsWith("fit w") || text === "width") return { mode: "fit-width" };
  if (text.startsWith("fit p") || text === "page") return { mode: "fit-page" };
  const percent = parseFloat(text.replace("%", ""));
  return Number.isFinite(percent) && percent > 0 ? { factor: percent / 100 } : {};
}

export function reflectZoomMenu(menu: Element | null, { mode, factor }: ZoomState, scope: DocsScope = currentScope()): void {
  zoomMenuSlice.set(scope, { mode, factor });
}

export const zoomMenuSlice = defineSlice("zoomMenu", () => ({ mode: "", factor: Number.NaN }));
