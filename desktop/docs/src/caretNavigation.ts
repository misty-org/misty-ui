// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";

const VERTICAL = new Set<string>(["up", "down", "pageUp", "pageDown"]);

export interface ModelPosition {
  node: string;
  offset: number;
}

export interface ModelSelection {
  anchor: ModelPosition;
  focus: ModelPosition;
}

export interface VerticalGoal {
  columnFor(dir: string, focus: ModelPosition, measure: () => number | null | undefined): number | null;
  keep(x: number | null | undefined, landed: ModelPosition): void;
  clear(): void;
}

export interface PositionRect {
  page: number;
  y: number;
  height?: number;
}

export interface ProbeRect {
  left: number;
  top: number;
  bottom: number;
}

export interface VerticalMoveIo {
  caretRect(): ProbeRect | null;
  resolveAt(x: number, y: number): ModelPosition | null;
  positionRect(pos: ModelPosition): PositionRect | null;
}

export function createVerticalGoal(): VerticalGoal {
  let goal: { x: number; node: string; offset: number } | null = null;
  return {
    columnFor(dir, focus, measure) {
      if (!VERTICAL.has(dir)) return null;
      if (goal !== null && goal.node === focus.node && goal.offset === focus.offset) return goal.x;
      return measure() ?? null;
    },
    keep(x, landed) {
      goal = x === null || x === undefined ? null : { x, node: landed.node, offset: landed.offset };
    },
    clear() {
      goal = null;
    },
  };
}

export function sameModelPosition(left: ModelPosition, right: ModelPosition): boolean {
  return left.node === right.node && left.offset === right.offset;
}

export function selectionMatchesRange(current: ModelSelection, start: ModelPosition, end: ModelPosition): boolean {
  return (
    (sameModelPosition(current.anchor, start) && sameModelPosition(current.focus, end)) ||
    (sameModelPosition(current.anchor, end) && sameModelPosition(current.focus, start))
  );
}

export function orderedSelectionEnds(
  selection: ModelSelection,
  engine: Pick<WasmDocument, "selectionEdge">,
): [ModelPosition, ModelPosition] {
  const { anchor, focus } = selection;
  if (anchor.node === focus.node) {
    const forward = anchor.offset <= focus.offset;
    return forward ? [{ ...anchor }, { ...focus }] : [{ ...focus }, { ...anchor }];
  }
  const s = engine.selectionEdge(anchor.node, anchor.offset, focus.node, focus.offset, false);
  const e = engine.selectionEdge(anchor.node, anchor.offset, focus.node, focus.offset, true);
  const ends: [ModelPosition, ModelPosition] = [
    { node: s.node, offset: s.offset },
    { node: e.node, offset: e.offset },
  ];
  s.free();
  e.free();
  return ends;
}

export const VERTICAL_PROBE_STEPS = [0.75, 1.25, 1.75, 2.5, 3.5, 5, 7, 10, 14, 20];

export function verticalProbePoints(rect: ProbeRect, direction: string, steps: number[] = VERTICAL_PROBE_STEPS): { x: number; y: number }[] {
  const height = Math.max(8, rect.bottom - rect.top);
  return steps.map((step) => ({
    x: rect.left,
    y: direction === "up" ? rect.top - height * step : rect.bottom + height * step,
  }));
}

export function movedVertically(origin: PositionRect | null | undefined, target: PositionRect | null | undefined, direction: string): boolean {
  if (!origin || !target) return false;
  if (target.page !== origin.page) {
    return direction === "up" ? target.page < origin.page : target.page > origin.page;
  }
  return direction === "up" ? target.y < origin.y : target.y > origin.y;
}

export function recoverVerticalMove(direction: string, from: ModelPosition, engineResult: ModelPosition, io: VerticalMoveIo): ModelPosition {
  const origin = io.positionRect(from);
  const target = io.positionRect(engineResult);
  if (movedVertically(origin, target, direction)) return engineResult;
  const level = origin && target && target.page === origin.page && target.y === origin.y;
  const moved = engineResult.node !== from.node || engineResult.offset !== from.offset;
  if (level && moved && origin!.height === 0) return engineResult;
  return probeVerticalNeighbour(direction, from, io) ?? engineResult;
}

export function probeVerticalNeighbour(direction: string, from: ModelPosition, io: VerticalMoveIo): ModelPosition | null {
  const rect = io.caretRect();
  if (!rect) return null;
  const origin = io.positionRect(from);
  if (!origin) return null;
  for (const point of verticalProbePoints(rect, direction)) {
    const candidate = io.resolveAt(point.x, point.y);
    if (!candidate) continue;
    if (candidate.node === from.node && candidate.offset === from.offset) continue;
    if (movedVertically(origin, io.positionRect(candidate), direction)) return candidate;
  }
  return null;
}

const RTL_STRONG = /[֐-ࣿיִ-﷿ﹰ-﻿]/u;
const LTR_STRONG = /\p{L}/u;

export function strongDirection(ch: string | null | undefined): "rtl" | "ltr" | null {
  if (!ch) return null;
  if (RTL_STRONG.test(ch)) return "rtl";
  return LTR_STRONG.test(ch) ? "ltr" : null;
}

export function charsAroundByteOffset(text: string, offset: number): { before: string; after: string } {
  let bytes = 0;
  let before = "";
  for (const ch of text) {
    if (bytes >= offset) return { before, after: ch };
    before = ch;
    const cp = ch.codePointAt(0) ?? 0;
    bytes += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
  }
  return { before, after: "" };
}

export function caretInRtl({ before, after, baseRtl = false }: { before: string; after: string; baseRtl?: boolean }): boolean {
  const b = strongDirection(before);
  const a = strongDirection(after);
  if (a && b) return a === b ? a === "rtl" : baseRtl;
  if (a || b) return (a ?? b) === "rtl";
  return baseRtl;
}

const VISUAL_SWAP: Readonly<Record<string, string>> = Object.freeze({ left: "right", right: "left", wordLeft: "wordRight", wordRight: "wordLeft" });

export function visualDirection(dir: string, rtl: boolean): string {
  return rtl && Object.hasOwn(VISUAL_SWAP, dir) ? VISUAL_SWAP[dir] : dir;
}
