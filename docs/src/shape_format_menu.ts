// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Word's Shape Fill and Shape Outline menus — the two live controls its Shape
// Format tab is built around.
//
// Out of `main.js` with the drawing work, to pay for it under the line ratchet.
// It is the same 50 lines it always was; what it gains is an `io` seam, so the
// swatch helpers, the palette and the selected shape's own format are supplied
// rather than reached for:
//
//   `format()`       the selected shape's `{fill, outline, outlineWidthEmu}`
//   `colors()`       the standard palette
//   `weights()`      Word's outline weights, in points
//   `emuPerPoint`
//
// Cost: O(colors + weights), a fixed ~30 nodes, once per open.

import { commit, defineSlice, type DocsScope } from "./scope";

export interface ShapeMenuFormat {
  fill?: string | null;
  outline?: string | null;
  outlineWidthEmu?: number | null;
}

export interface ShapeMenuIo {
  scope: DocsScope;
  format: () => ShapeMenuFormat;
  colors: () => readonly string[];
  weights: () => readonly number[];
  emuPerPoint: number;
}

/** One swatch of a shape menu's palette. */
export interface ShapeMenuSwatch {
  hex: string;
  label: string;
  active: boolean;
}

/** One outline weight row. */
export interface ShapeMenuWeight {
  points: number;
  emu: number;
  active: boolean;
}

/** What one shape color menu shows, or null before it first opens. */
export interface ShapeMenuView {
  noneLabel: string;
  swatches: readonly ShapeMenuSwatch[];
  weights: readonly ShapeMenuWeight[] | null;
}

/** The Shape Fill and Shape Outline menus' contents (`ui/ShapeMenuContents.tsx`). */
export const shapeMenuSlice = defineSlice("shapeMenu", () => ({
  fill: null as ShapeMenuView | null,
  outline: null as ShapeMenuView | null,
}));

/** Renders a shape color menu: the reset row Word leads with ("No fill" /
 *  "No outline"), the standard palette, and — for the outline — its weights. */
export function renderShapeMenu(kind: string, io: ShapeMenuIo): void {
  const format = io.format();
  const active = (kind === "fill" ? format.fill : format.outline)?.toLowerCase() ?? null;
  const swatches = io.colors().map((hex) => ({ hex, label: hex.toUpperCase(), active: hex.toLowerCase() === active }));
  let weights: ShapeMenuWeight[] | null = null;
  if (kind === "outline") {
    const current = format.outlineWidthEmu ?? null;
    weights = io.weights().map((points) => {
      const emu = Math.round(points * io.emuPerPoint);
      return { points, emu, active: current === emu };
    });
  }
  const view: ShapeMenuView = { noneLabel: kind === "fill" ? "No fill" : "No outline", swatches, weights };
  commit(() => shapeMenuSlice.set(io.scope, kind === "fill" ? { fill: view } : { outline: view }));
}
