// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Table text wrapping and positioning (`docs/153` `table.text-wrapping`,
// `table.position-dialog`).
//
// ## The competitive standard
//
// * **Word** — Table Properties ▸ Table ▸ Text wrapping: None | Around, and
//   beside it Positioning…: Horizontal position (Left, Center, Right, Inside,
//   Outside, or a measurement) relative to Column / Margin / Page; Vertical
//   position (Top, Center, Bottom, Inside, Outside, or a measurement) relative
//   to Paragraph / Margin / Page; Distance from surrounding text (top, bottom,
//   left, right); "Move with text"; "Allow overlap".
// * **ONLYOFFICE** — Table ▸ Advanced settings ▸ Text wrapping (inline /
//   flow) and Table position, the same fields
//   (`web-apps/apps/documenteditor/main/app/view/TableSettingsAdvanced.js`,
//   its `radioHAlign`/`radioHPosition` and "Move object with text" /
//   "Allow overlap" boxes).
// * **Google Docs** — no floating tables.
//
// **Followed: Word.** The two references agree on every field; Word's is the
// one this editor's Table properties panel already mirrors, so the wrap choice
// sits in the panel and Positioning… opens beside it, exactly as Word's does.
// "Move with text" is Word's own mapping, not a separate property: it is the
// vertical position measured from the paragraph (`w:vertAnchor="text"`), so the
// box and the "relative to" field are one setting shown twice and are kept in
// step here.
//
// ## What this module is
//
// The pure form model (`formFromPosition`, `positionPatch`) and the wiring. The
// engine reads (`tableFloatPosition`) and writes (`setTableFloatPosition`) the
// table's `w:tblpPr` and `w:tblOverlap`, one undo step per change; the patch
// carries ONLY what the reader changed, so a field the dialog cannot show (a
// `w:tblpYSpec="inline"` from a file) survives an edit of the others.
import type { WasmDocument, EditResult } from "../pkg/misty_docs_wasm";
import { t } from "./i18n";
import { defineModal } from "./modal";
import { currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

export interface TableFloatState {
  wrap?: string;
  floatable?: boolean;
  hAlign?: string;
  hOffsetTwips?: number;
  hRelative?: string;
  vAlign?: string;
  vOffsetTwips?: number;
  vRelative?: string;
  topTwips?: number;
  bottomTwips?: number;
  leftTwips?: number;
  rightTwips?: number;
  allowOverlap?: boolean;
}

export interface TablePositionForm {
  hAlign: string | undefined;
  hOffset: string;
  hRelative: string | undefined;
  vAlign: string | undefined;
  vOffset: string;
  vRelative: string | undefined;
  top: string;
  bottom: string;
  left: string;
  right: string;
  moveWithText: boolean;
  allowOverlap: boolean;
}

export type TablePositionMeasureField = "hOffset" | "vOffset" | "top" | "bottom" | "left" | "right";

export type TablePositionMeasureKey = "hOffsetTwips" | "vOffsetTwips" | "topTwips" | "bottomTwips" | "leftTwips" | "rightTwips";

export interface TablePositionPatch {
  hOffsetTwips?: number;
  vOffsetTwips?: number;
  topTwips?: number;
  bottomTwips?: number;
  leftTwips?: number;
  rightTwips?: number;
  hAlign?: string;
  vAlign?: string;
  hRelative?: string;
  vRelative?: string;
  allowOverlap?: boolean;
}

export type TablePositionPatchResult = { patch: TablePositionPatch | null; invalid?: undefined } | { invalid: TablePositionMeasureField; patch?: undefined };

export interface TablePositionModalOptions {
  initialFocus: () => HTMLElement | null;
  fallbackFocus: () => HTMLElement | null;
  defaultAction: () => void;
}

export interface TablePositionModal {
  open(): void;
  close(): void;
}

export interface TablePositionDeps {
  doc: () => WasmDocument | null;
  caretNode: () => string;
  runEdit: (fn: () => EditResult, options?: { gate?: boolean }) => Promise<boolean>;
  status: (text: string, kind?: string) => void;
  registerModal?: (element: HTMLElement, options: TablePositionModalOptions) => TablePositionModal;
  onButton?: (element: HTMLElement, handler: () => void) => void;
  fallbackFocus: () => HTMLElement | null;
  afterEdit: () => void;
}

export interface TablePosition {
  open(): boolean;
  setWrap(wrap: string): Promise<boolean>;
  reflect(): void;
}

const TWIPS_PER_INCH = 1440;

/** The positions each axis offers, in Word's order; `offset` is "a measurement". */
export const H_ALIGNS: readonly string[] = Object.freeze(["left", "center", "right", "inside", "outside", "offset"]);
export const V_ALIGNS: readonly string[] = Object.freeze(["top", "center", "bottom", "inside", "outside", "offset"]);
export const H_RELATIVE: readonly string[] = Object.freeze(["column", "margin", "page"]);
export const V_RELATIVE: readonly string[] = Object.freeze(["paragraph", "margin", "page"]);

/** The bound the engine and the file format share (`ST_SignedTwipsMeasure`). */
const MAX_INCHES = 22;

/** Twips as the inches text a field shows: signed, two places, no trailing
 *  zeros, and `"0"` for zero. O(1). */
export function inchesText(twips: unknown): string {
  const value = Number(twips) || 0;
  return (value / TWIPS_PER_INCH).toFixed(2).replace(/\.?0+$/, "") || "0";
}

/** An inches field's text as twips, or `null` when it is not a number in
 *  `min..=max` inches. Never clamped: a dialog says what it wants. O(1). */
export function inchesField(text: unknown, min: number, max: number): number | null {
  const raw = String(text ?? "").trim();
  if (raw === "" || !Number.isFinite(Number(raw))) return null;
  const value = Number(raw);
  return value < min || value > max ? null : Math.round(value * TWIPS_PER_INCH);
}

/** The vertical position the form SHOWS for the engine's value: a file's
 *  `w:tblpYSpec="inline"` is drawn as Top (`table_float` treats them alike),
 *  and Word's dialog offers no separate choice for it. O(1). */
function shownVAlign(value: string | undefined): string | undefined {
  return value === "inline" ? "top" : value;
}

/** The form's values for the engine's reading. O(1). */
export function formFromPosition(state: TableFloatState): TablePositionForm {
  return {
    hAlign: state.hAlign,
    hOffset: inchesText(state.hOffsetTwips),
    hRelative: state.hRelative,
    vAlign: shownVAlign(state.vAlign),
    vOffset: inchesText(state.vOffsetTwips),
    vRelative: state.vRelative,
    top: inchesText(state.topTwips),
    bottom: inchesText(state.bottomTwips),
    left: inchesText(state.leftTwips),
    right: inchesText(state.rightTwips),
    moveWithText: state.vRelative === "paragraph",
    allowOverlap: state.allowOverlap !== false,
  };
}

/** "Move with text" and the vertical "relative to" are one setting: ticking
 *  the box measures from the paragraph; clearing it while the field says
 *  paragraph measures from the margin, which is where Word's goes. Returns the
 *  values with the two in step, given which of them the reader just changed.
 *  O(1). */
export function linkMoveWithText(values: TablePositionForm, changed: string): TablePositionForm {
  if (changed === "moveWithText") {
    if (values.moveWithText) return { ...values, vRelative: "paragraph" };
    return values.vRelative === "paragraph" ? { ...values, vRelative: "margin" } : values;
  }
  return { ...values, moveWithText: values.vRelative === "paragraph" };
}

const MEASURES: readonly (readonly [TablePositionMeasureField, TablePositionMeasureKey, number])[] = Object.freeze([
  ["hOffset", "hOffsetTwips", -MAX_INCHES],
  ["vOffset", "vOffsetTwips", -MAX_INCHES],
  ["top", "topTwips", 0],
  ["bottom", "bottomTwips", 0],
  ["left", "leftTwips", 0],
  ["right", "rightTwips", 0],
]);

/**
 * The `setTableFloatPosition` patch for what changed between the engine's
 * reading `state` and the form `values`: `{patch}` (`null` when nothing did),
 * or `{invalid}` naming the first field that is not a measurement in range.
 *
 * An offset field is only read when its axis is set to a measurement, so a
 * stale number in a disabled field is never sent. O(fields).
 */
export function positionPatch(state: TableFloatState, values: TablePositionForm): TablePositionPatchResult {
  const patch: TablePositionPatch = {};
  for (const [field, key, min] of MEASURES) {
    if (field === "hOffset" && values.hAlign !== "offset") continue;
    if (field === "vOffset" && values.vAlign !== "offset") continue;
    // A field still showing what it opened on is untouched, even though its
    // two-place inches do not round-trip the twips (180 shows as 0.13 = 187).
    if (String(values[field] ?? "").trim() === inchesText(state[key])) continue;
    const twips = inchesField(values[field], min, MAX_INCHES);
    if (twips === null) return { invalid: field };
    if (twips !== (Number(state[key]) || 0)) patch[key] = twips;
  }
  if (values.hAlign !== state.hAlign) patch.hAlign = values.hAlign;
  // Against what the form showed, so an untouched `inline` is not rewritten.
  if (values.vAlign !== shownVAlign(state.vAlign)) patch.vAlign = values.vAlign;
  if (values.hRelative !== state.hRelative) patch.hRelative = values.hRelative;
  if (values.vRelative !== state.vRelative) patch.vRelative = values.vRelative;
  if (values.allowOverlap !== (state.allowOverlap !== false)) patch.allowOverlap = values.allowOverlap;
  return { patch: Object.keys(patch).length ? patch : null };
}

const EMPTY_FORM: TablePositionForm = Object.freeze({
  hAlign: "left",
  hOffset: "",
  hRelative: "column",
  vAlign: "top",
  vOffset: "",
  vRelative: "paragraph",
  top: "",
  bottom: "",
  left: "",
  right: "",
  moveWithText: false,
  allowOverlap: false,
});

/** What the Positioning dialog and the panel's wrap control render: the form's values, and the caret's table as
 *  the panel shows it (`wrap` null without one; `checked` the radio picked, which a press moves before the edit
 *  lands). */
export const tablePositionSlice = defineSlice("tablePosition", () => ({
  form: EMPTY_FORM as TablePositionForm,
  wrap: null as string | null,
  checked: "none",
  floatable: false,
}));

/** The dialog's and the wrap control's handlers, and the instance the facade reaches. */
export const tablePositionLocal = defineLocal("tablePosition", () => ({
  active: null as TablePosition | null,
  change: (_form: TablePositionForm, _changed: keyof TablePositionForm) => {},
  apply: () => {},
  cancel: () => {},
}));

/** The Positioning dialog and the wrap choice as the rest of the editor reaches
 *  them. No-ops before the editor boots. */
export const tablePosition = Object.freeze({
  open: (scope: DocsScope = currentScope()) => tablePositionLocal(scope).active?.open() ?? false,
  setWrap: (wrap: string, scope: DocsScope = currentScope()) => tablePositionLocal(scope).active?.setWrap(wrap) ?? Promise.resolve(false),
  reflect: (scope: DocsScope = currentScope()) => tablePositionLocal(scope).active?.reflect(),
});

const FIELDS: readonly (keyof TablePositionForm)[] = Object.freeze([
  "hAlign", "hOffset", "hRelative", "vAlign", "vOffset", "vRelative", "top", "bottom", "left", "right", "moveWithText", "allowOverlap",
]);

/**
 * Builds the dialog and the panel's wrap control.
 *
 * `io`: `doc()`, `caretNode()`, `runEdit(fn, options)`, `status(text, kind)`,
 * `registerModal`, `onButton`, `fallbackFocus()`, `afterEdit()`.
 */
export function createTablePosition(io: TablePositionDeps): TablePosition {
  const scope = currentScope();
  const local = tablePositionLocal(scope);
  const field = (name: keyof TablePositionForm) => elementOf<HTMLInputElement | HTMLSelectElement>(scope, `tablePosition:${name}`);

  /** The engine's reading for the caret's table, or null. */
  function readState(): TableFloatState | null {
    const doc = io.doc();
    const node = io.caretNode();
    if (!doc || !node) return null;
    try {
      return JSON.parse(doc.tableFloatPosition(node)) as TableFloatState;
    } catch {
      return null;
    }
  }

  /** The panel's wrap radios and the Positioning button, from the table. */
  function reflect() {
    const state = readState();
    tablePositionSlice.set(scope, { wrap: state ? (state.wrap ?? "none") : null, checked: state?.wrap ?? "none", floatable: !!state?.floatable });
  }

  async function setWrap(wrap: string): Promise<boolean> {
    const doc = io.doc();
    const node = io.caretNode();
    if (!doc || !node || (wrap !== "none" && wrap !== "around")) return false;
    const landed = await io.runEdit(() => doc.setTableFloatPosition(node, JSON.stringify({ wrap })), { gate: true });
    if (landed) {
      io.status(t(wrap === "around" ? "tablePosition.wrapAround" : "tablePosition.wrapNone"));
      io.afterEdit();
    }
    reflect();
    return landed;
  }

  let opened: TableFloatState | null = null;

  function values(): TablePositionForm {
    return tablePositionSlice.get(scope).form;
  }

  function show(form: TablePositionForm) {
    for (const name of FIELDS) field(name)?.setCustomValidity?.("");
    tablePositionSlice.set(scope, { form });
  }

  const modal = defineModal("tablePosition", {
    initialFocus: () => field("hAlign"),
    fallbackFocus: io.fallbackFocus,
    defaultAction: () => void apply(),
  }, scope);

  async function apply(): Promise<boolean> {
    const doc = io.doc();
    const node = io.caretNode();
    if (!doc || !node || !opened) return false;
    const result = positionPatch(opened, values());
    if (result.invalid !== undefined) {
      const input = field(result.invalid);
      input?.setCustomValidity(t("tablePosition.invalid"));
      input?.reportValidity();
      input?.focus();
      return false;
    }
    if (!result.patch) {
      modal.close();
      return true;
    }
    const landed = await io.runEdit(() => doc.setTableFloatPosition(node, JSON.stringify(result.patch)), { gate: true });
    if (landed) {
      modal.close();
      io.status(t("tablePosition.applied"));
      io.afterEdit();
    }
    return landed;
  }

  const instance: TablePosition = {
    open() {
      const state = readState();
      if (!state) return false;
      if (state.wrap !== "around") {
        io.status(t("tablePosition.needsAround"), "warn");
        return false;
      }
      opened = state;
      show(formFromPosition(state));
      modal.open();
      return true;
    },
    setWrap,
    reflect,
  };
  Object.assign(local, {
    active: instance,
    change: (form: TablePositionForm, changed: keyof TablePositionForm) => {
      if (changed === "moveWithText" || changed === "vRelative") show(linkMoveWithText(form, changed));
      else if (changed === "hAlign" || changed === "vAlign") show(form);
      else tablePositionSlice.set(scope, { form });
    },
    apply: () => void apply(),
    cancel: () => modal.close(),
  });
  return instance;
}
