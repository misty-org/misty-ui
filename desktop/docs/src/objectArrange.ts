// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";

export interface WrapChoice {
  value: string;
  key: string;
  icon: string;
  inline?: boolean;
}

export interface PositionPreset {
  id: string;
  key: string;
  h: string;
  v: string;
}

export interface ArrangeChoice {
  value: string;
  key: string;
}

export interface ObjectPositionRead {
  object: boolean;
  floating: boolean;
  groupChild: boolean;
  position: Record<string, unknown> | null;
}

export type WrapPlanStep = { op: "anchorKind"; kind: string } | { op: "wrap"; mode: string };

export interface ObjectTransform {
  rotationDegrees?: number;
  flipH?: boolean;
  flipV?: boolean;
  [key: string]: unknown;
}

export type RotationPlan = { op: "rotation"; degrees: number } | { op: "flip"; flipH: boolean; flipV: boolean };

export interface EditResultLike {
  node: string;
  offset: number;
  dirtyPages?: ArrayLike<number> & Iterable<number>;
  pageCount: number;
  revision: number;
  free?: () => void;
}

export interface CombinedEditResult {
  node: string;
  offset: number;
  dirtyPages: number[];
  pageCount: number;
  revision: number;
  free(): void;
}

export const WRAP_CHOICES: readonly WrapChoice[] = Object.freeze([
  { value: "inline", key: "object.wrap.inline", icon: "image_inset", inline: true },
  { value: "square", key: "object.wrap.square", icon: "format_image_left" },
  { value: "tight", key: "object.wrap.tight", icon: "wrap_text" },
  { value: "through", key: "object.wrap.through", icon: "texture" },
  { value: "topAndBottom", key: "object.wrap.topAndBottom", icon: "horizontal_split" },
  { value: "behind", key: "object.wrap.behind", icon: "flip_to_back" },
  { value: "front", key: "object.wrap.front", icon: "flip_to_front" },
]);

export const POSITION_PRESETS: readonly PositionPreset[] = Object.freeze([
  { id: "topLeft", key: "object.position.topLeft", h: "left", v: "top" },
  { id: "topCenter", key: "object.position.topCenter", h: "center", v: "top" },
  { id: "topRight", key: "object.position.topRight", h: "right", v: "top" },
  { id: "middleLeft", key: "object.position.middleLeft", h: "left", v: "center" },
  { id: "middleCenter", key: "object.position.middleCenter", h: "center", v: "center" },
  { id: "middleRight", key: "object.position.middleRight", h: "right", v: "center" },
  { id: "bottomLeft", key: "object.position.bottomLeft", h: "left", v: "bottom" },
  { id: "bottomCenter", key: "object.position.bottomCenter", h: "center", v: "bottom" },
  { id: "bottomRight", key: "object.position.bottomRight", h: "right", v: "bottom" },
]);

export const Z_ORDER_CHOICES: readonly ArrangeChoice[] = Object.freeze([
  { value: "front", key: "object.z.front" },
  { value: "forward", key: "object.z.forward" },
  { value: "backward", key: "object.z.backward" },
  { value: "back", key: "object.z.back" },
]);

export const ROTATE_CHOICES: readonly ArrangeChoice[] = Object.freeze([
  { value: "right90", key: "object.rotate.right90" },
  { value: "left90", key: "object.rotate.left90" },
  { value: "flipV", key: "object.rotate.flipVertical" },
  { value: "flipH", key: "object.rotate.flipHorizontal" },
]);

export function readPosition(json: string): ObjectPositionRead {
  if (!json) return { object: false, floating: false, groupChild: false, position: null };
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(json) as Record<string, unknown>;
  } catch {
    return { object: false, floating: false, groupChild: false, position: null };
  }
  return {
    object: true,
    floating: parsed.floating === true,
    groupChild: parsed.groupChild === true,
    position: parsed,
  };
}

