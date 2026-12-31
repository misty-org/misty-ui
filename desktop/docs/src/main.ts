// SPDX-License-Identifier: Apache-2.0

// Misty Docs WASM editor orchestrator.
// Wires the 23 core document-surface WASM/canvas/editing modules onto
// typed `DocsSurfaceRefs` and publishes all UI chrome state into `docsUiSlice`.

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { type DocsRoot, clearDocsRoot, setDocsRoot } from "./domRoot";
import { clearDocsHost, setDocsHost, type DocsHost } from "./docsHost";
import { bootSlice, surfaceOf, type DocsScope } from "./scope";
import { setRootAttribute, setRootClass } from "./rootState";
import {
  bumpDocsSync,
  closeDocsPanel,
  getDocsUi,
  openDocsPanel,
  setDocsUi,
  toggleDocsPanel,
} from "./docsUiStore";
import { editRefusalMessage, mutationBlockedMessage, readRevision } from "./editErrors";
import { renderAccessibilityMirror } from "./a11yMirror";
import { buildPageBand, pageBandPitch } from "./pageScroll";
import { keyboardPlatform } from "./keyboard";
import { modalIsOpen } from "./modal";
import { createViewZoom, nextZoomStep } from "./viewZoom";
import { createReviewTracking } from "./reviewTracking";
import { refusalSentence } from "./protectionRefusals";
import { TWIPS_PER_INCH } from "./units";
import { createBackgroundMeasure } from "./backgroundMeasure";
import { createTableRange } from "./tableRange";
import { createRuler } from "./ruler";
import { createFontAdvanced } from "./fontAdvanced";
import { createDocStyles } from "./docStyles";
import { createFileOpen } from "./editorFileOpen";
import { createDirtyTracking } from "./editorDirty";
import { createEditPipeline } from "./editorEditPipeline";
import { createCaretNav } from "./editorCaretNav";
import { createSave } from "./editorSave";
import { createSelectionCommands } from "./editorSelectionCommands";
import { createClipboard } from "./editorClipboard";
import { createZoom } from "./editorZoom";
import { createTextInput } from "./editorTextInput";
import { createKeyboard } from "./editorKeyboard";
import { createFormatting } from "./editorFormatting";
import { createFormatPainter } from "./editorFormatPainter";
import { createProofing } from "./editorProofing";
import { createHeaderFooter } from "./editorHeaderFooter";
import { createPaint, type PaintPageWrap } from "./editorPaint";
import { createObjectMoves, type ObjectMoveDrag } from "./editorObjectMoves";
import { createOverlayPaint } from "./editorOverlayPaint";
import { createPointer, type PointerGesture, type PointerLink } from "./editorPointer";
import { createSelection } from "./editorSelection";
import { createObjects, type ObjectCropSession, type ObjectSelection } from "./editorObjects";
import { createFonts } from "./editorFonts";
import { createScroll } from "./editorScroll";
import { createSettings } from "./editorSettings";
import { createCompatibilityFindings } from "./compatFindings";
import { createWordCount } from "./wordCount";
import { loadPrefObject, savePrefObject } from "./prefs";
import { printDocument } from "./print";
import { t } from "./i18n";

const PRODUCT_DEFAULTS: Record<string, unknown> = {
  theme: "system",
  accent: "",
  autosave: true,
  spellCheck: true,
  grammarCheck: true,
  authorName: "",
  authorInitials: "",
};

export interface ModelPoint {
  node: string;
  offset: number;
}

export interface ModelSelection {
  anchor: ModelPoint;
  focus: ModelPoint;
}

export interface PageRecord {
  pageNumber: number;
  wrap: PaintPageWrap | null;
  overlay: HTMLElement | null;
  canvas: HTMLCanvasElement | null;
  wTwip: number;
  hTwip: number;
  visible: boolean;
}

export interface PendingFormat {
  bold?: boolean | null;
  italic?: boolean | null;
  underline?: boolean | null;
  strike?: boolean | null;
  sizeHalfPoints?: number | null;
  font?: string | null;
  color?: string | null;
  highlight?: string | null;
  underlineStyle?: string | null;
  underlineColor?: string | null;
  vertAlign?: string | null;
  [key: string]: unknown;
}

export interface ReviewCommentRef {
  id: string;
  anchor?: { node?: string; start?: unknown; end?: unknown } | null;
  [key: string]: unknown;
}

export interface ReviewData {
  comments: Record<string, unknown>[];
  revisions: Record<string, unknown>[];
}

export interface FormatPainterState {
  fmt: NonNullable<Parameters<typeof createFormatPainter>[0]["formatPainter"]>["fmt"];
  sticky: boolean;
}

export interface FontState {
  provisionedFallbackKeys: Set<string>;
  inFlightFallbackKeys: Set<string>;
  retired: boolean;
}

export interface PageWindow {
  first: number;
  last: number;
}

export interface BootOptions {
  root: DocsRoot;
  scope: DocsScope;
  host?: DocsHost;
}

const BASE_DPI = 96;
const ZOOM_MIN = 0.25;
const ZOOM_MAX = 5;
const SETTINGS_KEY = "misty-docs.settings";

