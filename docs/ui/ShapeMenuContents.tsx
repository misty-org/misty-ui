// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { CSSProperties } from "react";
import { shapeMenuSlice } from "../src/shape_format_menu";
import { useSlice } from "../src/scope";

/** What the Shape Fill or Shape Outline menu holds, from `shapeMenuSlice` (`shape_format_menu.ts`): the reset row,
 *  the standard palette and, for the outline, its weights. Empty until the menu first opens. */
export function ShapeMenuContents({ kind }: { kind: "fill" | "outline" }) {
  const view = useSlice(shapeMenuSlice, (state) => state[kind]);
  if (!view) return null;
  return (
    <>
      <button type="button" className="color-row-action" data-shape-none="1">
        <span className="color-chip color-chip-none" />
        <span>{view.noneLabel}</span>
      </button>
      <div className="menu-heading">Standard colors</div>
      <div className="swatch-grid" role="group">
        {view.swatches.map((swatch) => (
          <button
            key={swatch.hex}
            type="button"
            className={["swatch-cell", swatch.active ? "is-active" : "", swatch.hex.toLowerCase() === "#ffffff" ? "is-light" : ""].filter(Boolean).join(" ")}
            style={{ "--sw": swatch.hex } as CSSProperties}
            title={swatch.label}
            aria-label={swatch.label}
            data-shape-color={swatch.hex}
          />
        ))}
      </div>
      {view.weights ? (
        <>
          <div className="menu-heading">Weight</div>
          <div className="shape-weight-list">
            {view.weights.map((weight) => (
              <button key={weight.emu} type="button" className={`color-row-action shape-weight${weight.active ? " is-active" : ""}`} data-shape-weight={String(weight.emu)}>
                <span className="shape-weight-rule" style={{ "--w": `${Math.max(1, weight.points)}px` } as CSSProperties} aria-hidden="true" />
                <span>{weight.points} pt</span>
              </button>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