export function wrapAvailability(read: ObjectPositionRead): { available: boolean; reasonKey: string | null } {
  if (!read.object) return { available: false, reasonKey: "object.wrap.notAnObject" };
  if (read.groupChild) return { available: false, reasonKey: "object.wrap.groupChild" };
  return { available: true, reasonKey: null };
}

export function activeWrapChoice(read: ObjectPositionRead, wrapToken: string | null | undefined): string | null {
  if (!read.object) return null;
  if (!read.floating) return "inline";
  return WRAP_CHOICES.some((choice) => choice.value === wrapToken) ? (wrapToken as string) : "square";
}

export function wrapPlan(value: string, read: ObjectPositionRead, wrapToken: string | null | undefined): WrapPlanStep[] {
  const active = activeWrapChoice(read, wrapToken);
  if (value === active) return [];
  if (value === "inline") return [{ op: "anchorKind", kind: "inline" }];
  const plan: WrapPlanStep[] = [];
  if (!read.floating) plan.push({ op: "anchorKind", kind: "floating" });
  plan.push({ op: "wrap", mode: value });
  return plan;
}

export function runWrapPlan(doc: WasmDocument, root: string, plan: WrapPlanStep[]): EditResult | null {
  if (plan.length === 0) return null;
  const [first, second] = plan;
  if (first.op === "anchorKind") {
    return doc.setObjectAnchorKind(root, first.kind, first.kind === "floating" ? (second?.op === "wrap" ? second.mode : undefined) : undefined);
  }
  return doc.setObjectWrap(root, first.mode);
}

export function combineEditResults(earlier: EditResultLike, later: EditResultLike): CombinedEditResult {
  const read = (result: EditResultLike) => ({
    node: result.node,
    offset: result.offset,
    dirtyPages: [...(result.dirtyPages ?? [])],
    pageCount: result.pageCount,
    revision: result.revision,
  });
  const a = read(earlier);
  const b = read(later);
  earlier.free?.();
  later.free?.();
  return {
    ...b,
    dirtyPages: [...new Set([...a.dirtyPages, ...b.dirtyPages])].sort((x, y) => x - y),
    free() {},
  };
}

export function positionPayload(preset: PositionPreset) {
  return {
    horizontal: { relativeFrom: "margin", align: preset.h },
    vertical: { relativeFrom: "margin", align: preset.v },
    wrap: "square",
  };
}

export function positionAvailability(read: ObjectPositionRead): { available: boolean; reasonKey: string | null; floatFirst: boolean } {
  if (!read.object) return { available: false, reasonKey: "object.wrap.notAnObject", floatFirst: false };
  if (read.groupChild) return { available: false, reasonKey: "object.position.groupChild", floatFirst: false };
  return { available: true, reasonKey: null, floatFirst: !read.floating };
}

export function readGroupability(json: string): { can: boolean; reason: string | null } {
  if (!json) return { can: false, reason: null };
  try {
    const parsed = JSON.parse(json) as { can?: unknown; reason?: string | null };
    return { can: parsed.can === true, reason: parsed.reason ?? null };
  } catch {
    return { can: false, reason: null };
  }
}

export function rotationPlan(value: string, transform: ObjectTransform | null | undefined): RotationPlan | null {
  const current = Number(transform?.rotationDegrees ?? 0) || 0;
  const flipH = transform?.flipH === true;
  const flipV = transform?.flipV === true;
  switch (value) {
    case "right90":
      return { op: "rotation", degrees: (current + 90) % 360 };
    case "left90":
      return { op: "rotation", degrees: (current + 270) % 360 };
    case "flipH":
      return { op: "flip", flipH: !flipH, flipV };
    case "flipV":
      return { op: "flip", flipH, flipV: !flipV };
    default:
      return null;
  }
}

export function readTransform(json: string): ObjectTransform | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as ObjectTransform;
  } catch {
    return null;
  }
}
