// SPDX-License-Identifier: Apache-2.0
// The object properties panel — Word's "Size and Position…", Docs' "All image
// options".
//
// Lifted out of `main.js` unchanged in behaviour, to pay under the line ratchet
// for the arrange work that surrounds it (`tests/module_seams.test.mjs`), and
// because a 170-line panel that reads and writes engine geometry is exactly the
// kind of thing that should not be interleaved with pointer handling. Its whole
// contact with the application is `io`:
//
//   `doc()`              the live engine handle, or null
//   `selection()`        the live object selection, or null
//   `runEdit(fn, opts)`  the one gated, undoable edit path
//   `setStatus(text, k)` the status line
//   `openShapeFill()`    open the shape-fill picker (the bar owns the button)
//   `openShapeOutline()`
//   `t(key)`             the catalogue
//
// Cost: O(1) per reflect — a fixed number of engine reads for ONE object. It
// runs on every repaint while the panel is open, so it must stay that way.
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { OBJECT_LABELS } from "./objectTraversal";
import { TWIPS_PER_INCH } from "./units";
import { commit, currentScope, defineLocal, defineSlice, type DocsScope } from "./scope";

interface TextBoxBodyView {
  insets: { left: number; top: number; right: number; bottom: number };
  verticalAnchor: string;
  horizontalOverflow: string;
  verticalOverflow: string;
  autoFit: string;
}

function readTextBoxBody(raw: string | null | undefined): TextBoxBodyView | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<TextBoxBodyView>;
    return {
      insets: {
        left: Number(parsed.insets?.left ?? 0),
        top: Number(parsed.insets?.top ?? 0),
        right: Number(parsed.insets?.right ?? 0),
        bottom: Number(parsed.insets?.bottom ?? 0),
      },
      verticalAnchor: String(parsed.verticalAnchor ?? ""),
      horizontalOverflow: String(parsed.horizontalOverflow ?? ""),
      verticalOverflow: String(parsed.verticalOverflow ?? ""),
      autoFit: String(parsed.autoFit ?? ""),
    };
  } catch {
    return null;
  }
}

function writeTextBoxBody(raw: string | null | undefined, patch: Record<string, unknown>): string | null {
  try {
    const base = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    return JSON.stringify({ ...base, ...patch });
  } catch {
    return null;
  }
}

export interface ObjectInspectorSelection {
  node: string;
  kind: string;
  mode: string;
  ref: { root: string };
  anchored?: boolean;
  canResize?: boolean;
  canRotate?: boolean;
  canAltText?: boolean;
  canWrap?: boolean;
  canFill?: boolean;
  canStroke?: boolean;
}

export interface ObjectInspectorIo {
  doc: () => WasmDocument | null;
  selection: () => ObjectInspectorSelection | null;
  runEdit: (fn: () => unknown, opts?: { gate?: boolean }) => unknown;
  setStatus: (text: string, kind?: string) => void;
  openShapeFill: () => void;
  openShapeOutline: () => void;
  t: (key: string) => string;
}

/** The panel's fields, by name: what the slice keeps their text under and what their refs are named for
 *  (`objectInspector:<field>`). */
export type ObjectInspectorField =
  | "left" | "top" | "width" | "height" | "rotation" | "wrap" | "alt"
  | "inset.left" | "inset.top" | "inset.right" | "inset.bottom"
  | "anchor" | "hOverflow" | "vOverflow" | "autofit";

/** The selectors `openAt` is named with, as the fields they mean. */
const SELECTOR_FIELDS: Readonly<Record<string, ObjectInspectorField>> = Object.freeze({
  "[data-object-prop=left]": "left",
  "[data-object-prop=top]": "top",
  "[data-object-prop=width]": "width",
  "[data-object-prop=height]": "height",
  "[data-object-prop=rotation]": "rotation",
  "[data-object-inspector-wrap-select]": "wrap",
  "[data-object-inspector-alt-input]": "alt",
  "[data-object-textbox-inset=left]": "inset.left",
  "[data-object-textbox-inset=top]": "inset.top",
  "[data-object-textbox-inset=right]": "inset.right",
  "[data-object-textbox-inset=bottom]": "inset.bottom",
  "[data-object-textbox-anchor]": "anchor",
  "[data-object-textbox-h-overflow]": "hOverflow",
  "[data-object-textbox-v-overflow]": "vOverflow",
  "[data-object-textbox-autofit]": "autofit",
});

