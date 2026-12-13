// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Layout ▸ More layout options (`docs/153` object.advanced-layout-options).
//
// Competitive standard first. Word's Layout dialog has, on its Text Wrapping
// tab, "Distance from text" (top, bottom, left, right) and, on its Position
// tab, "Move object with text" and "Allow overlap". ONLYOFFICE's picture and
// shape advanced settings carry the same: the four distances on the wrapping
// tab and two switches on the position tab (`ImageSettingsAdvanced.js`,
// `textMove` / `textOverlap`). Google Docs has "Margin from text" under Image
// options. Word's dialog opens from Layout Options ▸ "See more…" and from the
// picture's right-click menu; here it opens from the object's right-click menu
// and the command palette.
//
// The engine side is `setObjectPosition`, which already took the distances
// and now takes `allowOverlap` and `moveWithText` too. "Move object with text"
// converts the vertical offset so the object stays where it is (Word's
// checkbox changes what the object follows, not where it sits); the engine
// does that conversion because only layout knows where the paragraph starts.
//
// The RULES are pure — reading the engine's position answer into the form,
// and the form back into the smallest payload that says what changed — so they
// are tested in node (`tests/object_layout_options.test.mjs`). The dialog is
// the markup in `editor.html` (`#objectLayoutDialog`), adopted by id.

