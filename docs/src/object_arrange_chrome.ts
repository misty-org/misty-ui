// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The Arrange controls a selected object carries: Position, Bring forward /
// Send backward / Group / Ungroup, Rotate and flip.
//
// The RULES are `object_arrange.mjs`; this is the DOM. Separated because the
// rules are worth testing in node and the DOM is not, and kept out of `main.js`
// because the object bar is already the densest piece of chrome in the product.
//
// COMPETITIVE STANDARD. Word puts these on the Shape Format ▸ Arrange group and
// repeats Position and Wrap on the object's own Layout Options flyout; Google
// Docs puts wrap and position on a chip directly under the selected image. This
// host has the chip already, so the chip is where these go — with the same
// commands also on the object right-click menu, the Layout ribbon band and the
// command palette, because a capability on one surface is the defect this
// repository keeps re-finding (SKILL §10).
//
// Nothing here reads the document. Every menu is rendered from state the caller
// has already gathered for the selection it is describing, which is what keeps
// opening a menu O(1) rather than a walk per row.

import type { ArrangeChoice, PositionPreset } from "./object_arrange";
import { commit, defineLocal, defineSlice, type DocsScope } from "./scope";

/** One menu row as it shows: an icon, a label, an optional trailing check, and the data attribute it carries. */
export interface ArrangeRowView {
  key: string;
  icon: string;
  label: string;
  checked: boolean;
  enabled: boolean;
  reason: string;
  data: { zOrder?: string; arrange?: string; rotate?: string };
}

/** One cell of the Position gallery as it shows. */
export interface PositionCellView {
  id: string;
  title: string;
  ariaLabel: string;
  checked: boolean;
  disabled: boolean;
  markClass: string;
}

/** What the chip's three Arrange popovers show, each null until first opened. In the Arrange menu, null is the
 *  separator between the stacking rows and Group / Ungroup. */
export const objectArrangeSlice = defineSlice("objectArrange", () => ({
  position: null as readonly PositionCellView[] | null,
  arrange: null as readonly (ArrangeRowView | null)[] | null,
  rotate: null as readonly ArrangeRowView[] | null,
}));

/** What a press on a row or cell does, as the render that drew it said, by the row's key. */
export const objectArrangeHandlers = defineLocal("objectArrangeHandlers", () => ({
  position: new Map<string, () => void>(),
  arrange: new Map<string, () => void>(),
  rotate: new Map<string, () => void>(),
}));

/** Builds one menu row: an icon, a label, and an optional trailing check. */
function menuRow(
  key: string,
  icon: string,
  label: string,
  { checked = false, enabled = true, reason = "" }: { checked?: boolean; enabled?: boolean; reason?: string | null } = {},
): ArrangeRowView {
  return { key, icon, label, checked, enabled, reason: reason ?? "", data: {} };
}

/**
 * Word's Position gallery: nine cells, each an alignment pair against the
 * margin, drawn as a miniature page with the object's place marked.
 *
 * A gallery rather than a pair of number fields, deliberately: the numeric route
 * already exists in the object properties panel, and "put it top-right" is a
 * pointing gesture in both competitors. The crop dialog is this repository's
 * standing example of getting that backwards.
 *
 * O(9).
 *
 * @param {HTMLElement} menu the popover element to fill
 * @param {{presets: object[], t: (key: string) => string, activeId: string|null,
 *          reason: string|null, onPick: (preset: object) => void}} io
 */
export interface PositionGalleryIo {
  presets: readonly PositionPreset[];
  t: (key: string) => string;
  activeId: string | null;
  reason: string | null;
  onPick: (preset: PositionPreset) => void;
}

