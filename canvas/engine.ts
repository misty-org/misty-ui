// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The canvas without its editor: what the app needs to read, write and export a canvas document
// that nobody has open.
export { resolveArrow } from "./board/connectors";
export { addShape, boardsRoot, createBoard, deleteShape, getBoardMap, readShapes, updateShape, type Shape, type ShapeType } from "./board/model";
export { alignMoves } from "./board/ops";
export { canvasExtensions } from "./editor/editor/extensions";
export { resolveAsset } from "./editor/lib/assets";
