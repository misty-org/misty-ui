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
import { SHAPE_GROUPS } from "./shape_catalogue";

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
