// SPDX-License-Identifier: Apache-2.0

import { refusalSentence } from "./protectionRefusals";
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { capabilityRefusal, createRefusedDrag, readCapabilityReasons } from "./objectRefusal";
import { createKeyboardObjectMove, createObjectTextDrag, type TextMoveSelection } from "./objectTextMove";
import { canChangePicture } from "./pictureReplace";
import { OBJECT_LABELS, escapeClimbsToGroup, groupClickAction, nextObjectIndex, traversalAnnouncement, traversalRoot } from "./objectTraversal";
import { reflectEnablement } from "./controlReasons";
import { formatShortcut } from "./keyboard";
import { registerModal } from "./modal";
import { beginGripDrag, cropFromDrag, keptRect, paintCropChrome } from "./objectCropChrome";
import { createObjectResizeDrag, sizeLabel as resizeSizeLabel } from "./objectResizeDrag";
import { createObjectRotateDrag } from "./objectRotateDrag";
import { createObjectArrangeCommands } from "./objectArrangeCommands";
import { createObjectBar } from "./objectBar";
import { createObjectInspector } from "./objectInspector";
import { readPosition, readTransform } from "./objectArrange";
import { SHAPE_PRESETS } from "./shapeCatalogue";
import { createShapeDrawMode } from "./shapeDrawMode";
import { reflectObjectSelection, reflectShapeFormat } from "./objectSelectionState";
import { t } from "./i18n";
import { insertChartAtCaret } from "./chartInsert";
import { createChartSurface } from "./chartSurface";
import { createObjectPresence } from "./objectPresence";
import { editorSignal } from "./domRoot";

export interface ObjectsPage {
  overlay?: HTMLElement | null;
  pageNumber: number;
}

export interface ObjectReference {
  surface: string;
  root: string;
  subject: string;
  path: number[];
}

export interface ObjectSelection {
  node: string;
  ref: ObjectReference;
  kind: string;
  mode: string;
  anchored: boolean;
  canResize?: boolean;
  canRotate?: boolean;
  canMove?: boolean;
  canWrap?: boolean;
  canDelete?: boolean;
  canAltText?: boolean;
  canCrop?: boolean;
  canFill?: boolean;
  canStroke?: boolean;
  canEditText?: boolean;
  canMoveInText?: boolean;
  locksAspectRatio?: boolean;
  [key: string]: unknown;
}

export interface ObjectEntry {
  node: string;
  kind: string;
  anchored: boolean;
  [key: string]: unknown;
}

export interface CropValues {
  l: number;
  t: number;
  r: number;
  b: number;
}

export interface ObjectCropSession {
  node: string;
  box: [number, number, number, number];
  crop: CropValues;
  handleDrag: {
    handleKind: number;
    page: ObjectsPage;
    startClientX: number;
    startClientY: number;
    startCrop: CropValues;
  } | null;
}

export interface RunEditOptions {
  gate?: boolean;
  [key: string]: unknown;
}

export interface EditorObjectsEd {
  doc: WasmDocument | null;
  objectSelection: ObjectSelection | null;
  objectCropSession: ObjectCropSession | null;
  reviewMode: string;
  readOnlyReason: string;
  pages: ObjectsPage[];
  pagesEl: HTMLElement;
  viewportEl: HTMLElement;
  measurement: Parameters<typeof resizeSizeLabel>[3];
  selection: { anchor: { node: string; offset: number }; focus: { node: string; offset: number } } | null;
  pendingFormat: unknown;
  tableRange: { clear(): void };
  EDITOR_KEYBOARD_PLATFORM: string | undefined;
  shapeFillBtn: HTMLElement;
  shapeOutlineBtn: HTMLElement;
  objectPositionBtn: HTMLElement;
  objectArrangeBtn: HTMLElement;
  objectRotateBtn: HTMLElement;
  pictureReplace: { choose(): unknown };
  blockMutationInViewing(): boolean;
  setStatus(text: string, kind?: string): void;
  focusEditorSurface(): void;
  drawSelection(): void;
  place(rect: ArrayLike<number>, className: string): void;
  scaleOf(page: ObjectsPage): { rect: DOMRect; sx: number; sy: number };
  runEdit(thunk: () => EditResult, options?: RunEditOptions): Promise<boolean>;
  snapContextFor(page: ObjectsPage): ReturnType<Parameters<typeof createObjectResizeDrag>[0]["snapContextFor"]> | null;
  paintSnapGuides(drag: unknown, guides: unknown): void;
  clearSnapGuides(drag: unknown): void;
  hideLinkChip(): void;
  resetPointerGesture(): void;
  pageFromClientPoint: Parameters<typeof createObjectTextDrag>[0]["pageAt"];
  pointToTwip(page: ObjectsPage, event: { clientX: number; clientY: number }): { x: number; y: number };
  objectEditBlocked(): boolean;
  clearObjectStatus(): void;
  selectedShapeFormat(): Parameters<typeof reflectShapeFormat>[1];
  setObjectWrap(mode: string): unknown;
  openAltTextDialog(): unknown;
  deleteSelectedObject(): unknown;
  reflectShapeSwatches(): void;
  labelledObjectMenuButton(button: HTMLElement): HTMLElement;
  applyEditResult(result: EditResult, options?: { keepView?: boolean }): Promise<unknown>;
  showContextMenu(x: number, y: number, options: { surface?: string; commands?: unknown }): void;
  selectRibbonTab(name: string): void;
  insertShapeObject(token: string, rect: unknown): Promise<unknown> | unknown;
  scrollOverlayIntoView(el: Element | null): void;
  pointInsideObject(node: string, page: ObjectsPage, x: number, y: number): boolean;
  startObjectMove(event: PointerEvent | MouseEvent, page: ObjectsPage, node: string): void;
}

