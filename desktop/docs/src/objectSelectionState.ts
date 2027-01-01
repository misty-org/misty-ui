// SPDX-License-Identifier: Apache-2.0

export interface ObjectSelectionHost {
  dataset: DOMStringMap;
}

export interface ObjectSelectionRef {
  surface: string;
  root: string;
  subject: string;
  path: ReadonlyArray<string | number>;
}

export interface ObjectSelectionInfo {
  node: string;
  ref: ObjectSelectionRef;
  kind: string;
  mode: string;
  [capability: string]: unknown;
}

export interface ObjectShapeFormatInfo {
  fill?: string | null;
  outline?: string | null;
  outlineWidthEmu?: number | null;
}

const SELECTION_KEYS: readonly string[] = [
  "objectSelected",
  "objectSurface",
  "objectRoot",
  "objectSubject",
  "objectPath",
  "objectKind",
  "objectMode",
  "objectCapabilities",
];

const SHAPE_KEYS: readonly string[] = ["shapeFill", "shapeOutline", "shapeOutlineWidth"];

export function reflectObjectSelection(
  host: ObjectSelectionHost,
  selection: ObjectSelectionInfo | null | undefined,
  capabilityKeys: readonly string[],
): void {
  if (!selection) {
    for (const key of SELECTION_KEYS) delete host.dataset[key];
    return;
  }
  host.dataset.objectSelected = selection.node;
  host.dataset.objectSurface = selection.ref.surface;
  host.dataset.objectRoot = selection.ref.root;
  host.dataset.objectSubject = selection.ref.subject;
  host.dataset.objectPath = selection.ref.path.join(".");
  host.dataset.objectKind = selection.kind;
  host.dataset.objectMode = selection.mode;
  host.dataset.objectCapabilities = capabilityKeys.filter((key) => selection[key]).join(",");
}

export function reflectShapeFormat(host: ObjectSelectionHost, format: ObjectShapeFormatInfo | null | undefined): void {
  if (!format) {
    for (const key of SHAPE_KEYS) delete host.dataset[key];
    return;
  }
  host.dataset.shapeFill = format.fill ?? "none";
  host.dataset.shapeOutline = format.outline ?? "none";
  host.dataset.shapeOutlineWidth =
    format.outlineWidthEmu == null ? "none" : String(format.outlineWidthEmu);
}