import { defineModal } from "./modal";
import { currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

export interface LayoutOptions {
  available: boolean;
  reasonKey?: string;
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  moveWithText?: boolean;
  allowOverlap?: boolean;
}

export interface LayoutOptionsForm {
  top: string | number;
  bottom: string | number;
  left: string | number;
  right: string | number;
  moveWithText: boolean;
  allowOverlap: boolean;
}

export interface LayoutOptionsPayload {
  wrapDistances?: { topEmu: number; bottomEmu: number; startEmu: number; endEmu: number };
  moveWithText?: boolean;
  allowOverlap?: boolean;
}

export interface LayoutOptionsCommandIo {
  mutationEnabled: boolean;
  mutationReason: string;
  t: (key: string) => string;
  open: () => void;
}

export interface LayoutOptionsModal {
  open: () => void;
  close: () => void;
}

export interface LayoutOptionsDialogIo {
  registerModal?: (element: HTMLElement, options: { initialFocus: () => HTMLElement | null; fallbackFocus: () => HTMLElement | null }) => LayoutOptionsModal;
  fallbackFocus: () => Element;
  node: () => string | null;
  read: (node: string) => string;
  apply: (node: string, payload: LayoutOptionsPayload) => Promise<boolean>;
  t: (key: string) => string;
}

export type Side = "top" | "bottom" | "left" | "right";

interface PositionAnswer {
  groupChild?: boolean;
  floating?: boolean;
  wrapDistances?: { topEmu?: unknown; bottomEmu?: unknown; startEmu?: unknown; endEmu?: unknown };
  moveWithText?: boolean;
  allowOverlap?: boolean;
}

/** EMU per point. */
export const EMU_PER_PT = 12_700;

/** Word's largest distance from text, 22 inches, in points. */
export const MAX_DISTANCE_PT = 1584;

/**
 * What the dialog shows, from an `objectPosition` answer.
 *
 * @param {string} json the raw `objectPosition(node)` answer
 * @returns {{available: boolean, reasonKey?: string, top?: number, bottom?: number,
 *            left?: number, right?: number, moveWithText?: boolean,
 *            allowOverlap?: boolean}}
 */
export function readLayoutOptions(json: string | null | undefined): LayoutOptions {
  let read: PositionAnswer | null;
  try {
    read = JSON.parse(json || "null");
  } catch {
    read = null;
  }
  if (!read) return { available: false, reasonKey: "object.wrap.notAnObject" };
  if (read.groupChild) return { available: false, reasonKey: "object.wrap.groupChild" };
  if (!read.floating) return { available: false, reasonKey: "object.layoutOptions.inline" };
  const distances = read.wrapDistances ?? {};
  const pt = (emu: unknown) => Math.round((Number(emu) || 0) / EMU_PER_PT * 100) / 100;
  return {
    available: true,
    top: pt(distances.topEmu),
    bottom: pt(distances.bottomEmu),
    // `start`/`end` are the schema's names for `distL`/`distR`, which are
    // physical left and right whatever the text direction.
    left: pt(distances.startEmu),
    right: pt(distances.endEmu),
    moveWithText: read.moveWithText !== false,
    allowOverlap: read.allowOverlap !== false,
  };
}

/**
 * The `setObjectPosition` payload for what the reader changed, or `null` when
 * nothing changed (Apply on an untouched dialog is not an undo entry), or an
 * `{error}` naming the field that is out of range.
 *
 * Only the changed members are sent: an omitted field is left alone by the
 * engine, so sending the four distances when only "Allow overlap" changed would
 * restate them for nothing.
 *
 * @param {ReturnType<typeof readLayoutOptions>} before
 * @param {{top: string|number, bottom: string|number, left: string|number,
 *          right: string|number, moveWithText: boolean, allowOverlap: boolean}} form
 */
export function layoutOptionsPayload(before: LayoutOptions, form: LayoutOptionsForm): LayoutOptionsPayload | { error: Side } | null {
  const out: LayoutOptionsPayload = {};
  const sides: Side[] = ["top", "bottom", "left", "right"];
  const values: Record<Side, number> = { top: 0, bottom: 0, left: 0, right: 0 };
  for (const side of sides) {
    const value = Number(form[side]);
    if (!Number.isFinite(value) || value < 0 || value > MAX_DISTANCE_PT) {
      return { error: side };
    }
    values[side] = value;
  }
  if (sides.some((side) => Math.abs(values[side] - (before[side] ?? 0)) > 1e-9)) {
    const emu = (points: number) => Math.round(points * EMU_PER_PT);
    out.wrapDistances = {
      topEmu: emu(values.top),
      bottomEmu: emu(values.bottom),
      startEmu: emu(values.left),
      endEmu: emu(values.right),
    };
  }
  if (!!form.moveWithText !== !!before.moveWithText) out.moveWithText = !!form.moveWithText;
  if (!!form.allowOverlap !== !!before.allowOverlap) out.allowOverlap = !!form.allowOverlap;
  return Object.keys(out).length ? out : null;
}

/**
 * The palette / right-click row that opens the dialog.
 *
 * @param {{available: boolean, reasonKey?: string}} availability from
 *        `readLayoutOptions`, read once per menu build
 * @param {{mutationEnabled: boolean, mutationReason: string,
 *          t: (key: string) => string, open: () => void}} io
 */
export function layoutOptionsCommand(availability: { available: boolean; reasonKey?: string }, io: LayoutOptionsCommandIo) {
  const enabled = io.mutationEnabled && availability.available;
  const reason = !io.mutationEnabled
    ? io.mutationReason
    : availability.reasonKey
      ? io.t(availability.reasonKey)
      : "";
  return {
    id: "object.layoutOptions",
    label: io.t("object.layoutOptions"),
    group: "arrange",
    icon: "tune",
    enabled,
    disabledReason: enabled ? "" : reason,
    run: () => io.open(),
  };
}

/** What the Layout options dialog renders: the four distances and two switches as typed, and the note under them. */
export const objectLayoutSlice = defineSlice("objectLayout", () => ({
  top: "",
  bottom: "",
  left: "",
  right: "",
  moveWithText: false,
  allowOverlap: false,
  note: "",
}));

/** The dialog's own handlers, for its component: Apply (the form's submit). */
export const objectLayoutLocal = defineLocal("objectLayout", () => ({
  submit: null as ((event?: Event) => void) | null,
}));

/** The ref name of each distance field, for focus. */
export function objectLayoutFieldRef(side: Side): string {
  return `objectLayout:${side}`;
}

/**
 * Adopts `#objectLayoutDialog` and returns `{open}`.
 *
 * @param {object} io
 * @param {(element: Element, options: object) => object} io.registerModal
 * @param {() => Element} io.fallbackFocus
 * @param {() => string|null} io.node        the selected object's node
 * @param {(node: string) => string} io.read  `objectPosition(node)`
 * @param {(node: string, payload: object) => Promise<boolean>} io.apply one gated edit
 * @param {(key: string) => string} io.t
 */
export function createLayoutOptionsDialog(io: LayoutOptionsDialogIo, scope: DocsScope = currentScope()): { open(): void } {
  const sides: Side[] = ["top", "bottom", "left", "right"];
  let before: LayoutOptions | null = null;
  let node: string | null = null;

  const modal = defineModal("objectLayout", {
    initialFocus: () => elementOf(scope, objectLayoutFieldRef("top")),
    fallbackFocus: io.fallbackFocus as () => (Element & HTMLOrSVGElement) | null,
  }, scope);

  async function commit(event?: Event) {
    event?.preventDefault();
    if (!before || !node) return;
    const form = objectLayoutSlice.get(scope);
    const payload = layoutOptionsPayload(before, {
      top: form.top,
      bottom: form.bottom,
      left: form.left,
      right: form.right,
      moveWithText: form.moveWithText,
      allowOverlap: form.allowOverlap,
    });
    if (payload && "error" in payload) {
      objectLayoutSlice.set(scope, { note: io.t("object.layoutOptions.badDistance") });
      elementOf<HTMLInputElement>(scope, objectLayoutFieldRef(payload.error))?.focus();
      return;
    }
    if (payload && !(await io.apply(node, payload))) return;
    modal.close();
  }

  objectLayoutLocal(scope).submit = (event) => void commit(event);

  return {
    /** Opens the dialog on the selected object. O(document): one position read. */
    open() {
      node = io.node();
      if (!node) return;
      before = readLayoutOptions(io.read(node));
      if (!before.available) return;
      const values: Partial<Record<Side, string>> = {};
      for (const side of sides) values[side] = String(before[side]);
      objectLayoutSlice.set(scope, {
        ...values,
        moveWithText: before.moveWithText ?? false,
        allowOverlap: before.allowOverlap ?? false,
        note: "",
      });
      modal.open();
    },
  };
}