export function renderPositionGallery(menu: HTMLElement, io: PositionGalleryIo, scope: DocsScope): HTMLElement {
  const handlers = objectArrangeHandlers(scope).position;
  handlers.clear();
  const cells: PositionCellView[] = [];
  for (const preset of io.presets) {
    const label = io.t(preset.key);
    cells.push({
      id: preset.id,
      title: io.reason ? io.reason : label,
      ariaLabel: io.reason ? `${label} — ${io.reason}` : label,
      checked: preset.id === io.activeId,
      disabled: !!io.reason,
      // The miniature: a page with three text rules and a filled block where the
      // object would land. Built as elements, never as markup with a token in it.
      markClass: `object-position-mark pos-${preset.v}-${preset.h}`,
    });
    if (!io.reason) handlers.set(preset.id, () => io.onPick(preset));
  }
  commit(() => objectArrangeSlice.set(scope, { position: cells }));
  return menu;
}

/**
 * Word's Arrange menu: the four stacking commands, then Group and Ungroup.
 *
 * Group's enablement is the ENGINE's `canGroupObjects` verdict, and its reason
 * is the engine's own sentence — this host does not re-derive "they must be on
 * the same page", because it would drift the day that rule changed.
 *
 * O(6).
 *
 * @param {HTMLElement} menu
 * @param {object} io
 */
export interface ArrangeMenuIo {
  zChoices: readonly ArrangeChoice[];
  t: (key: string) => string;
  zOrder: { enabled: boolean; reason: string | null };
  group: { enabled: boolean; reason: string | null };
  ungroup: { enabled: boolean; reason: string | null };
  onZOrder: (value: string) => void;
  onGroup: () => void;
  onUngroup: () => void;
}

export function renderArrangeMenu(menu: HTMLElement, io: ArrangeMenuIo, scope: DocsScope): HTMLElement {
  const handlers = objectArrangeHandlers(scope).arrange;
  handlers.clear();
  const rows: (ArrangeRowView | null)[] = [];
  const icons: Record<string, string> = { front: "flip_to_front", forward: "arrow_upward", backward: "arrow_downward", back: "flip_to_back" };
  for (const choice of io.zChoices) {
    const row = menuRow(`z:${choice.value}`, icons[choice.value] ?? "layers", io.t(choice.key), {
      enabled: io.zOrder.enabled,
      reason: io.zOrder.reason,
    });
    row.data.zOrder = choice.value;
    if (io.zOrder.enabled) handlers.set(row.key, () => io.onZOrder(choice.value));
    rows.push(row);
  }
  rows.push(null);

  const group = menuRow("group", "workspaces", io.t("object.group"), {
    enabled: io.group.enabled,
    reason: io.group.reason,
  });
  group.data.arrange = "group";
  if (io.group.enabled) handlers.set(group.key, () => io.onGroup());
  rows.push(group);

  const ungroup = menuRow("ungroup", "workspaces_outline", io.t("object.ungroup"), {
    enabled: io.ungroup.enabled,
    reason: io.ungroup.reason,
  });
  ungroup.data.arrange = "ungroup";
  if (io.ungroup.enabled) handlers.set(ungroup.key, () => io.onUngroup());
  rows.push(ungroup);
  commit(() => objectArrangeSlice.set(scope, { arrange: rows }));
  return menu;
}

/**
 * Word's Rotate menu: right 90, left 90, flip vertical, flip horizontal — the
 * four both competitors ship, and the same four in the same order.
 *
 * O(4).
 */
export interface RotateMenuIo {
  choices: readonly ArrangeChoice[];
  t: (key: string) => string;
  enabled: boolean;
  reason: string | null;
  onPick: (value: string) => void;
}

export function renderRotateMenu(menu: HTMLElement, io: RotateMenuIo, scope: DocsScope): HTMLElement {
  const handlers = objectArrangeHandlers(scope).rotate;
  handlers.clear();
  const icons: Record<string, string> = {
    right90: "rotate_right",
    left90: "rotate_left",
    flipV: "flip",
    flipH: "flip",
  };
  const rows: ArrangeRowView[] = [];
  for (const choice of io.choices) {
    const row = menuRow(choice.value, icons[choice.value] ?? "rotate_right", io.t(choice.key), {
      enabled: io.enabled,
      reason: io.reason,
    });
    row.data.rotate = choice.value;
    if (io.enabled) handlers.set(row.key, () => io.onPick(choice.value));
    rows.push(row);
  }
  commit(() => objectArrangeSlice.set(scope, { rotate: rows }));
  return menu;
}
