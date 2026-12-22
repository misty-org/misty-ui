// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// @misty/canvas/sheet: the Spreadsheet block (ADR-080). Loaded lazily by the editor; nothing here
// is in the initial bundle.

export { loadSheetEngine, type SheetEngine, type Shown } from "./engine/engine";
export { createSheetBlock } from "./model";
export { SheetBlock, type SheetChartView } from "./SheetBlock";
// SHEET-06: what the linked chart block (4h) and "Open as spreadsheet" (8a) need.
export { readSheets, blockMap } from "./model";
export { createSheetFrom, syncLinked, linkedEdits, LINK_ORIGIN, type LinkedDb } from "./link";
