// SPDX-License-Identifier: Apache-2.0

import type { TouchSelectionPage } from "./touchSelection";
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { editorSignal } from "./domRoot";
import { setRootClass } from "./rootState";
import { configurePopovers, onButton, registerPopover } from "./popoverManager";

export type FormatPainterToolbarThunk = (startNode: string, startOffset: number, endNode: string, endOffset: number) => EditResult;

export interface PainterFormat {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  sizePoints?: number;
  font?: string;
  color?: string;
  highlight?: string;
  vertAlign?: string;
  underlineStyle?: string;
  underlineColor?: string;
  align?: string;
  paraStyle?: string;
  lineSpacing?: number;
}

export interface FormatPainterState {
  fmt: PainterFormat;
  sticky: boolean;
}

export interface RunFormatPatch {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  sizeHalfPoints?: number;
  color?: string;
  highlight?: string;
  vertAlign?: string;
  font?: string;
  [key: string]: unknown;
}

export interface FormatPainterGesture {
  page?: TouchSelectionPage | null;
}

export interface EditorFormatPainterEd {
  readonly doc: WasmDocument | null;
  readonly selection: { anchor: { node: string; offset: number }; focus: { node: string; offset: number } } | null;
  readonly objectSelection: unknown;
  formatPainter: FormatPainterState | null;
  pendingFormat: Record<string, unknown> | null;
  readonly reviewMode: string;
  readonly formatPainterBtn: HTMLButtonElement;
  readonly superBtn: HTMLElement;
  readonly subBtn: HTMLElement;
  readonly alignBtns: Record<string, HTMLElement>;
  readonly indentDecBtn: HTMLElement;
  readonly indentIncBtn: HTMLElement;
  readonly bulletListBtn: HTMLElement;
  readonly numberedListBtn: HTMLElement;
  readonly checkListBtn: HTMLElement;
  readonly restartListBtn: HTMLElement;
  readonly continueListBtn: HTMLElement;
  readonly fontSizeSel: HTMLInputElement;
  readonly tableStyleBtn: HTMLElement;
  readonly tableStyleMenu: HTMLElement;
  tableStylePopover: unknown;
  readonly stylesMenuInput: HTMLInputElement;
  readonly stylesTrigger: HTMLElement;
  readonly stylesMenu: HTMLElement;
  readonly shapeDrawMode: { armedToken(): unknown; disarm(quiet: boolean): void };
  readonly touchSelection: { selectWord(page: TouchSelectionPage, event: PointerEvent | MouseEvent): void };
  hasRange(): boolean | null;
  selEndpoints(): [string, number, string, number] | null;
  blockMutationInViewing(): boolean;
  setStatus(text: string, kind?: string): void;
  runToolbarEdit(thunk: FormatPainterToolbarThunk, opts?: { allowInSuggesting?: boolean; paragraphLevel?: boolean }): Promise<void>;
  runEdit(edit: () => EditResult): Promise<unknown>;
  runNodeEdit(edit: () => EditResult): unknown;
  updateToolbar(): void;
  hexToRgb(hex: string): [number, number, number];
  pageFromClientPoint(x: number, y: number): TouchSelectionPage | null;
  ensureGlyphCoverage(label: string): Promise<void>;
  focusEditorSurface(): void;
  renderStylesGallery(query?: string): void;
  syncStylesGalleryActive(): void;
}