function createEditor(options: BootOptions) {
  const editorScope = options.scope;
  const surface = () => surfaceOf(editorScope);

  let doc: WasmDocument | null = null;
  let pages: PageRecord[] = [];
  let selection: ModelSelection | null = null;
  let implicitCaretAt: ModelPoint | null = null;
  let objectSelection: ObjectSelection | null = null;
  let objectCropSession: ObjectCropSession | null = null;
  let objectMoveDrag: ObjectMoveDrag | null = null;
  let dragging = false;
  let pointerGesture: PointerGesture | null = null;
  let selectionAutoScrollFrame = 0;
  let chromeRefreshFrame = 0;
  let chromeRefreshStats = false;
  let chromeRefreshOutline = false;
  let chromeRefreshA11y = false;
  let activeLink: PointerLink | null = null;
  let pendingFormat: PendingFormat | null = null;
  let currentName = options.host?.document?.name || "Untitled.docx";
  let currentSourceFormat = "org.openxmlformats.wordprocessingml.document";
  let composingText = false;
  let typingSession = 0;
  let typingSessionActive = false;
  let lastTypingAt = 0;
  let statusClearTimer = 0;
  let renderToken = 0;
  let zoomFactor = 1;
  let zoomMode = "custom";
  let reviewMode: "editing" | "suggesting" | "viewing" = "editing";
  let readOnlyReason = "";
  let showingChanges = false;
  let activeReviewCommentId: string | null = null;
  let runningEditBand: string | null = null;
  let runningEditPage: number | null = null;
  let currentRevision = 0;
  let revisionUnreadable = false;
  let restoredFromDraft = false;
  let documentEpoch = 0;
  let currentFontFamily = "";
  let currentUnderlineStyle = "single";
  let currentUnderlineColor = "";
  let currentUnderlineMixed = false;
  let formatPainter: FormatPainterState | null = null;
  let lastTextColor = "#000000";
  let lastHighlight = "yellow";
  let darkDoc = false;
  let multiPage = false;
  let formattingMarksOn = false;
  let pageBandModel: ReturnType<typeof buildPageBand> | null = null;
  let bandEl: HTMLDivElement | null = null;
  let bandOffset = 0;
  let bandTopInScroller = 0;
  let pageWindow: PageWindow = { first: 0, last: -1 };
  let backgroundMeasure: ReturnType<typeof createBackgroundMeasure> | null = null;
  const fontCache = new Map<string, Uint8Array | Promise<Uint8Array>>();
  const fontState: FontState = {
    provisionedFallbackKeys: new Set(),
    inFlightFallbackKeys: new Set(),
    retired: false,
  };
  const reviewTracking = createReviewTracking();
  const EDITOR_KEYBOARD_PLATFORM = keyboardPlatform(navigator);
  let settings: Record<string, unknown> = { ...PRODUCT_DEFAULTS, ...loadPrefObject(SETTINGS_KEY, {}) };
  let stylesList: string[] = [];

  // Compact-only chrome: never ribbon-mode, never phone-mode.
  setRootAttribute("html", "data-chrome", "compact", editorScope);
  setRootClass("html", "engine-pending", true, editorScope);
  setRootClass("body", "compact-mode", true, editorScope);

  function backingDpr(): number {
    return Math.min(window.devicePixelRatio || 1, 2);
  }
  function currentDpi(): number {
    return BASE_DPI * zoomFactor * backingDpr();
  }
  function hasRange(): boolean {
    return Boolean(
      selection &&
        (selection.anchor.node !== selection.focus.node || selection.anchor.offset !== selection.focus.offset),
    );
  }
  function selEndpoints(): [string, number, string, number] | null {
    if (!selection) return null;
    const { anchor, focus } = selection;
    return [anchor.node, anchor.offset, focus.node, focus.offset];
  }
  function documentVersion(): string {
    return `${documentEpoch}:${currentRevision}`;
  }
  function caretIsImplicit(): boolean {
    return Boolean(
      implicitCaretAt &&
        selection &&
        selection.anchor.node === implicitCaretAt.node &&
        selection.anchor.offset === implicitCaretAt.offset &&
        selection.focus.node === implicitCaretAt.node &&
        selection.focus.offset === implicitCaretAt.offset,
    );
  }
  function focusEditorSurface(): void {
    const pagesEl = surface().pages;
    if (!pagesEl) return;
    pagesEl.focus({ preventScroll: true });
  }
  function positionEditorTextInput(): void {}
  function resetPointerGesture(): void {
    dragging = false;
    pointerGesture = null;
    if (selectionAutoScrollFrame) {
      cancelAnimationFrame(selectionAutoScrollFrame);
      selectionAutoScrollFrame = 0;
    }
  }
  function isInteractiveChromeTarget(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) return false;
    return Boolean(target.closest("button, input, textarea, select, [role='dialog'], [role='menu'], [role='listbox']"));
  }
  function editorSurfaceHasFocus(): boolean {
    const active = document.activeElement;
    const pagesEl = surface().pages;
    if (!active || !pagesEl) return false;
    return active === pagesEl || pagesEl.contains(active);
  }
  function eventTargetsEditor(event: Event): boolean {
    const pagesEl = surface().pages;
    if (!pagesEl) return false;
    return Boolean(event.target instanceof Node && pagesEl.contains(event.target));
  }
  function setStatus(text: string, kind = "", { timeout = 0 }: { timeout?: number } = {}): void {
    clearTimeout(statusClearTimer);
    statusClearTimer = 0;
    const statusKind: "normal" | "error" | "warn" =
      kind === "error" ? "error" : kind === "warn" ? "warn" : "normal";
    setDocsUi({ statusText: text || "", statusKind }, editorScope);
    if (timeout > 0 && text) {
      statusClearTimer = window.setTimeout(() => {
        setDocsUi({ statusText: "", statusKind: "normal" }, editorScope);
      }, timeout);
    }
  }
  function clearObjectStatus(): void {
    setStatus("");
  }
  function saveSettings(): void {
    savePrefObject(SETTINGS_KEY, settings);
    bumpDocsSync(editorScope);
  }
  function loadSettings(): Record<string, unknown> {
    settings = { ...PRODUCT_DEFAULTS, ...loadPrefObject(SETTINGS_KEY, {}) };
    return settings;
  }
  function reflectChrome(): void {
    setDocsUi(
      {
        reviewMode,
        readOnlyReason,
      },
      editorScope,
    );
  }
  function readReviewData(d: WasmDocument): ReviewData {
    try {
      const comments = JSON.parse(d.listComments?.() || "[]") as Record<string, unknown>[];
      const revisions = JSON.parse(d.listRevisions?.() || "[]") as Record<string, unknown>[];
      return { comments, revisions };
    } catch {
      return { comments: [], revisions: [] };
    }
  }
  function documentHasTrackedChanges(): boolean {
    if (!doc) return false;
    try {
      return readReviewData(doc).revisions.length > 0;
    } catch {
      return false;
    }
  }
  async function setShowingChanges(on: unknown): Promise<void> {
    const next = Boolean(on);
    if (showingChanges === next) return;
    showingChanges = next;
    setDocsUi((s) => ({ fmt: { ...s.fmt, showingChanges: next } }), editorScope);
    await renderAll();
  }
  async function toggleShowChanges(): Promise<void> {
    await setShowingChanges(!showingChanges);
  }
  function setReviewMode(mode: string): void {
    const next = mode === "suggesting" || mode === "viewing" ? mode : "editing";
    reviewMode = next;
    if (next === "suggesting" && !showingChanges) {
      void setShowingChanges(true);
    }
    reflectChrome();
    updateToolbar();
  }
  function blockMutationInViewing(): boolean {
    if (reviewMode !== "viewing") return false;
    setStatus(mutationBlockedMessage({ editingUnavailableReason: readOnlyReason }), "error");
    focusEditorSurface();
    return true;
  }

  function scaleOf(page: { wrap?: HTMLElement | null; overlay?: HTMLElement | null; pageNumber?: number; wTwip?: number; hTwip?: number }) {
    const rect = (page.wrap ? page.wrap.getBoundingClientRect() : virtualPageRect((page.pageNumber ?? 1) - 1)) as DOMRect;
    return { rect, sx: rect.width / (page.wTwip ?? 1), sy: rect.height / (page.hTwip ?? 1) };
  }

  function place(flat: Int32Array | number[], kind: string) {
    if (flat.length < 5) return null;
    const [pageNumber, x, y, w, h] = flat;
    const page = pages[pageNumber - 1];
    if (!page?.overlay) return null;
    const { sx, sy } = scaleOf(page);
    const el = document.createElement("div");
    el.className = kind;
    el.style.left = `${x * sx}px`;
    el.style.top = `${y * sy}px`;
    el.style.width = `${Math.max(w * sx, kind === "caret" ? 2 : 0)}px`;
    el.style.height = `${Math.max(h * sy, kind === "caret" ? 2 : 0)}px`;
    page.overlay.appendChild(el);
    return el;
  }

  function pageFromClientPoint(clientX: number, clientY: number) {
    const target = document.elementFromPoint(clientX, clientY);
    const direct = target ? pageFromEvent({ target } as unknown as Event) : null;
    if (direct) return direct;
    if (!pages.length) return null;
    let best: PageRecord | null = null;
    let bestDistance = Infinity;
    for (let i = pageWindow.first; i <= pageWindow.last; i++) {
      const page = pages[i];
      if (!page?.wrap) continue;
      const rect = page.wrap.getBoundingClientRect();
      const dx = clientX < rect.left ? rect.left - clientX : clientX > rect.right ? clientX - rect.right : 0;
      const dy = clientY < rect.top ? rect.top - clientY : clientY > rect.bottom ? clientY - rect.bottom : 0;
      const dist = dx * dx + dy * dy;
      if (dist < bestDistance) {
        bestDistance = dist;
        best = page;
      }
    }
    return best;
  }

  async function runEdit(
    thunk: () => EditResult,
    {
      typing = false,
      text = false,
      gate = false,
      keepView = false,
      keepSelection = false,
    }: { typing?: boolean; text?: boolean; gate?: boolean; keepView?: boolean; keepSelection?: boolean } = {},
  ): Promise<boolean> {
    if (blockMutationInViewing()) return false;
    if (!typing) breakTypingSession();
    if (gate && blockUntrackedInSuggesting()) return false;
    if (typing || text) {
      const ready = prepareImageTextEdit();
      if (ready !== true && !(await ready)) return false;
    }
    let res: EditResult;
    try {
      res = thunk();
    } catch (err) {
      if (typing) breakTypingSession();
      setStatus(
        editRefusalMessage(err, { editingUnavailableReason: readOnlyReason, routeRefusal: refusalSentence }),
        "error",
      );
      return false;
    }
    await applyEditResult(res, { keepView, keepSelection });
    return true;
  }

  async function runToolbarEdit(
    thunk: (startNode: string, startOffset: number, endNode: string, endOffset: number) => EditResult,
    { allowInSuggesting = false, paragraphLevel = false }: { allowInSuggesting?: boolean; paragraphLevel?: boolean } = {},
  ): Promise<void> {
    if (blockMutationInViewing()) return;
    breakTypingSession();
    if (!allowInSuggesting && blockUntrackedInSuggesting({ paragraphLevel })) return;
    await prepareImageTextEdit();
    const ends = selEndpoints();
    if (!ends) return;
    let res: EditResult;
    try {
      res = thunk(...ends);
    } catch (err) {
      setStatus(
        editRefusalMessage(err, { editingUnavailableReason: readOnlyReason, routeRefusal: refusalSentence }),
        "error",
      );
      return;
    }
    const dirty = res.dirtyPages;
    const newCount = res.pageCount;
    const revision = readRevision(res);
    res.free();
    noteDocumentEdited(revision);
    if (newCount !== pages.length) await renderAll();
    else {
      for (const i of dirty) repaintPage(i);
      drawSelection();
    }
    scheduleChromeRefresh({ outline: true, stats: true });
  }

  async function runNodeEdit(thunk: (node: string) => EditResult): Promise<void> {
    if (!doc || !selection) return;
    const node = selection.focus.node;
    await runEdit(() => thunk(node));
  }

  function applyFontFamily(family: string): void {
    if (!doc || !selection) return;
    currentFontFamily = family;
    if (hasRange()) {
      void runToolbarEdit((a, b, c, d) => doc!.setFont(a, b, c, d, family));
    } else {
      pendingFormat = { ...(pendingFormat ?? {}), font: family };
      updateToolbar();
    }
  }

  function applyTextColor(hex: string | null): void {
    if (!doc || !selection) return;
    const clean = hex ? hex.replace(/^#/, "") : "";
    if (clean) lastTextColor = `#${clean}`;
    if (hasRange()) {
      if (clean.length === 6) {
        const r = parseInt(clean.slice(0, 2), 16) || 0;
        const g = parseInt(clean.slice(2, 4), 16) || 0;
        const bl = parseInt(clean.slice(4, 6), 16) || 0;
        void runToolbarEdit((a, b, c, d) => doc!.setTextColor(a, b, c, d, r, g, bl));
      } else {
        void runToolbarEdit((a, b, c, d) => doc!.setTextColor(a, b, c, d, 0, 0, 0));
      }
    } else {
      pendingFormat = { ...(pendingFormat ?? {}), color: clean || null };
      updateToolbar();
    }
  }

  function applyHighlight(color: string | null): void {
    if (!doc || !selection) return;
    const clean = color ? color.replace(/^#/, "") : "";
    if (clean) lastHighlight = clean;
    if (hasRange()) {
      void runToolbarEdit((a, b, c, d) => doc!.setHighlight(a, b, c, d, clean));
    } else {
      pendingFormat = { ...(pendingFormat ?? {}), highlight: clean || null };
      updateToolbar();
    }
  }

  function applyParagraphAlign(align: string): void {
    if (!doc || !selection) return;
    void runToolbarEdit((a, b, c, d) => doc!.setAlignment(a, b, c, d, align), { paragraphLevel: true });
  }

  function applyListKind(kind: string): void {
    if (!doc || !selection) return;
    void runToolbarEdit((a, b, c, d) => doc!.toggleList(a, b, c, d, kind || "bullet"), { paragraphLevel: true });
  }

  function clearFormattingCommand(): void {
    if (!doc || !selection) return;
    void runToolbarEdit((a, b, c, d) => doc!.clearFormatting(a, b, d));
  }

  function applyShapeFill(hex: string | null | undefined): void {
    if (!doc || !objectSelection) return;
    const clean = hex ? hex.replace(/^#/, "") : "";
    void runEdit(() => doc!.setShapeFill(objectSelection!.node, clean));
  }

  function applyShapeOutline({ color, widthEmu }: { color?: string | null; widthEmu?: number | null }): void {
    if (!doc || !objectSelection) return;
    const clean = color ? color.replace(/^#/, "") : "";
    void runEdit(() => doc!.setShapeOutline(objectSelection!.node, clean, widthEmu ?? 12700));
  }

  function setZoom(factor: number, restoreFocus = true): void {
    zoomMode = "custom";
    zoomFactor = clampZoom(factor);
    void renderAll();
    if (restoreFocus) focusEditorSurface();
  }

  function setZoomMode(mode: string, restoreFocus = true): void {
    zoomMode = mode;
    if (doc && mode !== "custom") zoomFactor = computeFitZoom(mode);
    void renderAll();
    if (restoreFocus) focusEditorSurface();
  }

  function stepZoom(dir: Parameters<typeof nextZoomStep>[1]): void {
    setZoom(nextZoomStep(zoomFactor, dir, clampZoom));
  }

  function buildAccessibilityTree(): void {
    if (!doc) return;
    renderAccessibilityMirror(doc, selection?.focus.node ?? null, null, null, editorScope);
  }

  function populateStyles(): void {
    if (!doc) {
      stylesList = [];
      return;
    }
    try {
      stylesList = doc.listStyles();
      docStyles.buildStylesGallery(stylesList);
    } catch {
      stylesList = [];
    }
    bumpDocsSync(editorScope);
  }

  function updateStats(): void {
    if (!doc) {
      setDocsUi({ wordCountText: "", pageLabel: "Page 1 / 1" }, editorScope);
      return;
    }
    try {
      const figs = wordCount.figures();
      const words = figs?.document?.words ?? 0;
      const total = doc.pageCount || 1;
      setDocsUi(
        {
          wordCountText: `${words.toLocaleString()} word${words === 1 ? "" : "s"}`,
          pageLabel: `Page 1 / ${total}`,
        },
        editorScope,
      );
    } catch {}
  }

  function scheduleChromeRefresh({ stats = false, outline = false, a11y = false } = {}): void {
    chromeRefreshStats ||= stats;
    chromeRefreshOutline ||= outline;
    chromeRefreshA11y ||= a11y;
    if (chromeRefreshFrame) return;
    chromeRefreshFrame = requestAnimationFrame(() => {
      chromeRefreshFrame = 0;
      if (chromeRefreshStats) updateStats();
      if (chromeRefreshA11y) buildAccessibilityTree();
      chromeRefreshStats = false;
      chromeRefreshOutline = false;
      chromeRefreshA11y = false;
      bumpDocsSync(editorScope);
    });
  }

  function armBackgroundMeasure(): void {
    backgroundMeasure?.stop();
    if (!doc || doc.pageCountIsExact) return;
    backgroundMeasure = createBackgroundMeasure({
      extend: (blocks) => {
        if (!doc) return true;
        try {
          return Boolean((doc as any).extendLayout?.(blocks) ?? doc.pageCountIsExact);
        } catch {
          return true;
        }
      },
      schedule: (run) => requestAnimationFrame(run),
      now: () => performance.now(),
      onProgress: () => {
        updateStats();
      },
      onDone: () => {
        updateStats();
      },
    });
    backgroundMeasure.start();
  }

  function updateToolbar(): void {
    const hasDoc = Boolean(doc);
    const hasSel = Boolean(selection);
    const range = hasRange();
    let bold = false;
    let italic = false;
    let underline = false;
    let strike = false;
    let superscript = false;
    let subscript = false;
    let font = currentFontFamily;
    let size = "";
    let align = "left";
    let color = "";
    let highlight = "";
    let listKind = "";
    let styleName = "Normal";
    let inTable = false;
    let canUndo = false;
    let canRedo = false;

    if (doc && selection) {
      try {
        const node = selection.focus.node;
        const f = (range ? selectionFormat() : caretFormatState()) as Record<string, any> | null;
        bold = Boolean(pendingFormat?.bold ?? f?.bold);
        italic = Boolean(pendingFormat?.italic ?? f?.italic);
        underline = Boolean(pendingFormat?.underline ?? f?.underline);
        strike = Boolean(pendingFormat?.strike ?? f?.strike);
        const va = pendingFormat?.vertAlign ?? f?.vertAlign;
        superscript = va === "superscript";
        subscript = va === "subscript";
        font = String(pendingFormat?.font ?? f?.font ?? currentFontFamily ?? "");
        const hp = pendingFormat?.sizeHalfPoints ?? f?.sizeHalfPoints;
        size = hp ? String(hp / 2) : "";
        color = String(pendingFormat?.color ?? f?.color ?? "");
        highlight = String(pendingFormat?.highlight ?? f?.highlight ?? "");
        align = doc.alignmentAt(node, selection.focus.offset) || "left";
        listKind = doc.listStyleAt(node) || "";
        styleName = doc.paragraphStyleAt(node) || "Normal";
        inTable = doc.inTable(node);
        docStyles.reflectParagraphStyle(styleName);
      } catch {}
    }
    if (doc) {
      try {
        canUndo = Boolean(doc.canUndo);
        canRedo = Boolean(doc.canRedo);
      } catch {}
    }
    setDocsUi(
      (s) => ({
        syncTick: s.syncTick + 1,
        docName: currentName,
        dirty: documentIsDirty(),
        docState: documentIsDirty() ? "Unsaved changes" : "Saved",
        fmt: {
          hasDoc,
          hasSelection: hasSel,
          hasRange: range,
          bold,
          italic,
          underline,
          strike,
          superscript,
          subscript,
          font,
          size,
          align,
          color,
          highlight,
          listKind,
          styleName,
          canUndo,
          canRedo,
          inTable,
          hasObject: Boolean(objectSelection),
          objectKind: objectSelection?.kind ?? "",
          inHeaderFooter: Boolean(runningEditBand),
          tracking: reviewMode === "suggesting",
          showingChanges,
          painterActive: Boolean(formatPainter),
          formattingMarks: formattingMarksOn,
          darkDoc,
          multiPage,
        },
      }),
      editorScope,
    );
  }

  async function renderAll(): Promise<void> {
    if (!doc) return;
    doc.setShowChanges(showingChanges);
    const token = ++renderToken;
    if (zoomMode !== "custom") zoomFactor = computeFitZoom(zoomMode);
    const zoom = zoomFactor;
    updateZoomDisplay();
    const cssPerTwip = (BASE_DPI * zoom) / TWIPS_PER_INCH;
    const count = doc.pageCount;

    const nextPages: PageRecord[] = [];
    const sizes: { widthTwip: number; heightTwip: number }[] = [];

    for (let i = 0; i < count; i++) {
      if (token !== renderToken) return;
      const size = doc.pageSize(i);
      const wTwip = size.widthTwip;
      const hTwip = size.heightTwip;
      size.free();
      sizes.push({ widthTwip: wTwip, heightTwip: hTwip });
      nextPages.push({
        pageNumber: i + 1,
        wrap: null,
        overlay: null,
        canvas: null,
        wTwip,
        hTwip,
        visible: false,
      });
    }

    if (token !== renderToken) return;
    pages = nextPages;
    pageBandModel = buildPageBand(sizes, cssPerTwip, pageBandPitch(false));
    const vp = surface().viewport;
    const pagesEl = surface().pages;
    if (vp && count > 0) {
      vp.style.setProperty("--page-width", `${pageBandModel.widths[0]}px`);
    }
    bandEl = document.createElement("div");
    bandEl.className = "page-band";
    bandEl.style.width = `${pageBandModel.width}px`;
    bandEl.style.height = `${pageBandModel.height}px`;
    pageWindow = { first: 0, last: -1 };
    bandOffset = 0;
    if (pagesEl) {
      pagesEl.replaceChildren(bandEl);
      rulerView.build();
    }
    if (vp && bandEl) {
      bandTopInScroller = bandEl.getBoundingClientRect().top - vp.getBoundingClientRect().top + vp.scrollTop;
    }
    updatePageWindow({ force: true });
    paintPagesInView();
    if (runningEditBand) drawRunningBands(runningEditBand);
    drawSelection();
    if (token === renderToken) {
      setStatus(spellChecker.statusNote?.() || "");
      updateStats();
    }
  }

  // Unified editor context passed to the 23 core engine modules.
  const ed: Record<string, any> = {
    scope: editorScope,
    BASE_DPI,
    ZOOM_MIN,
    ZOOM_MAX,
    EDITOR_KEYBOARD_PLATFORM,
    fontCache,
    fontState,
    reviewTracking,
    get doc() { return doc; }, set doc(v) { doc = v; },
    get pages() { return pages; }, set pages(v) { pages = v; },
    get selection() { return selection; }, set selection(v) { selection = v; },
    get implicitCaretAt() { return implicitCaretAt; }, set implicitCaretAt(v) { implicitCaretAt = v; },
    get objectSelection() { return objectSelection; }, set objectSelection(v) { objectSelection = v; },
    get objectCropSession() { return objectCropSession; }, set objectCropSession(v) { objectCropSession = v; },
    get objectMoveDrag() { return objectMoveDrag; }, set objectMoveDrag(v) { objectMoveDrag = v; },
    get dragging() { return dragging; }, set dragging(v) { dragging = v; },
    get pointerGesture() { return pointerGesture; }, set pointerGesture(v) { pointerGesture = v; },
    get selectionAutoScrollFrame() { return selectionAutoScrollFrame; }, set selectionAutoScrollFrame(v) { selectionAutoScrollFrame = v; },
    get activeLink() { return activeLink; }, set activeLink(v) { activeLink = v; },
    get pendingFormat() { return pendingFormat; }, set pendingFormat(v) { pendingFormat = v; },
    get currentName() { return currentName; }, set currentName(v) { currentName = v; setDocsUi({ docName: v }, editorScope); },
    get currentSourceFormat() { return currentSourceFormat; }, set currentSourceFormat(v) { currentSourceFormat = v; },
    get composingText() { return composingText; }, set composingText(v) { composingText = v; },
    get typingSession() { return typingSession; }, set typingSession(v) { typingSession = v; },
    get typingSessionActive() { return typingSessionActive; }, set typingSessionActive(v) { typingSessionActive = v; },
    get lastTypingAt() { return lastTypingAt; }, set lastTypingAt(v) { lastTypingAt = v; },
    get renderToken() { return renderToken; }, set renderToken(v) { renderToken = v; },
    get zoomFactor() { return zoomFactor; }, set zoomFactor(v) { zoomFactor = v; },
    get zoomMode() { return zoomMode; }, set zoomMode(v) { zoomMode = v; },
    get reviewMode() { return reviewMode; }, set reviewMode(v) { reviewMode = v; },
    get readOnlyReason() { return readOnlyReason; }, set readOnlyReason(v) { readOnlyReason = v; },
    get showingChanges() { return showingChanges; }, set showingChanges(v) { showingChanges = v; },
    get activeReviewCommentId() { return activeReviewCommentId; }, set activeReviewCommentId(v) { activeReviewCommentId = v; },
    get runningEditBand() { return runningEditBand; }, set runningEditBand(v) { runningEditBand = v; },
    get runningEditPage() { return runningEditPage; }, set runningEditPage(v) { runningEditPage = v; },
    get currentRevision() { return currentRevision; }, set currentRevision(v) { currentRevision = v; },
    get revisionUnreadable() { return revisionUnreadable; }, set revisionUnreadable(v) { revisionUnreadable = v; },
    get restoredFromDraft() { return restoredFromDraft; }, set restoredFromDraft(v) { restoredFromDraft = v; },
    get documentEpoch() { return documentEpoch; }, set documentEpoch(v) { documentEpoch = v; },
    get currentFontFamily() { return currentFontFamily; }, set currentFontFamily(v) { currentFontFamily = v; },
    get currentUnderlineStyle() { return currentUnderlineStyle; }, set currentUnderlineStyle(v) { currentUnderlineStyle = v; },
    get currentUnderlineColor() { return currentUnderlineColor; }, set currentUnderlineColor(v) { currentUnderlineColor = v; },
    get currentUnderlineMixed() { return currentUnderlineMixed; }, set currentUnderlineMixed(v) { currentUnderlineMixed = v; },
    get formatPainter() { return formatPainter; }, set formatPainter(v) { formatPainter = v; },
    get lastTextColor() { return lastTextColor; }, set lastTextColor(v) { lastTextColor = v; },
    get lastHighlight() { return lastHighlight; }, set lastHighlight(v) { lastHighlight = v; },
    get pageBandModel() { return pageBandModel; }, set pageBandModel(v) { pageBandModel = v; },
    get bandEl() { return bandEl; }, set bandEl(v) { bandEl = v; },
    get bandOffset() { return bandOffset; }, set bandOffset(v) { bandOffset = v; },
    get bandTopInScroller() { return bandTopInScroller; }, set bandTopInScroller(v) { bandTopInScroller = v; },
    get pageWindow() { return pageWindow; }, set pageWindow(v) { pageWindow = v; },
    get settings() { return settings; }, set settings(v) { settings = v; },
    get stylesList() { return stylesList; },
    get darkDoc() { return darkDoc; },
    get multiPage() { return multiPage; },
    get formattingMarksOn() { return formattingMarksOn; },

    // Surface refs
    get viewportEl() { return surface().viewport!; },
    get pagesEl() { return surface().pages!; },
    get fileEl() { return surface().fileInput!; },
    get insertFromFileEl() { return surface().insertFromFileInput!; },
    get workareaEl() { return surface().workarea!; },

    // Empty/null legacy button maps & safe runtime stubs
    TYPING_PAUSE_MS: 800,
    fmtButtons: {},
    alignButtons: {},
    listButtons: {},
    runControls: [],
    paraControls: [],
    ribbonPanels: [],
    REVIEW_SURFACE: [],
    INSERT_SURFACE: [],
    LAYOUT_SURFACE: [],
    REFERENCE_SURFACE: [],
    activatingRestore: false,
    activeReviewItemId: null,
    reviewSidebarPreference: null,
    reviewComposerState: null,
    reviewDeleteConfirmId: null,
    reviewLayout: [],
    reviewAnchorIndex: [],
    reviewColumnStartMemo: new Map(),
    statusChannel: {
      announce: (msg: string) => setStatus(msg),
      progress: (msg: string) => setStatus(msg),
      error: (msg: string) => setStatus(msg, "error"),
      toast: (msg: string, kind?: string) => setDocsUi({ toast: { text: msg, kind } }, editorScope),
    },
    measurement: { reflect: () => {} },
    pointerHover: { clear: () => {} },
    objectPresence: { forget: () => {} },
    reviewCardCache: { clear: () => {} },
    commentEdit: { end: () => {} },
    commentQuotes: { clear: () => {}, prime: () => {} },
    formattingMarks: { adopt: () => {} },
    compactToolbarUi: { render: () => updateToolbar() },
    referenceCommands: { numbering: { refresh: () => {} } },
    tocCommands: { fields: { refresh: () => {} } },
    reviewDisplay: { overlay: () => ({ changeBars: false }), paintChangeBars: () => {} },
    contentControls: {
      clear: () => {},
      isActive: () => false,
      handleKey: () => false,
      handleClick: () => false,
      handlePaste: () => false,
      activeControl: () => null,
    },
    findSession: { refresh: () => {}, paint: () => {}, clear: () => {}, active: () => false },
    headerFooterSettings: { reflect: () => {}, open: () => setDocsUi({ modal: { kind: "headerFooter" } }, editorScope) },
    ribbonTabs: { select: () => {}, reflect: () => {} },
    versionHistory: { reflect: () => {}, closePreview: async () => {}, resume: () => {}, adopt: async () => {} },
    comparePanel: { closeView: async () => {} },
    reflowView: {
      isOn: () => false,
      sync: () => false,
      setEnabled: () => {},
      rulerWithheldReason: () => null,
      withheldReason: () => "",
    },
    foldView: { isOn: () => false, toggle: () => {} },
    objectInsert: { insertImageBlob: async () => {} },
    startDrafts: async () => {},
    handOverDraftBeforeOpen: () => {},
    adoptDraftDocument: () => {},
    noteDraftDirty: () => {},
    discardOwnDraft: () => {},
    clearAllDrafts: async () => {},
    queueDraftWork: (fn: () => unknown) => Promise.resolve(fn()),
    refreshDraftOffers: () => {},
    setDraftStatus: () => {},
    setDocumentState: (st: string) => setDocsUi({ docState: st }, editorScope),
    populateTableStyles: () => {},
    reflectShowingChangesState: () => updateToolbar(),
    renderFilePage: () => {},
    selectRibbonTab: () => {},
    reflectShapeSwatches: () => {},
    selectedShapeFormat: () => null,
    labelledObjectMenuButton: () => null,
    pictureReplace: () => {},
    insertShapeObject: () => {},
    insertFieldAtCaret: () => {},
    insertImageFromBlob: async () => {},
    handleFile: async (file?: File | null) => {
      if (!file) return;
      const buf = await file.arrayBuffer();
      await openBytes(new Uint8Array(buf), file.name);
    },
    closeReviewInlineCard: () => {},
    closeReviewPopover: () => {},
    showReviewInlineCard: () => {},
    scheduleReviewInlineCardHide: () => {},
    revisionRange: () => null,
    paragraphRevisionRects: () => [],
    updatePageNumber: (current: number, total: number) =>
      setDocsUi({ pageLabel: `Page ${current} / ${total}` }, editorScope),
    versionPreviewHome: () => null,
    // Core methods
    backingDpr,
    currentDpi,
    hasRange,
    selEndpoints,
    documentVersion,
    caretIsImplicit,
    focusEditorSurface,
    positionEditorTextInput,
    resetPointerGesture,
    isInteractiveChromeTarget,
    editorSurfaceHasFocus,
    eventTargetsEditor,
    setStatus,
    clearObjectStatus,
    saveSettings,
    loadSettings,
    reflectChrome,
    readReviewData,
    documentHasTrackedChanges,
    setShowingChanges,
    toggleShowChanges,
    setReviewMode,
    blockMutationInViewing,
    scaleOf,
    place,
    pageFromClientPoint,
    runEdit,
    runToolbarEdit,
    runNodeEdit,
    applyFontFamily,
    applyTextColor,
    applyHighlight,
    applyParagraphAlign,
    applyListKind,
    clearFormattingCommand,
    applyShapeFill,
    applyShapeOutline,
    setZoom,
    setZoomMode,
    stepZoom,
    buildAccessibilityTree,
    populateStyles,
    updateStats,
    scheduleChromeRefresh,
    armBackgroundMeasure,
    updateToolbar,
    renderAll,

    // UI actions
    openModal: (modal: Parameters<typeof setDocsUi>[0] extends infer P ? any : never) => setDocsUi({ modal }, editorScope),
    openPanel: (panel: Parameters<typeof openDocsPanel>[0]) => openDocsPanel(panel, editorScope),
    togglePanel: (panel: Parameters<typeof toggleDocsPanel>[0]) => toggleDocsPanel(panel, editorScope),
    closePanel: () => closeDocsPanel(editorScope),
    openCommandPalette: () => setDocsUi({ commandPaletteOpen: true }, editorScope),
    openFind: () => openDocsPanel("find", editorScope),
    toggleOutline: () => toggleDocsPanel("outline", editorScope),
    toggleReview: () => toggleDocsPanel("review", editorScope),
    toggleSettings: () => toggleDocsPanel("settings", editorScope),
    toggleDarkDoc: () => {
      darkDoc = !darkDoc;
      setRootClass("body", "dark-document", darkDoc, editorScope);
      updateToolbar();
    },
    toggleMultiPage: () => {
      multiPage = !multiPage;
      setRootClass("body", "multi-page", multiPage, editorScope);
      void renderAll();
      updateToolbar();
    },
    toggleFormattingMarks: () => {
      formattingMarksOn = !formattingMarksOn;
      if (doc) {
        try { doc.setFormattingMarks(JSON.stringify({ all: formattingMarksOn })); } catch {}
        void renderAll();
      }
      updateToolbar();
    },
    printDocument: () => {
      if (doc) void printDocument(doc, editorScope);
    },
    clearFindParagraphCache: () => {},
    scheduleReviewMarginRender: () => bumpDocsSync(editorScope),
    updateReviewControls: () => bumpDocsSync(editorScope),
    positionSelToolbar: () => {},
    syncRibbonTabStops: () => {},
    closeAppMenu: () => {},
    hideLinkChip: () => setDocsUi({ linkChip: null }, editorScope),
    buildOutline: () => bumpDocsSync(editorScope),
    reflectOutlineSelection: () => {},
    reflectTableProperties: () => bumpDocsSync(editorScope),
    reflectParagraphProperties: () => bumpDocsSync(editorScope),
    reflectAccess: () => {},
    pagesPanelView: { build: () => bumpDocsSync(editorScope) },
    showContextMenu: (x: number, y: number) => {
      const items = buildQuickContextMenu();
      setDocsUi({ contextMenu: { x, y, items } }, editorScope);
    },
    openLinkDialog: () => setDocsUi({ modal: { kind: "link" } }, editorScope),
    openBookmarkManager: () => setDocsUi({ modal: { kind: "bookmark" } }, editorScope),
    openFieldDialog: () => setDocsUi({ modal: { kind: "field" } }, editorScope),
    openSymbolPicker: () => setDocsUi({ modal: { kind: "symbol" } }, editorScope),
    openEmojiPicker: () => setDocsUi({ modal: { kind: "emoji" } }, editorScope),
    toggleAbout: () => setDocsUi({ modal: { kind: "about" } }, editorScope),
    toggleShortcutsReference: () => setDocsUi({ modal: { kind: "shortcuts" } }, editorScope),
    insertImageFromFile: () => surface().insertFromFileInput?.click(),
    openFilePicker: () => surface().fileInput?.click(),
    undo: () => { if (doc) void runEdit(() => doc!.undo()); },
    redo: () => { if (doc) void runEdit(() => doc!.redo()); },
  };

  function buildQuickContextMenu() {
    const items = [
      { label: "Cut", shortcut: "⌘X", disabled: !hasRange(), onSelect: () => { void cut(); } },
      { label: "Copy", shortcut: "⌘C", disabled: !hasRange(), onSelect: () => { void copySelection(); } },
      { label: "Paste", shortcut: "⌘V", onSelect: () => { void paste(); } },
      { label: "Paste as Plain Text", shortcut: "⇧⌘V", onSelect: () => { void pasteAsText(); } },
      { kind: "separator" as const },
      { label: "Font…", onSelect: () => setDocsUi({ modal: { kind: "fontAdvanced" } }, editorScope) },
      { label: "Paragraph…", onSelect: () => openDocsPanel("paragraph", editorScope) },
      { label: "Insert Link…", shortcut: "⌘K", onSelect: () => setDocsUi({ modal: { kind: "link" } }, editorScope) },
      { label: "Add Comment", onSelect: () => openDocsPanel("review", editorScope) },
    ];
    if (doc && selection) {
      try {
        if (doc.inTable(selection.focus.node)) {
          items.push(
            { kind: "separator" as const },
            { label: "Insert Row Above", onSelect: () => { void runNodeEdit((n) => doc!.insertRow(n, false)); } },
            { label: "Insert Row Below", onSelect: () => { void runNodeEdit((n) => doc!.insertRow(n, true)); } },
            { label: "Insert Column Left", onSelect: () => { void runNodeEdit((n) => doc!.insertColumn(n, false)); } },
            { label: "Insert Column Right", onSelect: () => { void runNodeEdit((n) => doc!.insertColumn(n, true)); } },
            { label: "Delete Row", onSelect: () => { void runNodeEdit((n) => doc!.deleteRow(n)); } },
            { label: "Delete Column", onSelect: () => { void runNodeEdit((n) => doc!.deleteColumn(n)); } },
            { label: "Table Properties…", onSelect: () => openDocsPanel("table", editorScope) },
          );
        }
      } catch {}
    }
    return items;
  }

  editorScope.ed = ed as unknown as EditorContext;

  // Wire core modules onto `ed`.
  const viewZoom = createViewZoom({ stepZoom, setZoom, setZoomMode, zoomState: () => ({ mode: zoomMode, factor: zoomFactor }) });
  ed.viewZoom = viewZoom;

  const docStyles = createDocStyles(ed as any);
  Object.assign(ed, docStyles);

  const tableRange = createTableRange({
    doc: () => doc,
    pages: () => pages,
    scaleOf: (page) => scaleOf(page as PageRecord),
    runEdit: (fn, opts) => runEdit(fn as () => EditResult, opts),
    status: (text, kind) => setStatus(text, kind),
    t,
  });
  ed.tableRange = tableRange;

  const wordCount = createWordCount({
    getDoc: () => doc,
    getSelection: () => selection,
    fallbackFocus: () => surface().pages,
    setStatus,
  });
  ed.wordCount = wordCount;

  const compatFindings = createCompatibilityFindings({
    chip: null,
    fallbackFocus: () => surface().pages,
  });
  ed.compatFindings = compatFindings;

  const fileOpen = createFileOpen(ed as any);
  const { boot, newBlankDocument, openBytes } = fileOpen;
  Object.assign(ed, fileOpen);

  const fontsApi = createFonts(ed as any);
  const { ensureGlyphCoverage, provisionFonts } = fontsApi;
  Object.assign(ed, fontsApi);

  const paintApi = createPaint(ed as any);
  const {
    materializedPages,
    pageIndexOfWrap,
    paintPageCanvas,
    paintPagesInView,
    releasePageCanvas,
    updatePageWindow,
    virtualPageRect,
  } = paintApi;
  Object.assign(ed, paintApi);

  const selectionApi = createSelection(ed as any);
  Object.assign(ed, selectionApi);

  const proofingApi = createProofing(ed as any);
  const { drawSelection, spellChecker } = proofingApi;
  Object.assign(ed, proofingApi);

  const objectsApi = createObjects(ed as any);
  Object.assign(ed, objectsApi);

  const hfApi = createHeaderFooter(ed as any);
  const { drawRunningBands } = hfApi;
  Object.assign(ed, hfApi);

  const objectMovesApi = createObjectMoves(ed as any);
  Object.assign(ed, objectMovesApi);

  const overlayPaintApi = createOverlayPaint(ed as any);
  Object.assign(ed, overlayPaintApi);

  const pointerApi = createPointer(ed as any);
  const { copySelection, pageFromEvent } = pointerApi;
  Object.assign(ed, pointerApi);

  const rulerView = createRuler({
    getDoc: () => doc!,
    getSelection: () => selection,
    getPages: () => pages,
    getBandModel: () => pageBandModel,
    withheldReason: () => "",
    runToolbarEdit,
    twipsPerInch: TWIPS_PER_INCH,
    labels: {
      tabCorner: "Tab stop type — click to change",
      firstLine: "First-line indent",
      left: "Left indent",
      right: "Right indent",
      tabGlyph: "Tab stop — click to change type, drag to move, drag off to remove",
    },
  });
  ed.rulerView = rulerView;

  const fontAdvanced = createFontAdvanced({
    getDoc: () => doc,
    getSelection: () => selection,
    getEndpoints: selEndpoints,
    getPendingFormat: () => pendingFormat,
    setPendingFormat: (v) => { pendingFormat = v; },
    getReviewMode: () => reviewMode,
    hasRange,
    blockMutationInViewing,
    runToolbarEdit,
    updateToolbar,
    fallbackFocus: () => surface().pages,
  });
  ed.fontAdvanced = fontAdvanced;

  const scrollApi = createScroll(ed as any);
  const { repaintPage } = scrollApi;
  Object.assign(ed, scrollApi);

  const dirtyApi = createDirtyTracking(ed as any);
  const { documentIsDirty, noteDocumentEdited } = dirtyApi;
  Object.assign(ed, dirtyApi);

  const editPipeApi = createEditPipeline(ed as any);
  const { applyEditResult, blockUntrackedInSuggesting, breakTypingSession, prepareImageTextEdit } = editPipeApi;
  Object.assign(ed, editPipeApi);

  const caretNavApi = createCaretNav(ed as any);
  Object.assign(ed, caretNavApi);

  const fmtApi = createFormatting(ed as any);
  const { caretFormatState, selectionFormat } = fmtApi;
  Object.assign(ed, fmtApi);

  const painterApi = createFormatPainter(ed as any);
  Object.assign(ed, painterApi);

  const saveApi = createSave(ed as any);
  const { saveDocument } = saveApi;
  Object.assign(ed, saveApi);

  const selCmdsApi = createSelectionCommands(ed as any);
  Object.assign(ed, selCmdsApi);

  const clipApi = createClipboard(ed as any);
  const { cut, paste, pasteAsText } = clipApi;
  Object.assign(ed, clipApi);

  const textInputApi = createTextInput(ed as any);
  Object.assign(ed, textInputApi);

  createKeyboard(ed as any);

  const zoomApi = createZoom(ed as any);
  const { clampZoom, computeFitZoom, updateZoomDisplay } = zoomApi;
  Object.assign(ed, zoomApi);

  const settingsApi = createSettings(ed as any);
  Object.assign(ed, settingsApi);

  // Command palette shortcut (⌘K / Ctrl+Shift+P)
  window.addEventListener(
    "keydown",
    (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if ((mod && e.key.toLowerCase() === "k" && !e.shiftKey) || (mod && e.shiftKey && e.key.toLowerCase() === "p")) {
        // Cmd+K when text is selected inserts link; Cmd+Shift+P opens command palette
        if (e.shiftKey || !hasRange()) {
          e.preventDefault();
          setDocsUi((s) => ({ commandPaletteOpen: !s.commandPaletteOpen }), editorScope);
        }
      }
    },
    { signal: editorScope.signal },
  );

  // Bind host save & remote bytes callbacks
  options.host?.bindSave?.(() => saveDocument());
  options.host?.bindRemoteBytes?.(async (bytes: Uint8Array) => {
    const scroller = surface().viewport;
    const prevTop = scroller ? scroller.scrollTop : 0;
    const name = options.host?.document?.name || "Document.docx";
    await openBytes(bytes, name);
    if (scroller) scroller.scrollTop = prevTop;
  });

  // Keep helper references live
  void modalIsOpen;
  void ensureGlyphCoverage;
  void provisionFonts;
  void materializedPages;
  void pageIndexOfWrap;
  void paintPageCanvas;
  void releasePageCanvas;
  void newBlankDocument;

  updateToolbar();
  void boot().catch((err: unknown) => {
    console.error("[docs] boot failed", err);
    setStatus(String((err as { message?: unknown } | null)?.message ?? err), "error");
  });
  bootSlice.set(editorScope, { booted: true });

  return {
    ed: ed as unknown as EditorContext,
    dispose: () => {
      clearTimeout(statusClearTimer);
      statusClearTimer = 0;
      if (chromeRefreshFrame) cancelAnimationFrame(chromeRefreshFrame);
      chromeRefreshFrame = 0;
      backgroundMeasure?.stop();
      backgroundMeasure = null;
      bootSlice.set(editorScope, { booted: false });
      editorScope.ed = null;
    },
  };
}

export type EditorContext = Record<string, any> & {
  scope: DocsScope;
  doc: WasmDocument | null;
  selection: ModelSelection | null;
  pages: PageRecord[];
  zoomFactor: number;
  zoomMode: string;
  reviewMode: "editing" | "suggesting" | "viewing";
  currentName: string;
  stylesList: string[];
  renderAll(): Promise<void>;
  updateToolbar(): void;
  focusEditorSurface(): void;
  setStatus(text: string, kind?: string): void;
  runEdit(thunk: () => EditResult, opts?: Record<string, unknown>): Promise<boolean>;
  runToolbarEdit(thunk: (a: string, b: number, c: string, d: number) => EditResult, opts?: Record<string, unknown>): Promise<void>;
  runNodeEdit(thunk: (node: string) => EditResult): Promise<void>;
  setZoom(factor: number, restoreFocus?: boolean): void;
  setZoomMode(mode: string, restoreFocus?: boolean): void;
  stepZoom(dir: -1 | 1): void;
  openBytes(bytes: Uint8Array, name: string): Promise<unknown>;
  newBlankDocument(): Promise<unknown>;
  saveDocument(): Promise<unknown>;
  exportDocumentAs(format: string): Promise<unknown>;
  printDocument(): void;
};

export function bootEditor(options: BootOptions): () => void {
  setDocsRoot(options.root);
  setDocsHost(options.host ?? null, options.scope);
  const editor = createEditor(options);
  return () => {
    editor.dispose();
    clearDocsHost(options.host ?? null, options.scope);
    clearDocsRoot(options.root);
  };
}