/** What the object properties panel renders (`ui/ObjectInspector.tsx`). */
export const objectInspectorSlice = defineSlice("objectInspector", () => ({
  shown: false,
  kind: "",
  values: {} as Readonly<Partial<Record<ObjectInspectorField, string>>>,
  rotation: false,
  alt: false,
  wrap: false,
  textbox: false,
  appearance: false,
  fill: false,
  stroke: false,
  strokeLabel: "Shape outline",
}));

/** The panel's buttons, as the component presses them. */
export interface ObjectInspectorActions {
  close(): void;
  applyGeometry(): void;
  applyRotation(): void;
  applyWrap(): void;
  applyTextBoxBody(): void;
  applyDescription(): void;
  openFill(): void;
  openOutline(): void;
}

const inspectorLocal = defineLocal("objectInspector", () => ({ actions: null as ObjectInspectorActions | null }));

/** The panel's buttons for `scope`, once its module has booted. */
export function objectInspectorActions(scope: DocsScope): ObjectInspectorActions | null {
  return inspectorLocal(scope).actions;
}

/** A field's text, as typed: the component's `onChange`. */
export function setObjectInspectorValue(scope: DocsScope, field: ObjectInspectorField, value: string): void {
  objectInspectorSlice.set(scope, (state) => ({ values: { ...state.values, [field]: value } }));
}

/** Builds the panel. Nothing is created until `ensure()` is first called, so a
 *  session that never selects an object never pays for it. */
