// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Insert ▸ Shapes, as Word draws it: a popover gallery of icon cells under
// category headings, arrow keys walking the grid, the shape's name on every
// cell as its tooltip AND its accessible name.
//
// The catalogue is `shape_catalogue.mjs`; this is the DOM and the keyboard. A
// gallery rather than 22 inline ribbon buttons, because the ribbon has to fit
// 1280px and because Word, ONLYOFFICE and LibreOffice all put shapes behind one
// trigger — a row of 22 buttons is not a smaller version of a gallery, it is a
// different and worse control.
//
// Cost: O(presets) to render, a fixed 22, once per open.
import { SHAPE_GROUPS, shapePreviewShape } from "./shape_catalogue";
import type { ShapePreset } from "./shape_catalogue";
import type { ReactElement } from "react";
import { Fragment, jsx } from "react/jsx-runtime";

/** One preset's preview, as a real SVG node built from the catalogue outline.
 *  Never `innerHTML`: a preview built by string concatenation is an injection
 *  site that happens to be safe today. */
function previewFor(shape: ShapePreset): ReactElement {
  const spec = shapePreviewShape(shape.outline, 20);
  return jsx("svg", {
    viewBox: "0 0 20 20",
    className: "shape-cell-preview",
    "aria-hidden": "true",
    focusable: "false",
    children: jsx(spec.tag, Object.fromEntries(Object.entries(spec.attrs).map(([name, value]) => [name, String(value)]))),
  });
}

export interface ShapeGalleryIo {
  t: (key: string) => string;
  onPick: (token: string) => void;
}

/**
 * The whole catalogue, as the gallery's content: each group's heading over its
 * grid of cells, in keyboard order.
 *
 * @param {{t: (key: string) => string, onPick: (token: string) => void}} io
 * @returns the popover's content
 */
export function renderShapeGallery(io: ShapeGalleryIo): ReactElement {
  const parts: ReactElement[] = [];
  for (const group of SHAPE_GROUPS) {
    parts.push(jsx("div", { className: "menu-heading shape-group-heading", id: `shapeGroup-${group.id}`, children: io.t(group.key) }, `${group.id}:heading`));
    const cells = group.shapes.map((shape) => {
      const label = io.t(shape.key);
      // Word shows the name as a tooltip on a picture-only cell. A tooltip is
      // not an accessible name, so the cell carries both — and the name is
      // localised, which is why it is a key rather than the OOXML token.
      return jsx(
        "button",
        {
          type: "button",
          className: "shape-cell",
          role: "menuitem",
          "data-shape-geometry": shape.token,
          title: label,
          "aria-label": label,
          onClick: () => io.onPick(shape.token),
          children: previewFor(shape),
        },
        shape.token,
      );
    });
    parts.push(jsx("div", { className: "shape-grid", role: "group", "aria-labelledby": `shapeGroup-${group.id}`, children: cells }, `${group.id}:grid`));
  }
  return jsx(Fragment, { children: parts });
}

/**
 * The cell the arrow keys move to.
 *
 * A gallery is a GRID, so Left/Right walk the flat order (which crosses a
 * category boundary the way Word's does) and Up/Down move by a row within the
 * current grid, falling into the neighbouring category when there is no row
 * above or below. Home/End go to the ends. Returns the new index, or -1 when
 * the key is not one this control owns.
 *
 * Pure arithmetic over the cell list, so `tests/shape_gallery.test.mjs` can
 * assert the whole walk without a browser.
 *
 * O(cells) worst case, a fixed 22.
 *
 * @param {string} key the `KeyboardEvent.key`
 * @param {number} index the focused cell
 * @param {number[]} rowStarts the flat index each grid row begins at
 * @param {number} count how many cells there are
 */
export function nextGalleryIndex(key: string, index: number, rowStarts: number[], count: number): number {
  if (count === 0) return -1;
  const at = index < 0 ? 0 : index;
  switch (key) {
    case "ArrowRight":
      return (at + 1) % count;
    case "ArrowLeft":
      return (at - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    case "ArrowDown":
    case "ArrowUp": {
      // The row this cell is in, and its column within it.
      let row = 0;
      for (let i = 0; i < rowStarts.length; i += 1) if (rowStarts[i] <= at) row = i;
      const column = at - rowStarts[row];
      const target = key === "ArrowDown" ? row + 1 : row - 1;
      if (target < 0 || target >= rowStarts.length) return at;
      const start = rowStarts[target];
      const end = target + 1 < rowStarts.length ? rowStarts[target + 1] : count;
      return Math.min(start + column, end - 1);
    }
    default:
      return -1;
  }
}

/**
 * Where each visual row of the gallery starts, given the cells and the columns
 * each category grid lays out. A category with seven shapes and four columns
 * contributes two rows.
 *
 * O(groups).
 */
export function galleryRowStarts(columns: number): number[] {
  const starts: number[] = [];
  let flat = 0;
  for (const group of SHAPE_GROUPS) {
    for (let taken = 0; taken < group.shapes.length; taken += columns) {
      starts.push(flat + taken);
    }
    flat += group.shapes.length;
  }
  return starts;
}
