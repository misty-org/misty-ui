// SPDX-License-Identifier: Apache-2.0

import type { Caret, EditResult, ObjectHitPayload, WasmDocument } from "../pkg/misty_docs_wasm";
import { embedMarker, runsToHtml } from "./clipboard";
import { createTocNavigator } from "./tocNavigation";
import { edgeScrollStep } from "./edgeScroll";
import { t } from "./i18n";
import { createTouchSelection, pointerDragSelects } from "./touchSelection";
import { followExternalTarget } from "./linkTargets";
import { formatShortcut } from "./keyboard";
import { createPointerHover } from "./pointerHover";
import { createTableChrome } from "./tableChrome";
import { createTableGutter } from "./tableGutter";
import { tableDrawMode } from "./tableDrawMode";
import { installViewportFocusGuard } from "./viewportFocus";
import { createClickCounter, extendByUnit, extendsUnitSelection, pressUnitStands, unitForClickCount, unitRange } from "./unitSelection";
import { setRootStyle } from "./rootState";
import { linkChipHooks, linkChipSlice } from "./linkChipWiring";
import { commit, type DocsScope } from "./scope";

export interface PointerPage {
  pageNumber: number;
  wrap: HTMLElement | null;
  overlay?: HTMLElement | null;
  canvas?: HTMLCanvasElement | null;
  wTwip: number;
  hTwip: number;
}

export interface PointerPosition {
  node: string;
  offset: number;
}

export interface PointerSelection {
  anchor: PointerPosition;
  focus: PointerPosition;
}

export interface PointerLink {
  kind: string;
  url: string;
  anchor: string;
  tooltip: string;
  startNode: string;
  startOffset: number;
  endNode: string;
  endOffset: number;
  targetNode: string;
  targetOffset: number;
  targetPage: number;
}

export type PointerSelectionUnit = NonNullable<ReturnType<typeof unitForClickCount>>;

export type PointerUnitRange = ReturnType<typeof unitRange>;

export interface PointerGesture {
  page: PointerPage;
  clientX: number;
  clientY: number;
  lastClientX: number;
  lastClientY: number;
  moved: boolean;
  shift: boolean;
  runningBand: string | null;
  objectNode: string | null;
  cellAnchor: string;
  lastCellProbe: string;
  cellRange: boolean;
  unit?: PointerSelectionUnit;
  unitOrigin?: PointerUnitRange;
}

export interface PointerObjectSelection {
  mode: string;
  node: string;
  kind?: string;
  ref: { root: string };
  canCrop?: boolean;
  canEditText?: boolean;
}

export interface PointerDragSession {
  active(): boolean;
  update(event: PointerEvent): void;
  finish(event: PointerEvent): boolean;
  cancel(): void;
}

