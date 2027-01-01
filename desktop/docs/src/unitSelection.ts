// SPDX-License-Identifier: Apache-2.0

export const MULTI_CLICK_MS = 500;
export const MULTI_CLICK_PX = 4;

export type SelectionUnit = "word" | "paragraph";

export interface UnitPoint {
  node: string;
  offset: number;
}

export interface UnitRange {
  start: UnitPoint;
  end: UnitPoint;
}

export interface UnitSelectionDoc {
  paragraphLength(node: string): number;
  wordAt(node: string, offset: number): ArrayLike<number> | null | undefined;
  selectionEdge(
    startNode: string,
    startOffset: number,
    endNode: string,
    endOffset: number,
    towardEnd: boolean,
  ): { node: string; offset: number; free?(): void };
}

export interface ClickCounter {
  press(x: number, y: number, time: number): number;
  settle(detail: number): void;
}

export function createClickCounter(): ClickCounter {
  let last: { x: number; y: number; time: number; count: number } | null = null;
  return {
    press(x, y, time) {
      const near = last && time - last.time <= MULTI_CLICK_MS && Math.hypot(x - last.x, y - last.y) <= MULTI_CLICK_PX;
      const count = near ? (last!.count % 3) + 1 : 1;
      last = { x, y, time, count };
      return count;
    },
    settle(detail) {
      if (last && Number.isInteger(detail) && detail > 0) last.count = ((detail - 1) % 3) + 1;
    },
  };
}

export function pressUnitStands(pressUnit: SelectionUnit | null | undefined, detail: number, grown: boolean): boolean {
  if (!pressUnit || grown) return true;
  return unitForClickCount(detail) === pressUnit;
}

export function unitForClickCount(detail: number): SelectionUnit | null {
  if (detail === 2) return "word";
  if (detail === 3) return "paragraph";
  return null;
}

export function unitRange(doc: UnitSelectionDoc, at: UnitPoint, unit: SelectionUnit): UnitRange {
  if (unit === "paragraph") {
    return {
      start: { node: at.node, offset: 0 },
      end: { node: at.node, offset: doc.paragraphLength(at.node) },
    };
  }
  const bounds = doc.wordAt(at.node, at.offset);
  if (bounds?.length === 2) {
    return {
      start: { node: at.node, offset: bounds[0] },
      end: { node: at.node, offset: bounds[1] },
    };
  }
  return { start: { ...at }, end: { ...at } };
}

export function isBefore(doc: UnitSelectionDoc, a: UnitPoint, b: UnitPoint): boolean {
  if (a.node === b.node) return a.offset < b.offset;
  const first = doc.selectionEdge(a.node, a.offset, b.node, b.offset, false);
  const before = first.node === a.node && first.offset === a.offset;
  first.free?.();
  return before;
}

export function extendByUnit(
  doc: UnitSelectionDoc,
  origin: UnitRange,
  at: UnitPoint,
  unit: SelectionUnit,
): { anchor: UnitPoint; focus: UnitPoint } {
  const here = unitRange(doc, at, unit);
  if (isBefore(doc, here.start, origin.start)) return { anchor: origin.end, focus: here.start };
  return { anchor: origin.start, focus: here.end };
}

export function extendsUnitSelection(
  selection: { anchor: UnitPoint; focus: UnitPoint } | null | undefined,
  origin: UnitRange,
): boolean {
  if (!selection) return false;
  const { anchor, focus } = selection;
  if (anchor.node === focus.node && anchor.offset === focus.offset) return false;
  return [origin.start, origin.end].some((edge) => edge.node === anchor.node && edge.offset === anchor.offset);
}