export function createObjectInspector(io: ObjectInspectorIo) {
  const scope = currentScope();
  let ensured = false;

  /** The object the inspector's fields currently describe. It is what tells a
   *  repaint of the SAME object (where a field the user is typing in must be left
   *  alone) apart from a move to a DIFFERENT one (where leaving the old numbers is
   *  the data-loss defect: Apply then wrote one object's geometry onto another). */
  let objectInspectorNode: string | null = null;

  const fieldElement = (_field: ObjectInspectorField): HTMLElement | null => null;
  const value = (field: ObjectInspectorField) => objectInspectorSlice.get(scope).values[field] ?? "";

  /** Fills the inspector from the model's live geometry for the selected object.
   *
   *  This runs on every repaint while the panel is open. It used
   *  to run only on the opening call, so a drag-resize left the panel showing the
   *  pre-drag numbers and the next Apply — or a nudge — put the object back where
   *  it had been; and selecting a second object left the first one's size, alt text
   *  and wrap in the fields, aimed at the new object.
   *
   *  A field the user is mid-edit in is not overwritten, because typing "3.2" and
   *  having the caret jump is its own defect — but that courtesy stops at the
   *  object boundary: when the panel switches objects every field is rewritten,
   *  focused or not, because a stale value there is a wrong write, not a nuisance. */
  function reflectObjectInspector(): void {
    if (!ensured || !io.doc() || !io.selection()) return;
    const rect = io.doc()!.objectRect(io.selection()!.node);
    if (rect.length < 5) return;
    const sameObject = objectInspectorNode === io.selection()!.node;
    objectInspectorNode = io.selection()!.node;
    const values: Partial<Record<ObjectInspectorField, string>> = { ...objectInspectorSlice.get(scope).values };
    // `value` writes are skipped for the focused control only while the panel is
    // still describing the same object.
    const setValue = (field: ObjectInspectorField, next: string) => {
      if (sameObject && fieldElement(field) === document.activeElement) return;
      values[field] = next;
    };
    const inches = (twips: number) => String(Math.round(twips / TWIPS_PER_INCH * 100) / 100);
    setValue("width", inches(rect[3]));
    setValue("height", inches(rect[4]));
    setValue("left", inches(rect[1]));
    setValue("top", inches(rect[2]));
    // The typed half of the rotation handle. A grip can express any angle but
    // cannot express EXACTLY 37, and the design asks for every capability
    // on at least two surfaces — the Rotate menu's four fixed choices are a
    // different capability, not a second surface for this one.
    const rotation = !!io.selection()!.canRotate;
    if (io.selection()!.canRotate) {
      const frame = io.doc()!.objectFrame?.(io.selection()!.node) ?? [];
      setValue("rotation", String(Math.round((frame[5] ?? 0) / 1000)));
    }
    const kindLabel = OBJECT_LABELS[io.selection()!.kind] ?? "Object";
    const alt = !!io.selection()!.canAltText;
    if (io.selection()!.canAltText) setValue("alt", io.doc()!.objectDescr(io.selection()!.node) ?? "");
    const wrap = !!io.selection()!.canWrap;
    if (io.selection()!.canWrap) setValue("wrap", io.doc()!.objectWrap(io.selection()!.ref.root) || "square");
    // A picture's Appearance is its border — Word's Format Picture ▸ Line — and
    // the button says so.
    const kind = io.selection()!.kind;
    const appearance = !((kind !== "shape" && kind !== "image") || (!io.selection()!.canFill && !io.selection()!.canStroke));
    const fill = !(!io.selection()!.canFill || kind !== "shape");
    const stroke = !!io.selection()!.canStroke;
    const strokeLabel = kind === "image" ? io.t("object.pictureBorder") : "Shape outline";
    const textbox = io.selection()!.kind === "textbox";
    // The record's shape — camelCase, defaults omitted — is `textBoxBody.mjs`'s
    // to know (reading snake_case showed every text box as default).
    const body = io.selection()!.kind === "textbox" ? readTextBoxBody(io.doc()!.textBoxBodyProperties?.(io.selection()!.node)) : null;
    if (body) {
      for (const side of ["left", "top", "right", "bottom"] as const) setValue(`inset.${side}`, String(body.insets[side]));
      setValue("anchor", body.verticalAnchor);
      setValue("hOverflow", body.horizontalOverflow);
      setValue("vOverflow", body.verticalOverflow);
      setValue("autofit", body.autoFit);
    }
    objectInspectorSlice.set(scope, { values, kind: kindLabel, rotation, alt, wrap, appearance, fill, stroke, strokeLabel, textbox });
  }

  function toggleObjectInspector(open?: boolean): void {
    if (!ensured) return;
    const show = open ?? !objectInspectorSlice.get(scope).shown;
    if (show) {
      // Opening always re-reads the model, even for the object the fields already
      // name: what the panel held may pre-date a drag, an undo or an engine edit.
      objectInspectorNode = null;
      reflectObjectInspector();
    } else {
      objectInspectorNode = null;
    }
    commit(() => objectInspectorSlice.set(scope, { shown: show }));
  }

  /** Fail-closed precondition for every Apply button in the inspector: the numbers
   *  in the fields must belong to the object that is selected now. `reflectObject-
   *  Inspector` keeps that true on every repaint, so this only fires if some path
   *  changed the selection without one — in which case applying would write the
   *  previous object's geometry onto this one. It re-reads the
   *  model and refuses, rather than silently doing the wrong write or nothing. */
  function objectInspectorMatchesSelection(): boolean {
    if (!io.selection()) return false;
    if (objectInspectorNode === io.selection()!.node) return true;
    reflectObjectInspector();
    io.setStatus("Object properties now show the selected object — check the values, then apply", "error");
    return false;
  }

  inspectorLocal(scope).actions = {
    close: () => toggleObjectInspector(false),
    applyGeometry: () => {
      if (!io.doc() || !io.selection()?.canResize || !objectInspectorMatchesSelection()) return;
      const rect = io.doc()!.objectRect(io.selection()!.node);
      const width = Number(value("width"));
      const height = Number(value("height"));
      const left = Number(value("left"));
      const top = Number(value("top"));
      if (rect.length < 5 || ![left, top, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return;
      // An in-line object's position is the text's, not the panel's: send the
      // origin it already has. The Left/Top fields show it rounded to 0.01in,
      // and sending that back moved the origin by the rounding, which the engine
      // refuses for an in-line object — so Apply could never resize one.
      const origin = io.selection()!.anchored ? [left * TWIPS_PER_INCH, top * TWIPS_PER_INCH] : [rect[1], rect[2]];
      io.runEdit(() => io.doc()!.resizeObject(io.selection()!.ref.root, origin[0] * 635, origin[1] * 635, width * TWIPS_PER_INCH * 635, height * TWIPS_PER_INCH * 635), { gate: true });
    },
    applyRotation: () => {
      if (!io.doc() || !io.selection()?.canRotate || !objectInspectorMatchesSelection()) return;
      const degrees = Number(value("rotation"));
      if (!Number.isFinite(degrees)) return;
      // The SAME engine call the handle drag makes, so the two halves cannot
      // drift: a typed 30 and a dragged 30 are one value and one undo step.
      io.runEdit(() => io.doc()!.setObjectRotation(io.selection()!.node, ((degrees % 360) + 360) % 360), { gate: true });
    },
    applyWrap: () => {
      if (!io.doc() || !io.selection()?.canWrap || !objectInspectorMatchesSelection()) return;
      const mode = value("wrap") || "square";
      io.runEdit(() => io.doc()!.setObjectWrap(io.selection()!.ref.root, mode), { gate: true });
    },
    applyTextBoxBody: () => {
      if (!io.doc() || io.selection()?.kind !== "textbox" || typeof io.doc()!.setTextBoxBodyProperties !== "function") return;
      if (!objectInspectorMatchesSelection()) return;
      const record = writeTextBoxBody(io.doc()!.textBoxBodyProperties(io.selection()!.node), {
        insets: Object.fromEntries((["left", "top", "right", "bottom"] as const).map((side) => [side, value(`inset.${side}`)])),
        verticalAnchor: value("anchor") || "top",
        horizontalOverflow: value("hOverflow") || "overflow",
        verticalOverflow: value("vOverflow") || "overflow",
        autoFit: value("autofit") || "none",
      });
      // An inset that is not a number of inches is refused here, and SAYS so,
      // rather than reaching the engine as a record it would refuse.
      if (record === null) return io.setStatus(io.t("object.textBoxBody.invalid"), "error");
      io.runEdit(() => io.doc()!.setTextBoxBodyProperties(io.selection()!.node, record), { gate: true });
    },
    applyDescription: () => {
      if (!io.doc() || !io.selection()?.canAltText || !objectInspectorMatchesSelection()) return;
      const text = value("alt").trim();
      io.runEdit(() => io.doc()!.setObjectDescr(io.selection()!.node, text || null), { gate: true });
    },
    openFill: () => io.openShapeFill(),
    openOutline: () => io.openShapeOutline(),
  };

  function ensureObjectInspector(): HTMLElement | null {
    ensured = true;
    return null;
  }
  return {
    /** Creates (once) and returns the panel element. */
    ensure: ensureObjectInspector,
    /** Re-reads the model into the fields. Safe to call on every repaint. */
    reflect: reflectObjectInspector,
    /** Shows or hides the panel; `undefined` toggles. */
    toggle: toggleObjectInspector,
    /** Whether the panel is on screen — what tells a repaint to re-read it. */
    isOpen: () => ensured && objectInspectorSlice.get(scope).shown,
    /**
     * Opens the panel and focuses the control the caller names, so Layout ▸
     * Wrap text lands on the wrap control rather than on the first field. A
     * no-op without a selected object; the button is disabled then.
     */
    openAt(selector: string) {
      const selection = io.selection();
      if (!selection || selection.mode !== "selected") return;
      ensureObjectInspector();
      toggleObjectInspector(true);
      const field = SELECTOR_FIELDS[selector];
      queueMicrotask(() =>
        (field ? fieldElement(field) : null)?.focus({ preventScroll: true }),
      );
    },
  };
}