export interface EditorPointerEd {
  doc: WasmDocument | null;
  documentVersion: () => string;
  pages: PointerPage[];
  pagesEl: HTMLElement;
  viewportEl: HTMLElement;
  editorTextInputEl: HTMLElement | null;
  readonly scope: DocsScope;
  linkChip: HTMLElement;
  reviewInlineCard: HTMLElement | null;
  activeLink: PointerLink | null;
  reviewMode: string;
  readOnlyReason: unknown;
  formatPainter: unknown;
  runningEditBand: string | null;
  runningEditPage: number | null;
  objectSelection: PointerObjectSelection | null;
  objectCropSession: { handleDrag?: unknown } | null;
  objectMoveDrag: unknown;
  dragging: boolean;
  pendingFormat: unknown;
  pointerGesture: PointerGesture | null;
  selection: PointerSelection | null;
  selectionAutoScrollFrame: number;
  implicitCaretAt: unknown;
  tableRange: Parameters<typeof createTableGutter>[0]["range"] & {
    clear(): void;
    containsClientPoint(x: number, y: number): boolean;
    dragTo(cellAnchor: string, node: string, gesture: PointerGesture): boolean;
    get(): { anchorNode: string; focusNode: string } | null;
  };
  objectResize: PointerDragSession & { record(): ReturnType<Parameters<typeof createPointerHover>[0]["state"]>["resizeDrag"] };
  objectRotate: PointerDragSession;
  objectTextDrag: {
    dragging(): boolean;
    active(): boolean;
    arm(event: PointerEvent, page: PointerPage, selection: PointerObjectSelection | null): boolean;
    finish(event: PointerEvent): boolean;
    move(event: PointerEvent): boolean;
    cancel(): void;
  };
  refusedObjectDrag: {
    arm(event: PointerEvent, refusal: unknown): void;
    end(): void;
    move(event: PointerEvent): boolean;
  };
  objectTextIo: { refusal(descriptor: Record<string, unknown>): unknown };
  shapeDrawMode: {
    tryBeginDraw(page: PointerPage, event: PointerEvent): boolean;
    finish(): boolean;
    dragging(): boolean;
    update(event: PointerEvent): void;
  };
  objectArrange: {
    toggleMember(descriptor: { root: string; [key: string]: unknown }): void;
    clearMembers(): void;
    addText(): Promise<unknown>;
  };
  contentControls: { pressAt(anchor: PointerPosition): boolean };
  verticalGoal: { clear(): void };
  chartSurface: { openData(node: string): boolean };
  navigateToAnchor(node: string, offset: number, page: number): void;
  setStatus(message: string, kind?: string): void;
  pointToTwip(page: PointerPage, event: { clientX: number; clientY: number }): { x: number; y: number };
  scaleOf(page: PointerPage): { rect: DOMRect; sx: number; sy: number };
  runEdit(edit: () => unknown, options?: { gate?: boolean; keepView?: boolean }): Promise<boolean>;
  drawSelection(): void;
  pageFromClientPoint(x: number, y: number): PointerPage | null;
  paintOverlayLayer(): void;
  materializedPages(): Iterable<PointerPage>;
  pointInsideObject(node: string, page: PointerPage, x: number, y: number): boolean;
  objectCapabilities(object: ObjectHitPayload): { canMove?: boolean; [key: string]: unknown };
  objectReference(object: ObjectHitPayload, node: string): { root: string };
  anchorAt(page: PointerPage, event: { clientX: number; clientY: number }): PointerPosition | null;
  focusEditorSurface(): void;
  resetPointerGesture(): void;
  commitCrop(): void;
  descendIntoSelectedGroup(object: ObjectHitPayload, page: PointerPage, x: number, y: number, event: PointerEvent): unknown;
  selectObject(
    node: string,
    kind: string,
    anchor: PointerPosition | null,
    anchored: boolean,
    descriptor: Record<string, unknown>,
  ): void;
  startObjectMove(event: PointerEvent, page: PointerPage, node: string): void;
  clearObjectStatus(): void;
  updateObjectSelectionState(): void;
  updateObjectContextBar(): void;
  currentStoryKey(): unknown;
  toggleFormCheckboxAt(node: string, offset: number): boolean;
  runningBandAt(page: PointerPage, yTwip: number): string | null;
  syncActiveReviewCommentToCaret(anchor: PointerPosition): void;
  updateObjectMove(event: PointerEvent): void;
  clientPointEvent(x: number, y: number): { clientX: number; clientY: number };
  finishObjectMove(event: PointerEvent): boolean;
  paintFormatFromGesture(gesture: PointerGesture, event: PointerEvent): Promise<unknown> | unknown;
  pageIndexOfWrap(wrap: Element): number;
  navToPosition(position: Caret, extend: boolean): unknown;
  updateRunningMarker(page: PointerPage | null, event: MouseEvent): void;
  hideRunningMarker(): void;
  enterCropMode(): void;
  enterObjectEditMode(position: PointerPosition | null): void;
  editRunningContent(band: string, page: PointerPage): unknown;
  cancelObjectMove(): void;
  openLinkDialog(target: { node: string; start: number; end: number; link: PointerLink; text: string }): void;
  runToolbarEdit(edit: () => EditResult): unknown;
  closeReviewPopover(): void;
  closeReviewInlineCard(): void;
  setReviewMode(mode: string): void;
}

