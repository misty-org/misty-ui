// SPDX-License-Identifier: Apache-2.0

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

export type ObjectInspectorField =
  | "left" | "top" | "width" | "height" | "rotation" | "wrap" | "alt"
  | "inset.left" | "inset.top" | "inset.right" | "inset.bottom"
  | "anchor" | "hOverflow" | "vOverflow" | "autofit";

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

export function objectInspectorActions(scope: DocsScope): ObjectInspectorActions | null {
  return inspectorLocal(scope).actions;
}

export function setObjectInspectorValue(scope: DocsScope, field: ObjectInspectorField, value: string): void {
  objectInspectorSlice.set(scope, (state) => ({ values: { ...state.values, [field]: value } }));
}

export function createObjectInspector(io: ObjectInspectorIo) {
  const scope = currentScope();
  let ensured = false;

  let objectInspectorNode: string | null = null;

  const fieldElement = (_field: ObjectInspectorField): HTMLElement | null => null;
  const value = (field: ObjectInspectorField) => objectInspectorSlice.get(scope).values[field] ?? "";

  function reflectObjectInspector(): void {
    if (!ensured || !io.doc() || !io.selection()) return;
    const rect = io.doc()!.objectRect(io.selection()!.node);
    if (rect.length < 5) return;
    const sameObject = objectInspectorNode === io.selection()!.node;
    objectInspectorNode = io.selection()!.node;
    const values: Partial<Record<ObjectInspectorField, string>> = { ...objectInspectorSlice.get(scope).values };
    const setValue = (field: ObjectInspectorField, next: string) => {
      if (sameObject && fieldElement(field) === document.activeElement) return;
      values[field] = next;
    };
    const inches = (twips: number) => String(Math.round(twips / TWIPS_PER_INCH * 100) / 100);
    setValue("width", inches(rect[3]));
    setValue("height", inches(rect[4]));
    setValue("left", inches(rect[1]));
    setValue("top", inches(rect[2]));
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
    const kind = io.selection()!.kind;
    const appearance = !((kind !== "shape" && kind !== "image") || (!io.selection()!.canFill && !io.selection()!.canStroke));
    const fill = !(!io.selection()!.canFill || kind !== "shape");
    const stroke = !!io.selection()!.canStroke;
    const strokeLabel = kind === "image" ? io.t("object.pictureBorder") : "Shape outline";
    const textbox = io.selection()!.kind === "textbox";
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
      objectInspectorNode = null;
      reflectObjectInspector();
    } else {
      objectInspectorNode = null;
    }
    commit(() => objectInspectorSlice.set(scope, { shown: show }));
  }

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
      const origin = io.selection()!.anchored ? [left * TWIPS_PER_INCH, top * TWIPS_PER_INCH] : [rect[1], rect[2]];
      io.runEdit(() => io.doc()!.resizeObject(io.selection()!.ref.root, origin[0] * 635, origin[1] * 635, width * TWIPS_PER_INCH * 635, height * TWIPS_PER_INCH * 635), { gate: true });
    },
    applyRotation: () => {
      if (!io.doc() || !io.selection()?.canRotate || !objectInspectorMatchesSelection()) return;
      const degrees = Number(value("rotation"));
      if (!Number.isFinite(degrees)) return;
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
    ensure: ensureObjectInspector,
    reflect: reflectObjectInspector,
    toggle: toggleObjectInspector,
    isOpen: () => ensured && objectInspectorSlice.get(scope).shown,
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
