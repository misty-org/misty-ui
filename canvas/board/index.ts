// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// @misty/canvas/board: collaborative whiteboard block backed by Yjs.
// Y.Doc layout: docs/15-BUILD-CONTRACT.md §4 (`boards` root): shapes Y.Map<shapeId, Y.Map>, order Y.Array<shapeId>.
export { BoardBlock } from "./BoardBlock";
export { createBoard, readShapes, getBoardMap } from "./model";
export type { BoardPreset, Shape, ShapeType } from "./model";
export { resolveArrow } from "./connectors";
export type { Anchor } from "./connectors";