export function createPointer(ed: EditorPointerEd) {
  const scope = ed.scope;
  const tocNavigator = createTocNavigator({ doc: () => ed.doc, revision: ed.documentVersion });

  const tocEntryTargetAt = (node: string | undefined, offset: number | null | undefined = null) =>
    tocNavigator.targetAt(node, offset);

  function followTocEntry(node: string | undefined, offset: number | null | undefined = null) {
    const target = tocEntryTargetAt(node, offset);
    if (!target) return false;
    ed.navigateToAnchor(target.node, 0, 0);
    ed.setStatus(t("toc.jumpedTo", { heading: target.label }));
    return true;
  }

  function linkAt(page: PointerPage, event: MouseEvent): PointerLink | null | false {
    if (!ed.doc) return false;
    const { x, y } = ed.pointToTwip(page, event);
    const hit = ed.doc.linkAt(page.pageNumber, x, y);
    if (!hit) return null;
    const link = {
      kind: hit.kind,
      url: hit.url,
      anchor: hit.anchor,
      tooltip: hit.tooltip,
      startNode: hit.startNode,
      startOffset: hit.startOffset,
      endNode: hit.endNode,
      endOffset: hit.endOffset,
      targetNode: hit.targetNode,
      targetOffset: hit.targetOffset,
      targetPage: hit.targetPage,
    };
    hit.free();
    return link;
  }

  function hideLinkChip() {
    linkChipShownBy = null;
    ed.activeLink = null;
    linkChipSlice.set(ed.scope, { shown: false });
  }

  const pointerModeState = () => ({
    editsBlocked: ed.reviewMode === "viewing" || !!ed.readOnlyReason,
    geometryBlocked: ed.reviewMode !== "editing" || !!ed.readOnlyReason,
  });

  const tableChrome = createTableChrome({
    doc: () => ed.doc,
    pointToTwip: ed.pointToTwip,
    scaleOf: ed.scaleOf,
    state: pointerModeState,
    runEdit: (fn, options) => ed.runEdit(fn, options),
    status: (text, kind) => ed.setStatus(text, kind),
    t,
    repaint: () => ed.drawSelection(),
  });

  const tableGutter = createTableGutter({
    doc: () => ed.doc,
    chromeOf: (page) => tableChrome.chromeOf(page),
    pointToTwip: ed.pointToTwip,
    scaleOf: ed.scaleOf,
    pageFromClientPoint: ed.pageFromClientPoint,
    pages: () => ed.pages,
    state: pointerModeState,
    range: ed.tableRange,
    runEdit: (fn, options) => ed.runEdit(fn, options),
    status: (text, kind) => ed.setStatus(text, kind),
    t,
    repaint: () => ed.drawSelection(),
    repaintOverlay: () => ed.paintOverlayLayer(),
  });

  const pointerHover = createPointerHover({
    doc: () => ed.doc,
    pages: () => ed.pages,
    materializedPages: ed.materializedPages,
    pointToTwip: ed.pointToTwip,
    linkAt: (page, event) => linkAt(page, event as MouseEvent) || null,
    followHint: () => t("link.followHint", { key: formatShortcut("⌘") }),
    tocEntryAt: (node, offset) => !!tocEntryTargetAt(node, offset),
    pointInsideObject: ed.pointInsideObject,
    objectCapabilities: ed.objectCapabilities,
    tableBoundaryAt: (page, event) => tableChrome.targetKind(page, event as PointerEvent),
    tableGutterAt: (page, event) => tableGutter.targetKind(page, event),
    state: () => ({
      formatPainting: !!ed.formatPainter,
      ...pointerModeState(),
      inRunningStory: !!ed.runningEditBand,
      insideObjectNode: ed.objectSelection?.mode === "editing" ? ed.objectSelection.node : null,
      resizeDrag: ed.objectResize.record(),
      cropDrag: ed.objectCropSession?.handleDrag ?? null,
      moveDrag: ed.objectMoveDrag ?? (ed.objectTextDrag.dragging() || null),
      tableDrag: tableChrome.dragKind(),
      tableStripDrag: tableGutter.dragKind(),
      textDrag: ed.dragging,
    }),
  });

  function showLinkChipAt(page: PointerPage, event: MouseEvent) {
    const link = linkAt(page, event);
    if (!link) {
      hideLinkChip();
      return false;
    }
    return showLinkChip(link, event);
  }

  let linkChipShownBy: Event | null = null;

  function showLinkChip(link: PointerLink, event: MouseEvent) {
    ed.activeLink = link;
    linkChipShownBy = event;
    ed.pendingFormat = null;

    const internal = link.kind === "internal";
    const resolved = !internal || (!!link.targetNode && !!link.targetPage);
    const target = internal ? `#${link.anchor}` : link.url;
    commit(() => linkChipSlice.set(ed.scope, {
      kind: link.tooltip || (internal ? "Document bookmark" : "External link"),
      target,
      action: internal ? (resolved ? "Jump" : "Missing") : "Open",
      resolved,
      internal,
      shown: true,
    }));

    const left = Math.max(12, Math.min(event.clientX - 18, window.innerWidth - 260));
    let top = event.clientY + 14;
    if (top + 40 > window.innerHeight - 12) top = event.clientY - 40 - 14;
    if (ed.linkChip?.style) {
      ed.linkChip.style.left = `${Math.round(left)}px`;
      ed.linkChip.style.top = `${Math.max(12, Math.round(top))}px`;
    }
    return true;
  }

  function activateLink(link: PointerLink | null | false) {
    if (!link) return false;
    hideLinkChip();

    if (link.kind === "internal") {
      if (!link.targetNode || !link.targetPage) {
        ed.setStatus(`Bookmark “${link.anchor}” was not found`, "error");
        return true;
      }
      ed.navigateToAnchor(link.targetNode, link.targetOffset, link.targetPage);
      ed.setStatus(t("toc.jumpedTo", { heading: tocNavigator.headingAt(link.targetNode) ?? link.anchor }));
      return true;
    }

    followExternalTarget(link.url, ed.setStatus);
    return true;
  }

  let unitClick: PointerSelectionUnit | null = null;
  let unitExtension: { unit: PointerSelectionUnit; origin: PointerUnitRange } | null = null;
  let unitPress: { anchor: PointerPosition; origin: PointerUnitRange } | null = null;
  const clickCounter = createClickCounter();
  const touchSelection = createTouchSelection({
    view: window,
    surface: ed.pagesEl,
    mount: scope.body,
    makeEl: (tag) => document.createElement(tag),
    enabled: () => !!ed.doc,
    pageAt: (x, y) => ed.pageFromClientPoint(x, y),
    scaleOf: (page) => ed.scaleOf(page as PointerPage),
    anchorAt: (page, event) => ed.anchorAt(page as PointerPage, event),
    caretRect: (at) => Array.from(ed.doc!.caretRect(at.node, at.offset)),
    wordAt: (node, offset) => Array.from(ed.doc!.wordAt(node, offset)),
    selection: () => ed.selection,
    setSelection: (next) => void (ed.selection = next),
    draw: ed.drawSelection,
    focus: ed.focusEditorSurface,
    cancelGesture: ed.resetPointerGesture,
  });

  function onPointerDown(page: PointerPage, event: PointerEvent) {
    if (event.button !== 0) return;
    unitClick = null;
    unitPress = null;
    const clicks = event.detail || clickCounter.press(event.clientX, event.clientY, event.timeStamp);
    if (ed.shapeDrawMode.tryBeginDraw(page, event)) return;
    if (tableDrawMode.tryBegin(page, event)) return;
    if (ed.objectCropSession) {
      event.preventDefault();
      ed.commitCrop();
      return;
    }
    focusAfterTap(event);
    hideLinkChip();
    pointerHover.clear();
    ed.pointerGesture = null;
    const { x, y } = ed.pointToTwip(page, event);
    const editingHere =
      ed.objectSelection?.mode === "editing" &&
      ed.pointInsideObject(ed.objectSelection.node, page, x, y);
    const object = editingHere ? null : ed.doc!.objectAt(page.pageNumber, x, y);
    const descended = object ? ed.descendIntoSelectedGroup(object, page, x, y, event) : null;
    if (descended) {
      object!.free?.();
      const childLink = linkAt(page, event);
      if (childLink) showLinkChip(childLink, event);
      event.preventDefault();
      return;
    }
    if (object) {
      const node = object.node;
      const kind = object.kind;
      const anchored = object.anchored;
      const descriptor = {
        ...ed.objectCapabilities(object),
        ...ed.objectReference(object, node),
      };
      object.free?.();
      const anchor = ed.anchorAt(page, event) || ed.selection?.focus || null;
      if ((event.metaKey || event.ctrlKey) && ed.objectSelection?.mode === "selected"
          && ed.objectSelection.ref.root !== descriptor.root) {
        ed.objectArrange.toggleMember(descriptor);
        ed.setStatus(t("object.addedToSelection"));
        ed.drawSelection();
        event.preventDefault();
        return;
      }
      ed.objectArrange.clearMembers();
      ed.selectObject(node, kind, anchor, anchored, descriptor);
      const objectLink = linkAt(page, event);
      if (objectLink) showLinkChip(objectLink, event);
      if (descriptor.canMove) ed.startObjectMove(event, page, node);
      else if (!ed.objectTextDrag.arm(event, page, ed.objectSelection)) ed.refusedObjectDrag.arm(event, ed.objectTextIo.refusal({ ...descriptor, anchored }));
      event.preventDefault();
      return;
    }
    if (tableGutter.tryBeginDrag(page, event)) return;
    if (tableChrome.tryBeginDrag(page, event)) return;
    tableChrome.noteTouch(page, event);
    const wasSelected = ed.objectSelection !== null;
    if (!editingHere) {
      ed.objectSelection = null;
      ed.clearObjectStatus();
      if (wasSelected) {
        ed.updateObjectSelectionState();
        ed.updateObjectContextBar();
      }
    }
    const storyBefore = ed.currentStoryKey();
    const anchor = ed.anchorAt(page, event);
    if (!anchor) {
      ed.updateObjectSelectionState();
      ed.updateObjectContextBar();
      return;
    }
    if (ed.toggleFormCheckboxAt(anchor.node, anchor.offset)) {
      event.preventDefault();
      return;
    }
    if (event.button === 0 && !event.shiftKey && ed.contentControls.pressAt(anchor)) {
      event.preventDefault();
      return;
    }
    ed.pendingFormat = null;
    ed.verticalGoal.clear();
    if (!ed.tableRange.containsClientPoint(event.clientX, event.clientY)) ed.tableRange.clear();
    ed.dragging = true;
    ed.pointerGesture = {
      page,
      clientX: event.clientX,
      clientY: event.clientY,
      lastClientX: event.clientX,
      lastClientY: event.clientY,
      moved: false,
      shift: event.shiftKey,
      runningBand: ed.runningEditBand,
      objectNode: editingHere ? ed.objectSelection!.node : null,
      cellAnchor: ed.doc!.inTable(anchor.node) ? anchor.node : "",
      lastCellProbe: "",
      cellRange: false,
    };
    const crossedStory = ed.currentStoryKey() !== storyBefore;
    const selectionBefore = ed.selection;
    ed.selection =
      event.shiftKey && ed.selection && !crossedStory
        ? { anchor: ed.selection.anchor, focus: anchor }
        : { anchor, focus: anchor };
    const unit = event.shiftKey || !pointerDragSelects(event) ? null : unitForClickCount(clicks);
    const band = unit ? ed.runningBandAt(page, y) : null;
    const entersBand = !!band && !(band === ed.runningEditBand && page.pageNumber === ed.runningEditPage);
    unitClick = unit && !entersBand ? unit : null;
    if (unitClick) {
      const origin = unitRange(ed.doc!, anchor, unitClick);
      ed.pointerGesture.unit = unitClick;
      ed.pointerGesture.unitOrigin = origin;
      ed.selection = { anchor: origin.start, focus: origin.end };
      unitExtension = { unit: unitClick, origin };
      unitPress = { anchor, origin };
    } else if (event.shiftKey && unitExtension && !crossedStory && extendsUnitSelection(selectionBefore, unitExtension.origin)) {
      ed.pointerGesture.unit = unitExtension.unit;
      ed.pointerGesture.unitOrigin = unitExtension.origin;
      ed.selection = extendByUnit(ed.doc!, unitExtension.origin, anchor, unitExtension.unit);
    } else {
      unitExtension = null;
    }
    ed.syncActiveReviewCommentToCaret(anchor);
    ed.drawSelection();
    if (pointerDragSelects(event)) startSelectionAutoScroll();
    event.preventDefault();
  }

  function onPointerMove(page: PointerPage, event: PointerEvent) {
    if (ed.objectTextDrag.active()) return;
    if (ed.objectMoveDrag) {
      ed.updateObjectMove(event);
      return;
    }
    if (ed.objectRotate.active()) {
      ed.objectRotate.update(event);
      return;
    }
    if (ed.objectResize.active()) {
      ed.objectResize.update(event);
      return;
    }
    if (tableChrome.dragging()) {
      tableChrome.moveDrag(event);
      return;
    }
    if (tableGutter.dragging()) {
      tableGutter.moveDrag(event);
      return;
    }
    if (ed.dragging && event.buttons === 0) {
      ed.resetPointerGesture();
      return;
    }
    if (!ed.dragging) {
      tableGutter.hover(page, event);
      pointerHover.schedule(page, event);
      return;
    }
    updateDragSelection(event);
  }

  function updateDragSelection(event: { clientX: number; clientY: number; pointerType?: string }) {
    if (!ed.dragging || !ed.pointerGesture || !ed.selection || !pointerDragSelects(event)) return;
    ed.pointerGesture.lastClientX = event.clientX;
    ed.pointerGesture.lastClientY = event.clientY;
    if (
      ed.pointerGesture &&
      Math.hypot(
        event.clientX - ed.pointerGesture.clientX,
        event.clientY - ed.pointerGesture.clientY,
      ) > 4
    ) {
      ed.pointerGesture.moved = true;
    }
    const page = ed.pageFromClientPoint(event.clientX, event.clientY);
    if (!page) return;
    const { x, y } = ed.pointToTwip(page, event);
    if (
      ed.pointerGesture.objectNode &&
      !ed.pointInsideObject(ed.pointerGesture.objectNode, page, x, y)
    ) {
      return;
    }
    if (ed.pointerGesture.runningBand) {
      const hit = ed.doc!.resolveClick(page.pageNumber, x, y);
      if (!hit) return;
      const sameStory = hit.band === ed.pointerGesture.runningBand && !!hit.node;
      hit.free?.();
      if (!sameStory) return;
    }
    const focus = ed.anchorAt(page, event);
    if (!focus) return;
    if (ed.tableRange.dragTo(ed.pointerGesture.cellAnchor, focus.node, ed.pointerGesture)) return syncSelectionToCellRange();
    ed.tableRange.clear();
    const { unit, unitOrigin } = ed.pointerGesture;
    ed.selection = unit ? extendByUnit(ed.doc!, unitOrigin!, focus, unit) : { anchor: ed.selection.anchor, focus };
    ed.drawSelection();
  }

  function syncSelectionToCellRange() {
    const range = ed.tableRange.get();
    if (!range) return;
    ed.selection = {
      anchor: { node: range.anchorNode, offset: 0 },
      focus: { node: range.focusNode, offset: 0 },
    };
    ed.drawSelection();
  }

  function startSelectionAutoScroll() {
    if (ed.selectionAutoScrollFrame) return;
    const tick = () => {
      ed.selectionAutoScrollFrame = 0;
      if (!ed.dragging || !ed.pointerGesture) return;
      const { dx, dy } = edgeScrollStep(ed.viewportEl.getBoundingClientRect(), ed.pointerGesture.lastClientX, ed.pointerGesture.lastClientY);
      if (dy !== 0 || dx !== 0) {
        const beforeTop = ed.viewportEl.scrollTop;
        const beforeLeft = ed.viewportEl.scrollLeft;
        if (dy !== 0) ed.viewportEl.scrollTop = Math.max(0, beforeTop + dy);
        if (dx !== 0) ed.viewportEl.scrollLeft = Math.max(0, beforeLeft + dx);
        if (ed.viewportEl.scrollTop !== beforeTop || ed.viewportEl.scrollLeft !== beforeLeft) {
          updateDragSelection(ed.clientPointEvent(ed.pointerGesture.lastClientX, ed.pointerGesture.lastClientY));
        }
      }

      ed.selectionAutoScrollFrame = requestAnimationFrame(tick);
    };
    ed.selectionAutoScrollFrame = requestAnimationFrame(tick);
  }

  function onPointerUp(event: PointerEvent) {
    setRootStyle("body", "cursor", "");
    ed.refusedObjectDrag.end();
    if (ed.objectTextDrag.finish(event)) return;
    if (ed.shapeDrawMode.finish()) return;
    if (tableDrawMode.finish()) return;
    if (ed.finishObjectMove(event)) return;
    if (ed.objectRotate.finish(event)) return;
    if (ed.objectResize.finish(event)) return;
    if (tableChrome.finishDrag(event)) return;
    if (tableGutter.finishDrag(event)) return;
    const gesture = ed.pointerGesture;
    ed.resetPointerGesture();
    if (ed.formatPainter && gesture) {
      void ed.paintFormatFromGesture(gesture, event);
      return;
    }
    if (
      gesture &&
      !gesture.shift &&
      !gesture.moved &&
      Math.hypot(event.clientX - gesture.clientX, event.clientY - gesture.clientY) <= 4
    ) {
      const link = linkAt(gesture.page, event);
      const follow = !!(event.ctrlKey || event.metaKey);
      if (link && follow) {
        activateLink(link);
      } else if (link && link.kind === "internal" && link.targetNode && link.targetPage) {
        activateLink(link);
      } else if (!link && followTocEntry(ed.selection?.focus?.node, ed.selection?.focus?.offset)) {
      } else {
        showLinkChipAt(gesture.page, event);
      }
    }
  }

  function selectionText() {
    if (!ed.selection) return;
    const { anchor, focus } = ed.selection;
    return ed.doc!.copyText(anchor.node, anchor.offset, focus.node, focus.offset);
  }

  function selectionRichHtml() {
    if (!ed.selection) return null;
    const { anchor, focus } = ed.selection;
    const runsJson = ed.doc!.copyRichRuns(anchor.node, anchor.offset, focus.node, focus.offset);
    const runs: Parameters<typeof runsToHtml>[0] = JSON.parse(runsJson);
    const outline: Parameters<typeof runsToHtml>[1] = JSON.parse(ed.doc!.copyBlockOutline(anchor.node, anchor.offset, focus.node, focus.offset));
    const structured = ed.doc!.copyStructured(anchor.node, anchor.offset, focus.node, focus.offset);
    if (structured) {
      const blocks = (JSON.parse(structured) as { blocks: unknown }).blocks;
      return embedMarker(JSON.stringify({ blocks, runs })) + runsToHtml(runs, outline);
    }
    if (!runs.length) return null;
    return embedMarker(runsJson) + runsToHtml(runs, outline);
  }

  async function copySelection(event: ClipboardEvent | null = null) {
    const text = selectionText();
    if (!text) return;
    const html = selectionRichHtml();
    if (event?.clipboardData) {
      event.preventDefault();
      event.clipboardData.setData("text/plain", text);
      if (html) event.clipboardData.setData("text/html", html);
      const n = text.length;
      ed.setStatus(`Copied ${n} character${n === 1 ? "" : "s"}`);
      return true;
    }
    try {
      if (html && (window as { ClipboardItem?: typeof ClipboardItem }).ClipboardItem) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/plain": new Blob([text], { type: "text/plain" }),
            "text/html": new Blob([html], { type: "text/html" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(text);
      }
      const n = text.length;
      ed.setStatus(`Copied ${n} character${n === 1 ? "" : "s"}`);
      return true;
    } catch (err) {
      console.warn("clipboard write failed:", err);
      ed.setStatus("Clipboard write was blocked by the browser", "err");
      return false;
    }
  }

  function pageFromEvent(event: Event) {
    const wrap = (event.target as Element).closest?.(".page-wrap");
    if (!wrap) return null;
    const idx = ed.pageIndexOfWrap(wrap);
    return ed.pages[idx] ?? null;
  }

  ed.pagesEl.addEventListener("pointerdown", (e) => {
    const page = pageFromEvent(e);
    if (page) onPointerDown(page, e);
  });
  function focusAfterTap(event: PointerEvent) {
    if (event.pointerType !== "touch") {
      ed.focusEditorSurface();
      return;
    }
    const x0 = event.clientX;
    const y0 = event.clientY;
    const t0 = performance.now();
    const finish = (tapped: boolean) => (e: PointerEvent) => {
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onCancel, true);
      if (!tapped || e.pointerId !== event.pointerId) return;
      if (Math.hypot(e.clientX - x0, e.clientY - y0) <= 10 && performance.now() - t0 <= 600) {
        ed.focusEditorSurface();
      }
    };
    const onUp = finish(true);
    const onCancel = finish(false);
    window.addEventListener("pointerup", onUp, { capture: true, signal: scope.signal });
    window.addEventListener("pointercancel", onCancel, { capture: true, signal: scope.signal });
  }

  installViewportFocusGuard({ viewport: ed.viewportEl, pages: ed.pagesEl, lastSheet: () => ed.pages[ed.pages.length - 1]?.wrap, focus: ed.focusEditorSurface, caretToEnd: (extend) => ed.doc && ed.navToPosition(ed.doc.lastPosition(), extend) });
  function promoteImplicitCaret() {
    if (!ed.implicitCaretAt) return;
    ed.implicitCaretAt = null;
    if (ed.doc) ed.drawSelection();
  }

  ed.pagesEl.addEventListener("focus", promoteImplicitCaret);
  if (ed.editorTextInputEl) ed.editorTextInputEl.addEventListener("focus", promoteImplicitCaret);
  ed.pagesEl.addEventListener("pointermove", (e) => {
    const page = pageFromEvent(e);
    if (page && !ed.dragging) onPointerMove(page, e);
    if (!ed.dragging) ed.updateRunningMarker(page, e);
  });
  ed.pagesEl.addEventListener("pointerleave", () => ed.hideRunningMarker());
  window.addEventListener("pointermove", (e) => {
    if (pointerHover.dragKind()) pointerHover.schedule(null, e);
    if (ed.refusedObjectDrag.move(e)) return;
    if (ed.objectTextDrag.move(e)) return;
    if (ed.shapeDrawMode.dragging()) {
      ed.shapeDrawMode.update(e);
      return;
    }
    if (tableDrawMode.dragging()) {
      tableDrawMode.update(e);
      return;
    }
    if (ed.objectMoveDrag) {
      ed.updateObjectMove(e);
      return;
    }
    if (ed.objectRotate.active()) {
      ed.objectRotate.update(e);
      return;
    }
    if (ed.objectResize.active()) {
      ed.objectResize.update(e);
      return;
    }
    if (tableChrome.dragging()) {
      tableChrome.moveDrag(e);
      return;
    }
    if (tableGutter.dragging()) {
      tableGutter.moveDrag(e);
      return;
    }
    if (ed.dragging) {
      if (e.buttons === 0) ed.resetPointerGesture();
      else updateDragSelection(e);
    }
  }, { signal: scope.signal });
  ed.pagesEl.addEventListener("pointerleave", (e) => {
    pointerHover.clear();
    if (e.pointerType !== "touch" && tableGutter.clear()) ed.paintOverlayLayer();
  });
  ed.pagesEl.addEventListener("dblclick", (e) => {
    const page = pageFromEvent(e);
    if (!page) return;
    const { x, y } = ed.pointToTwip(page, e);
    const editingHere =
      ed.objectSelection?.mode === "editing" &&
      ed.pointInsideObject(ed.objectSelection.node, page, x, y);
    const object = editingHere ? null : ed.doc?.objectAt(page.pageNumber, x, y);
    if (object) {
      let node = object.node;
      let kind = object.kind;
      let anchored = object.anchored;
      let descriptor = {
        ...ed.objectCapabilities(object),
        ...ed.objectReference(object, node),
      };
      if (kind === "group") {
        const descendant = ed.doc!.objectDescendantAt(descriptor.root, page.pageNumber, x, y);
        if (descendant) {
          node = descendant.node;
          kind = descendant.kind;
          anchored = descendant.anchored;
          descriptor = {
            ...ed.objectCapabilities(descendant),
            ...ed.objectReference(descendant, node),
          };
          descendant.free?.();
        }
      }
      object.free?.();
      ed.focusEditorSurface();
      if (!ed.objectSelection || ed.objectSelection.node !== node) {
        ed.selectObject(
          node,
          kind,
          ed.anchorAt(page, e) || ed.selection?.focus || null,
          anchored,
          descriptor,
        );
      }
      if (ed.objectSelection?.kind === "chart" && ed.chartSurface.openData(ed.objectSelection.node)) return e.preventDefault();
      if (ed.objectSelection?.canCrop && !ed.objectSelection.canEditText) {
        ed.enterCropMode();
        e.preventDefault();
        return;
      }
      if (ed.objectSelection?.kind === "shape" && !ed.objectSelection.canEditText) {
        e.preventDefault();
        void ed.objectArrange.addText().then((added) => {
          if (added) ed.enterObjectEditMode(ed.selection ? { ...ed.selection.focus } : null);
        });
        return;
      }
      let clicked: PointerPosition | null = null;
      const inBox = ed.doc!.textBoxHitTest(page.pageNumber, x, y);
      if (inBox) {
        clicked = { node: inBox.node, offset: inBox.offset };
        inBox.free?.();
      }
      ed.enterObjectEditMode(clicked);
      e.preventDefault();
      return;
    }
    const bandAtPoint = ed.runningBandAt(page, y);
    if (bandAtPoint && !(bandAtPoint === ed.runningEditBand && page.pageNumber === ed.runningEditPage)) {
      e.preventDefault();
      void ed.editRunningContent(bandAtPoint, page);
      return;
    }
    if (unitClick === "word") return;
    touchSelection.selectWord(page, e);
  });
  ed.pagesEl.addEventListener("click", (e) => {
    clickCounter.settle(e.detail);
    if (!unitClick || !unitPress) return;
    const { anchor, origin } = unitPress;
    const sel = ed.selection;
    const same = (a: PointerPosition | null | undefined, b: PointerPosition | null | undefined) =>
      !!a && !!b && a.node === b.node && a.offset === b.offset;
    const grown = !(sel && same(sel.anchor, origin.start) && same(sel.focus, origin.end));
    if (pressUnitStands(unitClick, e.detail, grown)) return;
    unitClick = null;
    unitPress = null;
    ed.selection = { anchor: { ...anchor }, focus: { ...anchor } };
    ed.drawSelection();
  });
  ed.pagesEl.addEventListener("click", (e) => {
    if (e.detail !== 3) return;
    if (unitClick === "paragraph") return;
    const page = pageFromEvent(e);
    if (!page) return;
    const a = ed.anchorAt(page, e);
    if (!a) return;
    ed.focusEditorSurface();
    ed.selection = {
      anchor: { node: a.node, offset: 0 },
      focus: { node: a.node, offset: ed.doc!.paragraphLength(a.node) },
    };
    ed.drawSelection();
  });
  window.addEventListener("pointerup", onPointerUp, { signal: scope.signal });
  function abortPointerGestures() {
    ed.cancelObjectMove();
    ed.objectTextDrag.cancel();
    ed.objectResize.cancel();
    ed.objectRotate.cancel();
    tableChrome.cancelDrag();
    tableGutter.cancelDrag();
    touchSelection.cancel();
    ed.resetPointerGesture();
  }
  window.addEventListener("pointercancel", abortPointerGestures, { signal: scope.signal });
  window.addEventListener("lostpointercapture", abortPointerGestures, { signal: scope.signal });
  window.addEventListener("blur", abortPointerGestures, { signal: scope.signal });
  document.addEventListener("visibilitychange", () => document.hidden && abortPointerGestures(), { signal: scope.signal });

  const chipHooks = linkChipHooks(ed.scope);
  chipHooks.action = () => activateLink(ed.activeLink);
  chipHooks.edit = () => {
    if (!ed.activeLink || !ed.selection || ed.activeLink.startNode !== ed.activeLink.endNode) return;
    const link = ed.activeLink;
    const text = ed.doc!.copyText(link.startNode, link.startOffset, link.endNode, link.endOffset);
    hideLinkChip();
    ed.openLinkDialog({ node: link.startNode, start: link.startOffset, end: link.endOffset, link, text });
  };
  chipHooks.remove = () => {
    if (!ed.activeLink || !ed.selection || ed.activeLink.startNode !== ed.activeLink.endNode) return;
    ed.runToolbarEdit(() => ed.doc!.removeHyperlink(ed.activeLink!.startNode, ed.activeLink!.startOffset, ed.activeLink!.endOffset));
    hideLinkChip();
  };
  document.addEventListener("pointerdown", (event) => {
    if (event === linkChipShownBy) return;
    if (linkChipSlice.get(ed.scope).shown && !ed.linkChip?.contains(event.target as Node)) hideLinkChip();
  }, { signal: scope.signal });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      hideLinkChip();
      ed.closeReviewPopover();
      ed.closeReviewInlineCard();
    }
  }, { signal: scope.signal });
  document.addEventListener("pointerdown", (event) => {
    if (!ed.reviewInlineCard) return;
    if (ed.reviewInlineCard.contains(event.target as Node)) return;
    if ((event.target as Element).closest?.("[data-review-revision-id]")) return;
    ed.closeReviewInlineCard();
  }, { signal: scope.signal });
  function cycleReviewMode() {
    ed.setReviewMode(
      ed.reviewMode === "editing" ? "suggesting" : ed.reviewMode === "suggesting" ? "viewing" : "editing",
    );
  }
  ed.viewportEl.addEventListener("scroll", hideLinkChip, { passive: true });
  window.addEventListener("resize", hideLinkChip, { signal: scope.signal });

  return {
    copySelection, cycleReviewMode, followTocEntry, hideLinkChip, linkAt, pageFromEvent,
    pointerHover, syncSelectionToCellRange, tableChrome, tableGutter, tocEntryTargetAt,
    touchSelection,
  };
}