export function createObjects(ed: EditorObjectsEd) {
  function enterCropMode() {
    if (!ed.doc || !ed.objectSelection || !ed.objectSelection.canCrop) return;
    if (ed.objectCropSession) {
      commitCrop();
      return;
    }
    if (ed.reviewMode === "viewing") {
      ed.blockMutationInViewing();
      return;
    }
    if (ed.reviewMode === "suggesting") {
      ed.setStatus("Cropping an image is not tracked; switch to Editing to crop it", "error");
      return;
    }
    const rect = ed.doc.objectRect(ed.objectSelection.node);
    if (rect.length < 5) return;
    const [, x, y, w, h] = rect;
    const authoredCrop = ed.doc.objectCrop?.(ed.objectSelection.node);
    const cropValues = authoredCrop && authoredCrop.length === 4
      ? authoredCrop
      : [0, 0, 0, 0];
    ed.objectCropSession = {
      node: ed.objectSelection.node,
      box: [x, y, w, h],
      crop: { l: cropValues[0], t: cropValues[1], r: cropValues[2], b: cropValues[3] },
      handleDrag: null,
    };
    ed.focusEditorSurface();
    ed.drawSelection();
    updateObjectContextBar();
    ed.setStatus("Drag the handles to crop · Enter to apply · Esc to cancel");
  }

  function paintObjectCrop() {
    const s = ed.objectCropSession as ObjectCropSession;
    const rectFlat = (ed.doc as WasmDocument).objectRect(s.node);
    if (rectFlat.length < 5) return;
    s.box = [rectFlat[1], rectFlat[2], rectFlat[3], rectFlat[4]];
    const [bx, by, bw, bh] = s.box;
    const pageNumber = rectFlat[0];
    const page = ed.pages[pageNumber - 1];
    if (!page?.overlay) return;
    ed.place([pageNumber, bx, by, bw, bh], "object-outline");
    const kept = keptRect(s.box, s.crop);
    paintCropChrome(page.overlay, s.box, s.crop, ed.scaleOf(page), {
      sizeLabel: sizeLabel(kept.w, kept.h),
      onGripDown: (event: PointerEvent, kind: number) => startCropHandleDrag(event, page, kind),
    });
  }

  function startCropHandleDrag(event: PointerEvent, page: ObjectsPage, handleKind: number) {
    if (!ed.objectCropSession) return;
    ed.objectCropSession.handleDrag = {
      handleKind,
      page,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startCrop: { ...ed.objectCropSession.crop },
    };
    beginGripDrag(event, {
      onMove: updateCropHandleDrag,
      onEnd: (cancelled: boolean) => {
        if (!ed.objectCropSession) return;
        if (cancelled) ed.objectCropSession.crop = ed.objectCropSession.handleDrag?.startCrop ?? ed.objectCropSession.crop;
        ed.objectCropSession.handleDrag = null;
        if (cancelled) ed.drawSelection();
      },
    });
  }

  function updateCropHandleDrag(event: PointerEvent) {
    const s = ed.objectCropSession;
    if (!s || !s.handleDrag) return;
    const drag = s.handleDrag;
    const [, , bw, bh] = s.box;
    const { sx, sy } = ed.scaleOf(drag.page);
    const dxFrac = bw > 0 ? (event.clientX - drag.startClientX) / sx / bw : 0;
    const dyFrac = bh > 0 ? (event.clientY - drag.startClientY) / sy / bh : 0;
    s.crop = cropFromDrag(drag.startCrop, drag.handleKind, dxFrac, dyFrac);
    ed.drawSelection();
    event.preventDefault();
  }

  function commitCrop() {
    const s = ed.objectCropSession;
    if (!s) return;
    const { l, t, r, b } = s.crop;
    const node = s.node;
    const cropped = l > 0.0005 || t > 0.0005 || r > 0.0005 || b > 0.0005;
    ed.objectCropSession = null;
    ed.runEdit(() => (ed.doc as WasmDocument).setImageCrop(node, cropped ? new Float64Array([l, t, r, b]) : null), { gate: true }).then(() => {
      updateObjectContextBar();
      ed.setStatus(cropped ? "Image cropped" : "");
    });
  }

  function cancelCrop() {
    if (!ed.objectCropSession) return;
    ed.objectCropSession = null;
    ed.drawSelection();
    updateObjectContextBar();
    ed.setStatus("");
  }

  const gestureIo = {
    doc: () => ed.doc,
    selection: () => ed.objectSelection,
    scaleOf: (page: unknown) => ed.scaleOf(page as ObjectsPage),
    runEdit: (thunk: () => unknown, options?: object) => ed.runEdit(thunk as () => EditResult, options as RunEditOptions),
    setStatus: (text: string, kind?: string) => ed.setStatus(text, kind),
    t,
    drawSelection: () => ed.drawSelection(),
    focusEditorSurface: () => ed.focusEditorSurface(),
    reviewMode: () => ed.reviewMode,
    blockMutationInViewing: () => ed.blockMutationInViewing(),
  };
  const objectResize = createObjectResizeDrag({
    ...gestureIo,
    measure: () => ed.measurement,
    snapContextFor: (page) => ed.snapContextFor(page as ObjectsPage) ?? undefined,
    paintSnapGuides: (drag: unknown, guides: unknown) => ed.paintSnapGuides(drag, guides),
    clearSnapGuides: (drag: unknown) => ed.clearSnapGuides(drag),
    hideLinkChip: () => ed.hideLinkChip(),
    resetPointerGesture: () => ed.resetPointerGesture(),
  });
  const objectRotate = createObjectRotateDrag({
    ...gestureIo,
    scaleOf: (page: unknown) => ed.scaleOf(page as ObjectsPage),
  });
  const refusedObjectDrag = createRefusedDrag({ setStatus: (text: string, kind?: string) => ed.setStatus(text, kind) });
  const objectTextIo = {
    doc: () => ed.doc!, pageAt: ed.pageFromClientPoint, pageByNumber: (n: number) => ed.pages[n - 1], pointToTwip: (page: unknown, event: { clientX: number; clientY: number }) => ed.pointToTwip(page as ObjectsPage, event), scaleOf: (page: unknown) => ed.scaleOf(page as ObjectsPage), platform: ed.EDITOR_KEYBOARD_PLATFORM ?? "", t, viewport: () => ed.viewportEl,
    blocked: () => ed.objectEditBlocked(), runEdit: (thunk: () => EditResult, options?: RunEditOptions) => ed.runEdit(thunk, options), setStatus: (text: string, kind?: string) => ed.setStatus(text, kind),
    select: (node: string, held: TextMoveSelection) => {
      const h = held as { kind?: string; ref?: ObjectReference; anchored?: boolean };
      selectObject(node, h.kind ?? "", null, false, { ...h, ref: { ...(h.ref ?? { surface: "", path: [] }), root: node, subject: node } });
    },
    caret: () => ed.selection?.focus ?? null,
    selection: () => (ed.objectSelection?.mode === "selected" ? ed.objectSelection : null),
    leaveObject: () => { ed.objectSelection = null; ed.clearObjectStatus(); ed.drawSelection(); },
    refusal: (held: TextMoveSelection | Record<string, unknown>) => {
      const h = held as { anchored?: boolean; capabilityReasons?: Record<string, string> };
      return capabilityRefusal(h, h.anchored ? "canMove" : "canMoveInText", refusalSentence);
    },
  };
  const objectTextDrag = createObjectTextDrag(objectTextIo);
  const keyboardObjectMove = createKeyboardObjectMove(objectTextIo);
  const cropKeyIo = {
    get session() { return ed.objectCropSession; },
    commit: () => commitCrop(),
    cancel: () => cancelCrop(),
    redraw: () => ed.drawSelection(),
    nothingToMove: () => ed.setStatus(t("object.crop.nothingToMove")),
  };
  const sizeLabel = (widthTwip: number, heightTwip: number) =>
    resizeSizeLabel(t, widthTwip, heightTwip, ed.measurement);

  function updateObjectSelectionState() {
    reflectObjectSelection(ed.pagesEl, ed.objectSelection, OBJECT_CAPABILITY_KEYS);
    reflectShapeFormatState();
  }

  function reflectShapeFormatState() {
    reflectShapeFormat(ed.pagesEl, ed.objectSelection?.canFill || ed.objectSelection?.canStroke ? ed.selectedShapeFormat() : null);
  }

  const objectInspector = createObjectInspector({
    doc: () => ed.doc,
    selection: () => ed.objectSelection,
    runEdit: (thunk: () => unknown, options?: RunEditOptions) => ed.runEdit(thunk as () => EditResult, options),
    setStatus: (text: string, kind?: string) => ed.setStatus(text, kind),
    openShapeFill: () => ed.shapeFillBtn?.click(),
    openShapeOutline: () => ed.shapeOutlineBtn?.click(),
    t,
  });
  const toggleObjectInspector = (open?: boolean) => objectInspector.toggle(open);

  const objectBar = createObjectBar({
    doc: () => ed.doc,
    selection: () => ed.objectSelection,
    pages: () => ed.pages,
    scaleOf: (page: unknown) => ed.scaleOf(page as ObjectsPage),
    viewportRect: () => ed.viewportEl.getBoundingClientRect(),
    t,
    croppingNode: () => ed.objectCropSession?.node ?? null,
    arrangeState: () => arrangeState(),
    ensureInspector: () => objectInspector.ensure(),
    toggleInspector: (open?: boolean) => objectInspector.toggle(open),
    inspectorOpen: () => objectInspector.isOpen(),
    reflectInspector: () => objectInspector.reflect(),
    setWrap: (mode: string) => ed.setObjectWrap(mode),
    openAltText: () => ed.openAltTextDialog(),
    openChartData: () => chartSurface.openData(),
    enterCrop: () => enterCropMode(),
    canChangePicture,
    changePicture: () => ed.pictureReplace.choose(),
    deleteObject: () => ed.deleteSelectedObject(),
    reflectShapeSwatches: () => ed.reflectShapeSwatches(),
    fillButton: () => ed.shapeFillBtn,
    outlineButton: () => ed.shapeOutlineBtn,
    positionButton: () => ed.labelledObjectMenuButton(ed.objectPositionBtn),
    arrangeButton: () => ed.labelledObjectMenuButton(ed.objectArrangeBtn),
    rotateButton: () => ed.labelledObjectMenuButton(ed.objectRotateBtn),
  });
  const updateObjectContextBar = () => (objectBar.update(), chartSurface.sync());
  const chartSurface = createChartSurface({
    doc: () => ed.doc,
    selection: () => ed.objectSelection,
    blocked: () => ed.objectEditBlocked(),
    blockedReason: () => ed.readOnlyReason || (ed.reviewMode === "viewing" ? t("chart.reason.viewing") : ed.reviewMode === "suggesting" ? t("chart.reason.suggesting") : ""),
    apply: (result: unknown) => ed.applyEditResult(result as EditResult, { keepView: true }),
    setStatus: (text: string, kind?: string) => ed.setStatus(text, kind),
    returnFocus: () => ed.focusEditorSurface(),
    registerModal,
    showMenu: (button: HTMLElement, commands: unknown) => { const box = button.getBoundingClientRect(); ed.showContextMenu(box.left, box.bottom, { surface: "ribbon", commands }); },
    reflectTab: (tab: HTMLElement, state: { enabled: boolean; reasonKey: string }) => reflectEnablement(tab, state, ed.EDITOR_KEYBOARD_PLATFORM),
    selectTab: (name: string) => ed.selectRibbonTab(name),
    t,
  });
  const insertChartWithData = (kind?: unknown) => chartSurface.insertAndOpen(() => insertChartAtCaret({ doc: ed.doc, caret: ed.selection?.focus, blocked: ed.blockMutationInViewing, suggesting: () => ed.reviewMode === "suggesting", status: ed.setStatus, apply: ed.applyEditResult, kind: typeof kind === "string" ? kind : undefined }), (chart) => selectObject(chart.node, chart.kind, null, Boolean(chart.anchored), chart));
  const positionObjectContextBar = () => objectBar.reposition();

  function arrangeState() {
    const selection = ed.objectSelection;
    if (!ed.doc || !selection || selection.mode !== "selected") return null;
    const root = selection.ref.root;
    const read = readPosition(ed.doc.objectPosition?.(root) ?? "");
    if (!read.object) return null;
    return {
      root,
      node: selection.node,
      read,
      wrap: read.floating ? ed.doc.objectWrap(root) : "",
      transform: readTransform(ed.doc.objectTransform?.(selection.node) ?? ""),
    };
  }

  const objectArrange = createObjectArrangeCommands({
    doc: () => ed.doc,
    selection: () => ed.objectSelection,
    state: () => arrangeState(),
    runEdit: (thunk: () => unknown, options?: RunEditOptions) => ed.runEdit(thunk as () => EditResult, options),
    setStatus: (text: string, kind?: string) => ed.setStatus(text, kind),
    select: (entry: ObjectEntry) => selectObject(entry.node, entry.kind, null, entry.anchored, entry),
    t,
    modifier: formatShortcut("⌘"),
  });

  const shapeDrawMode = createShapeDrawMode({
    pointToTwip: (page, event) => ed.pointToTwip(page as unknown as ObjectsPage, event),
    scaleOf: (page) => ed.scaleOf(page as unknown as ObjectsPage),
    outlineFor: (token: string) => SHAPE_PRESETS.find((shape: { token: string; outline?: unknown }) => shape.token === token)?.outline ?? null,
    insert: (token: string, rect: unknown) => void ed.insertShapeObject(token, rect),
    setStatus: (text: string, kind?: string) => ed.setStatus(text, kind),
    t,
  });

  ed.viewportEl.addEventListener("scroll", positionObjectContextBar, { passive: true });
  window.addEventListener("scroll", positionObjectContextBar, { passive: true, signal: editorSignal() });
  window.addEventListener("resize", positionObjectContextBar, { signal: editorSignal() });

  const OBJECT_CAPABILITY_KEYS = [
    "canResize",
    "canRotate",
    "canMove",
    "canWrap",
    "canDelete",
    "canAltText",
    "canCrop",
    "canFill",
    "canStroke",
    "canEditText",
    "canMoveInText",
  ];

  function objectCapabilities(source: object | null | undefined): { canMove?: boolean; [key: string]: unknown } {
    if (source && OBJECT_CAPABILITY_KEYS.some((key) => key in source)) {
      const bag = source as Record<string, unknown>;
      const reasons = { capabilityReasons: readCapabilityReasons(source), locksAspectRatio: bag.locksAspectRatio === true };
      return Object.assign(Object.fromEntries(OBJECT_CAPABILITY_KEYS.map((key) => [key, bag[key] === true])), reasons);
    }
    return Object.fromEntries(OBJECT_CAPABILITY_KEYS.map((key) => [key, false]));
  }

  function objectReference(source: object | null | undefined, node: string): ObjectReference {
    type RefSource = { ref?: RefSource; subject?: string; node?: string; surface?: string; root?: string; path?: ArrayLike<number> | Iterable<number> };
    const given = source as RefSource | null | undefined;
    const value = given?.ref ?? given;
    const subject = value?.subject || value?.node || node;
    return {
      surface: value?.surface || "body",
      root: value?.root || subject,
      subject,
      path: Array.from(value?.path ?? []),
    };
  }

  function selectObject(node: string, kind: string, anchor: { node: string; offset: number } | null, anchored = false, descriptor: object | null = null) {
    if (anchor) ed.selection = { anchor, focus: anchor };
    const ref = objectReference(descriptor, node);
    ed.objectSelection = {
      node: ref.subject,
      ref,
      kind,
      mode: "selected",
      anchored,
      ...objectCapabilities(descriptor),
    };
    ed.pendingFormat = null;
    ed.tableRange.clear();
    ed.drawSelection();
  }

  function selectedObjectContext() {
    if (!ed.objectSelection) return null;
    const { node, ref, kind, anchored, ...rest } = ed.objectSelection;
    return {
      surface: "object" as const,
      node,
      ref,
      kind,
      anchored,
      ...Object.fromEntries(OBJECT_CAPABILITY_KEYS.map((key) => [key, rest[key] === true])),
    };
  }

  const objectPresence = createObjectPresence(() => (ed.doc as WasmDocument).objectOrder());
  function documentHasObjects() {
    if (!ed.doc) return false;
    return objectPresence.has();
  }

  function traverseObjects(step: number) {
    if (!ed.doc) return;
    const inside = traversalRoot(ed.objectSelection?.ref);
    let objects: ObjectEntry[];
    try {
      objects = JSON.parse(inside ? ed.doc.objectDescendants(inside) : ed.doc.objectOrder());
    } catch {
      return;
    }
    if (!Array.isArray(objects) || objects.length === 0) return;
    const held = ed.objectSelection;
    const current = held
      ? objects.findIndex((entry) => entry.node === held.node)
      : -1;
    const next = nextObjectIndex(objects.length, current, step);
    const target = objects[next];
    selectObject(target.node, target.kind, null, target.anchored, target);
    ed.scrollOverlayIntoView(ed.pagesEl.querySelector(".overlay .object-outline"));
    ed.setStatus(traversalAnnouncement(target.kind, next, objects.length, Boolean(inside)));
  }

  function climbOutOfGroup() {
    const ref = ed.objectSelection?.ref;
    if (!escapeClimbsToGroup(ref) || !ref) return false;
    let group: ObjectEntry | null = null;
    try {
      group = (JSON.parse((ed.doc as WasmDocument).objectOrder()) as ObjectEntry[]).find((entry) => entry.node === ref.root) ?? null;
    } catch {
      return false;
    }
    if (!group) return false;
    selectObject(
      group.node,
      group.kind,
      ed.selection?.focus || null,
      group.anchored,
      group,
    );
    return true;
  }

  function descendIntoSelectedGroup(object: { root: string; kind: string }, page: ObjectsPage, x: number, y: number, event: PointerEvent | MouseEvent) {
    const selection = ed.objectSelection;
    const held = selection?.ref;
    const onHeldChild =
      !!held && held.subject !== held.root && !!selection && ed.pointInsideObject(selection.node, page, x, y);
    const action = groupClickAction(held, object, onHeldChild);
    if (action === "keep") {
      const kept = ed.objectSelection as ObjectSelection;
      if (kept.canMove) ed.startObjectMove(event, page, kept.node);
      return true;
    }
    if (action !== "descend") return false;
    const child = (ed.doc as WasmDocument).objectDescendantAt(object.root, page.pageNumber, x, y);
    if (!child) return false;
    const node = child.node;
    const kind = child.kind;
    const anchored = child.anchored;
    const descriptor = { ...objectCapabilities(child), ...objectReference(child, node) };
    child.free?.();
    selectObject(node, kind, ed.selection?.focus || null, anchored, descriptor);
    if (descriptor.canMove) ed.startObjectMove(event, page, node);
    ed.setStatus(`${(OBJECT_LABELS as Record<string, string>)[kind] ?? "Object"} inside group selected`);
    return true;
  }

  function descendSelectedGroup() {
    if (!ed.doc || ed.objectSelection?.kind !== "group") return false;
    let descendants: ObjectEntry[];
    try {
      descendants = JSON.parse(ed.doc.objectDescendants(ed.objectSelection.ref.root));
    } catch {
      return false;
    }
    const target = Array.isArray(descendants) ? descendants[0] : null;
    if (!target) return false;
    selectObject(target.node, target.kind, null, target.anchored, target);
    ed.setStatus(`${(OBJECT_LABELS as Record<string, string>)[target.kind] ?? "Object"} inside group selected`);
    return true;
  }

  return {
    OBJECT_CAPABILITY_KEYS, arrangeState, cancelCrop, chartSurface, climbOutOfGroup, commitCrop,
    cropKeyIo, descendIntoSelectedGroup, descendSelectedGroup, documentHasObjects, enterCropMode,
    insertChartWithData, keyboardObjectMove, objectArrange, objectCapabilities, objectInspector,
    objectPresence, objectReference, objectResize, objectRotate, objectTextDrag, objectTextIo,
    paintObjectCrop, reflectShapeFormatState, refusedObjectDrag, selectObject,
    selectedObjectContext, shapeDrawMode, toggleObjectInspector, traverseObjects,
    updateObjectContextBar, updateObjectSelectionState,
  };
}