export function createFormatPainter(ed: EditorFormatPainterEd) {
  function captureFormatForPainter(): PainterFormat | null {
    if (!ed.doc || !ed.selection) return null;
    const range = ed.hasRange();
    const [sn, so, en, eo] = ed.selEndpoints()!;
    const f = range
      ? ed.doc.selectionFormat(sn, so, en, eo)
      : ed.doc.caretFormat(ed.selection.focus.node, ed.selection.focus.offset);
    const fmt: PainterFormat = { bold: f.bold, italic: f.italic, underline: f.underline, strike: f.strike };
    f.free();
    const rs = range
      ? ed.doc.selectionRunStyle(sn, so, en, eo)
      : ed.doc.caretRunStyle(ed.selection.focus.node, ed.selection.focus.offset);
    if (!rs.sizeMixed && rs.sizePoints) fmt.sizePoints = rs.sizePoints;
    if (!rs.fontMixed && rs.font) fmt.font = rs.font;
    if (!rs.colorMixed && rs.color) fmt.color = rs.color;
    if (!rs.highlightMixed && rs.highlight) fmt.highlight = rs.highlight;
    if (!rs.verticalAlignMixed && rs.verticalAlign) fmt.vertAlign = rs.verticalAlign;
    if (fmt.underline && !rs.underlineStyleMixed && rs.underlineStyle) {
      fmt.underlineStyle = rs.underlineStyle;
    }
    if (fmt.underline && !rs.underlineColorMixed) fmt.underlineColor = rs.underlineColor;
    rs.free();
    const node = ed.selection.focus.node;
    fmt.align = ed.doc.alignmentAt(node, ed.selection.focus.offset);
    const style = ed.doc.paragraphStyleAt(node);
    if (style) fmt.paraStyle = style;
    const line = ed.doc.lineSpacingAt(node);
    if (line) fmt.lineSpacing = line;
    return fmt;
  }

  async function applyPaintedFormat(): Promise<boolean> {
    const fmt = ed.formatPainter?.fmt;
    if (!fmt || !ed.doc || !ed.hasRange()) return false;
    if (ed.blockMutationInViewing()) return false;
    if (ed.reviewMode === "suggesting") {
      ed.setStatus("Format painter isn't tracked yet; switch to Editing to paint formatting", "error");
      return false;
    }
    if (fmt.paraStyle) await ed.runToolbarEdit((a, b, c, d) => ed.doc!.setParagraphStyle(a, b, c, d, fmt.paraStyle!), { paragraphLevel: true });
    await ed.runToolbarEdit((a, b, c, d) =>
      ed.doc!.formatSelection(a, b, c, d, fmt.bold, fmt.italic, fmt.underline, fmt.strike),
    );
    if (fmt.underlineStyle) {
      await ed.runToolbarEdit((a, b, c, d) => ed.doc!.setUnderlineStyle(a, b, c, d, fmt.underlineStyle!));
    }
    if (fmt.underlineColor != null) {
      await ed.runToolbarEdit((a, b, c, d) => ed.doc!.setUnderlineColor(a, b, c, d, fmt.underlineColor!));
    }
    if (fmt.sizePoints != null) await ed.runToolbarEdit((a, b, c, d) => ed.doc!.setFontSize(a, b, c, d, fmt.sizePoints!));
    if (fmt.font) await ed.runToolbarEdit((a, b, c, d) => ed.doc!.setFont(a, b, c, d, fmt.font!));
    if (fmt.color) {
      const [r, g, b] = ed.hexToRgb(fmt.color);
      await ed.runToolbarEdit((a, x, c, d) => ed.doc!.setTextColor(a, x, c, d, r, g, b));
    }
    if (fmt.highlight) await ed.runToolbarEdit((a, b, c, d) => ed.doc!.setHighlight(a, b, c, d, fmt.highlight!));
    if (fmt.vertAlign) await ed.runToolbarEdit((a, b, c, d) => ed.doc!.setVertAlign(a, b, c, d, fmt.vertAlign!));
    if (fmt.align) await ed.runToolbarEdit((a, b, c, d) => ed.doc!.setAlignment(a, b, c, d, fmt.align!), { paragraphLevel: true });
    if (fmt.lineSpacing) await ed.runToolbarEdit((a, b, c, d) => ed.doc!.setLineSpacing(a, b, c, d, fmt.lineSpacing!), { paragraphLevel: true });
    ed.updateToolbar();
    return true;
  }

  function reflectFormatPainter() {
    const armed = !!ed.formatPainter;
    ed.formatPainterBtn?.setAttribute("aria-pressed", String(armed));
    ed.formatPainterBtn?.classList.toggle("is-sticky", !!ed.formatPainter?.sticky);
    setRootClass("body", "is-format-painting", armed);
    ed.updateToolbar?.();
  }

  function armFormatPainter(sticky?: boolean) {
    if (!ed.doc || !ed.selection) {
      ed.setStatus("Place the caret in text to copy its formatting", "error");
      return;
    }
    const fmt = captureFormatForPainter();
    if (!fmt) {
      ed.setStatus("Place the caret in text to copy its formatting", "error");
      return;
    }
    ed.formatPainter = { fmt, sticky: !!sticky };
    reflectFormatPainter();
    ed.setStatus(
      sticky
        ? "Format painter locked — paint successive selections; Esc or click the brush to stop"
        : "Format painter — click a word or drag over text to paint the copied formatting",
    );
  }

  function disarmFormatPainter(reason?: string) {
    if (!ed.formatPainter) return;
    ed.formatPainter = null;
    reflectFormatPainter();
    if (reason) ed.setStatus(reason);
  }

  async function paintFormatFromGesture(gesture: FormatPainterGesture | null | undefined, event: PointerEvent | MouseEvent) {
    if (!ed.hasRange()) {
      const page = gesture?.page || ed.pageFromClientPoint(event.clientX, event.clientY);
      if (page) ed.touchSelection.selectWord(page, event);
    }
    const painted = ed.hasRange() ? await applyPaintedFormat() : false;
    if (!ed.formatPainter?.sticky) disarmFormatPainter();
    else if (painted) ed.setStatus("Painted — keep painting or press Esc to stop");
  }

  ed.formatPainterBtn?.addEventListener("mousedown", (e) => e.preventDefault());
  ed.formatPainterBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    if (ed.formatPainterBtn?.disabled) return;
    if (e.detail >= 2) {
      armFormatPainter(true);
      return;
    }
    if (ed.formatPainter) {
      disarmFormatPainter("Format painter off");
      return;
    }
    armFormatPainter(false);
  });

  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape") return;
      if (ed.shapeDrawMode.armedToken()) {
        e.preventDefault();
        e.stopPropagation();
        ed.shapeDrawMode.disarm(true);
        return;
      }
      if (ed.formatPainter) {
        e.preventDefault();
        e.stopPropagation();
        disarmFormatPainter("Format painter off");
      }
    },
    { capture: true, signal: editorSignal() },
  );

  function suggestRunFormat(patch: RunFormatPatch) {
    return ed.runToolbarEdit((sn, so, en, eo) => {
      if (sn !== en) throw new Error("Tracked formatting requires one paragraph");
      return ed.doc!.suggestFormat(
        sn,
        Math.min(so, eo),
        Math.max(so, eo),
        patch.bold,
        patch.italic,
        patch.underline,
        patch.strike,
        patch.sizeHalfPoints,
        patch.color,
        patch.highlight,
        patch.vertAlign,
        patch.font,
        undefined,
        new Date().toISOString(),
      );
    }, { allowInSuggesting: true });
  }
  function armOrApplyRun(patch: RunFormatPatch, applyFn: () => unknown) {
    if (ed.hasRange()) {
      if (ed.reviewMode === "suggesting") suggestRunFormat(patch);
      else applyFn();
    } else if (ed.selection) {
      ed.pendingFormat = { ...(ed.pendingFormat || {}), ...patch };
      ed.updateToolbar();
    }
  }
  onButton(ed.superBtn, () => {
    const value = ed.superBtn.getAttribute("aria-pressed") === "true" ? "baseline" : "super";
    armOrApplyRun({ vertAlign: value }, () =>
      ed.runToolbarEdit((a, b, c, d) => ed.doc!.setVertAlign(a, b, c, d, value)),
    );
  });
  onButton(ed.subBtn, () => {
    const value = ed.subBtn.getAttribute("aria-pressed") === "true" ? "baseline" : "sub";
    armOrApplyRun({ vertAlign: value }, () =>
      ed.runToolbarEdit((a, b, c, d) => ed.doc!.setVertAlign(a, b, c, d, value)),
    );
  });
  for (const [key, btn] of Object.entries(ed.alignBtns ?? {})) {
    onButton(btn, () => ed.runToolbarEdit((a, b, c, d) => ed.doc!.setAlignment(a, b, c, d, key), { paragraphLevel: true }));
  }
  function adjustIndentCommand(delta: number) {
    if (!ed.selection || !ed.doc) return;
    const listKind = ed.doc.listStyleAt(ed.selection.focus.node);
    ed.runToolbarEdit((a, b, c, d) =>
      listKind
        ? ed.doc!.adjustListLevel(a, b, c, d, delta > 0 ? 1 : -1)
        : ed.doc!.adjustIndent(a, b, c, d, delta), { paragraphLevel: true });
  }
  onButton(ed.indentDecBtn, () => adjustIndentCommand(-360));
  onButton(ed.indentIncBtn, () => adjustIndentCommand(360));
  onButton(ed.bulletListBtn, () => ed.runToolbarEdit((a, b, c, d) => ed.doc!.toggleList(a, b, c, d, "bullet"), { paragraphLevel: true }));
  onButton(ed.numberedListBtn, () => ed.runToolbarEdit((a, b, c, d) => ed.doc!.toggleList(a, b, c, d, "numbered"), { paragraphLevel: true }));
  function toggleChecklistCommand() {
    ed.runToolbarEdit((a, b, c, d) => ed.doc!.toggleList(a, b, c, d, "checklist"), { paragraphLevel: true });
    void ed.ensureGlyphCoverage("checklist");
  }
  onButton(ed.checkListBtn, toggleChecklistCommand);
  onButton(ed.restartListBtn, () => {
    if (ed.selection && ed.doc) ed.runNodeEdit(() => ed.doc!.restartList(ed.selection!.focus.node));
  });
  onButton(ed.continueListBtn, () => {
    if (ed.selection && ed.doc) ed.runNodeEdit(() => ed.doc!.continueList(ed.selection!.focus.node));
  });

  async function insertLineBreakAtSelection() {
    if (!ed.doc || !ed.selection) return;
    if (ed.reviewMode === "suggesting") {
      ed.setStatus("Line breaks cannot be tracked yet; switch to Editing to insert one", "error");
      return;
    }
    if (ed.hasRange()) {
      const { anchor, focus } = ed.selection;
      const ok = await ed.runEdit(() =>
        ed.doc!.deleteSelection(anchor.node, anchor.offset, focus.node, focus.offset),
      );
      if (!ok || !ed.selection) return;
    }
    const at = ed.selection.focus;
    await ed.runEdit(() => ed.doc!.insertLineBreak(at.node, at.offset));
  }

  function applyFontSize(points: number | string, { report = true }: { report?: boolean } = {}): boolean {
    const pt = Number(points);
    const valid = Number.isFinite(pt) && pt >= 1 && pt <= 1638 && Number.isInteger(pt * 2);
    if (report && ed.fontSizeSel) {
      ed.fontSizeSel.setCustomValidity(
        valid ? "" : "Enter a font size from 1 to 1638 pt in 0.5 pt steps.",
      );
    }
    if (!valid) {
      if (report && ed.fontSizeSel) {
        ed.fontSizeSel.reportValidity();
        ed.updateToolbar();
      }
      return false;
    }
    armOrApplyRun({ sizeHalfPoints: Math.round(pt * 2) }, () =>
      ed.runToolbarEdit((a, b, c, d) => ed.doc!.setFontSize(a, b, c, d, pt)),
    );
    return true;
  }

  ed.fontSizeSel?.addEventListener("change", () => {
    if (!ed.fontSizeSel) return;
    if (ed.fontSizeSel.value.trim() === "") {
      ed.fontSizeSel.setCustomValidity("Enter a font size from 1 to 1638 pt in 0.5 pt steps.");
      ed.fontSizeSel.reportValidity();
      ed.updateToolbar();
      return;
    }
    applyFontSize(ed.fontSizeSel.value);
  });
  configurePopovers({ documentReady: () => !!ed.selection || !!ed.objectSelection, focusFallback: () => ed.focusEditorSurface() });
  const TWIPS_PER_POINT = 20;
  ed.tableStylePopover = registerPopover(ed.tableStyleBtn, ed.tableStyleMenu, () => {});

  ed.stylesMenuInput?.addEventListener("input", () => ed.renderStylesGallery());
  const stylesPopover = registerPopover(ed.stylesTrigger, ed.stylesMenu, () => {
    ed.renderStylesGallery("");
    ed.syncStylesGalleryActive();
  });

  return {
    TWIPS_PER_POINT, adjustIndentCommand, applyFontSize, armFormatPainter, armOrApplyRun,
    disarmFormatPainter, insertLineBreakAtSelection, paintFormatFromGesture, stylesPopover,
    toggleChecklistCommand,
  };
}
