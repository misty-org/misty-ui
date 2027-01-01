// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { onButton, closePopover } from "./popoverManager";
import { reflectControl } from "./controlState";
import { defineLocal, defineSlice, type DocsScope } from "./scope";

export type FormattingToolbarThunk = (startNode: string, startOffset: number, endNode: string, endOffset: number) => EditResult;

export type FormatToggle = "bold" | "italic" | "underline" | "strike";

export interface FormattingPosition {
  node: string;
  offset: number;
}

export interface FormattingReviewSurfaceEntry {
  buttons(): Array<HTMLElement | null>;
  ownsClick?: boolean;
  run: () => unknown;
  command: string;
}

export interface FormattingInsertSurfaceEntry {
  buttons: Array<HTMLElement | null>;
  activate?: (() => unknown) | null;
  command: string;
}

export interface FormattingLayoutSurfaceEntry {
  buttons?: () => Array<HTMLElement | null>;
  ownsClick?: boolean;
  run?: () => unknown;
  command: string;
}

export interface FormattingLinkTarget {
  node: string;
  start: number;
  end: number;
  text: string;
}

export const NO_TABLE_STYLE = "No table style";

export const tableStylesSlice = defineSlice("tableStyles", () => ({ styles: null as readonly string[] | null }));

export const formattingHooks = defineLocal("formattingHooks", () => ({
  chooseTableStyle: (_style: string): void => {},
}));

export interface EditorFormattingEd {
  readonly scope: DocsScope;
  readonly doc: WasmDocument | null;
  readonly selection: { anchor: FormattingPosition; focus: FormattingPosition } | null;
  pendingFormat: Record<string, unknown> | null;
  readonly reviewMode: string;
  currentFontFamily: string;
  currentUnderlineStyle: string;
  currentUnderlineColor: string;
  currentUnderlineMixed: boolean;
  readonly fontFamilyLabel: HTMLElement;
  readonly fontFamilyBtn: HTMLElement;
  readonly fmtButtons: Record<string, HTMLElement>;
  readonly underlineMenuBtn: HTMLElement;
  readonly tableStylePopover: Parameters<typeof closePopover>[0];
  readonly clearFormattingBtn: HTMLElement;
  readonly REVIEW_SURFACE: readonly FormattingReviewSurfaceEntry[];
  readonly INSERT_SURFACE: readonly FormattingInsertSurfaceEntry[];
  readonly LAYOUT_SURFACE: readonly FormattingLayoutSurfaceEntry[];
  readonly REFERENCE_SURFACE: readonly FormattingLayoutSurfaceEntry[];
  runEdit(edit: () => EditResult, opts?: { typing?: boolean; text?: boolean; gate?: boolean; keepView?: boolean; keepSelection?: boolean }): Promise<unknown>;
  runToolbarEdit(thunk: FormattingToolbarThunk, opts?: { allowInSuggesting?: boolean; paragraphLevel?: boolean }): Promise<void>;
  setStatus(text: string, kind?: string): void;
  hasRange(): boolean | null;
  selEndpoints(): [string, number, string, number] | null;
  updateToolbar(): void;
  armOrApplyRun(patch: Record<string, unknown>, applyFn: () => unknown): void;
  openLinkDialog(target: FormattingLinkTarget): void;
}

export function createFormatting(ed: EditorFormattingEd) {
  async function suggestAcrossParagraphs(start: FormattingPosition, end: FormattingPosition, text?: string | null): Promise<boolean> {
    try {
      await ed.runEdit(() => text == null
        ? ed.doc!.suggestDeleteRange(start.node, start.offset, end.node, end.offset, undefined, new Date().toISOString())
        : ed.doc!.suggestReplaceRange(start.node, start.offset, end.node, end.offset, text, undefined, new Date().toISOString()));
      return true;
    } catch (error) {
      ed.setStatus(String((error as { message?: unknown } | null)?.message ?? error), "error");
      return false;
    }
  }

  function selectionFormat() {
    if (!ed.doc || !ed.hasRange()) return null;
    const [sn, so, en, eo] = ed.selEndpoints()!;
    const f = ed.doc.selectionFormat(sn, so, en, eo);
    const state = {
      bold: f.bold,
      italic: f.italic,
      underline: f.underline,
      strike: f.strike,
      boldState: f.boldState,
      italicState: f.italicState,
      underlineState: f.underlineState,
      strikeState: f.strikeState,
    };
    f.free();
    return state;
  }

  function caretFormatState() {
    if (!ed.doc || !ed.selection) return { bold: false, italic: false, underline: false, strike: false };
    const f = ed.doc.caretFormat(ed.selection.focus.node, ed.selection.focus.offset);
    const state = {
      bold: f.bold,
      italic: f.italic,
      underline: f.underline,
      strike: f.strike,
      boldState: f.boldState,
      italicState: f.italicState,
      underlineState: f.underlineState,
      strikeState: f.strikeState,
    };
    f.free();
    return state;
  }

  function reflectFontFamily(family?: string | null) {
    ed.currentFontFamily = family || "";
    ed.fontFamilyLabel.textContent = family || "Font";
    ed.fontFamilyLabel.style.fontFamily = family ? `"${family}", system-ui, sans-serif` : "";
    ed.fontFamilyBtn.classList.toggle("is-placeholder", !family);
    reflectControl(ed.fontFamilyBtn, { title: family ? `Font: ${family}` : "Font" }, ed.scope);
  }

  const UNDERLINE_STYLE_LABELS = new Map([
    ["none", "None"],
    ["single", "Single"],
    ["double", "Double"],
    ["thick", "Thick"],
    ["dotted", "Dotted"],
    ["dashed", "Dashed"],
    ["dotDash", "Dot-dash"],
    ["wavy", "Wavy"],
    ["words", "Words only"],
  ]);

  function reflectUnderlineControl(style?: string | null, color?: string | null, mixed = false) {
    const canonical = style || "single";
    ed.currentUnderlineStyle = canonical;
    ed.currentUnderlineColor = color || "";
    ed.currentUnderlineMixed = mixed;
    ed.fmtButtons.underline.dataset.underlineStyle = canonical;
    ed.fmtButtons.underline.style.setProperty("--underline-color", color || "currentColor");
    ed.underlineMenuBtn.closest(".underline-split")?.classList.toggle("is-mixed", mixed);
    reflectControl(ed.underlineMenuBtn, {
      title: mixed
        ? "Underline style and color: Mixed"
        : `Underline: ${UNDERLINE_STYLE_LABELS.get(canonical) || canonical}${color ? ` · ${color.toUpperCase()}` : " · Automatic color"}`,
    }, ed.scope);
  }

  function toggleFormat(prop: FormatToggle) {
    if (!ed.hasRange()) {
      const current = ed.pendingFormat?.[prop] ?? caretFormatState()[prop];
      ed.pendingFormat = { ...(ed.pendingFormat || {}), [prop]: !current };
      ed.updateToolbar();
      return;
    }
    const state = selectionFormat();
    if (!state) return;
    const patch = {
      [prop]: !state[prop],
    };
    ed.armOrApplyRun(patch, () =>
      ed.runToolbarEdit((sn, so, en, eo) => ed.doc!.formatSelection(
        sn,
        so,
        en,
        eo,
        prop === "bold" ? !state.bold : undefined,
        prop === "italic" ? !state.italic : undefined,
        prop === "underline" ? !state.underline : undefined,
        prop === "strike" ? !state.strike : undefined,
      )),
    );
  }

  function hexToRgb(hex: string): [number, number, number] {
    return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  }

  const formatToggleCache = new Map<string, HTMLElement[]>();

  function formatToggleButtons(key: string): HTMLElement[] {
    let buttons = formatToggleCache.get(key);
    if (!buttons) {
      buttons = [...new Set([ed.fmtButtons[key], ...ed.scope.body.querySelectorAll<HTMLElement>(`[data-fmt="${key}"]`)])]
        .filter(Boolean);
      formatToggleCache.set(key, buttons);
    }
    return buttons;
  }

  function populateTableStyles() {
    tableStylesSlice.set(ed.scope, { styles: [...(ed.doc?.listTableStyles?.() || [])] });
  }

  formattingHooks(ed.scope).chooseTableStyle = (style) => {
    if (!ed.selection || !ed.doc) return;
    closePopover(ed.tableStylePopover);
    ed.runEdit(() => ed.doc!.applyTableStyle(ed.selection!.focus.node, style), { gate: true });
  };

  function editSelectionLink() {
    if (!ed.doc || !ed.selection || !ed.hasRange()) return;
    const { anchor, focus } = ed.selection;
    if (anchor.node !== focus.node) {
      ed.setStatus("Links must stay within one paragraph", "error");
      return;
    }
    const start = Math.min(anchor.offset, focus.offset);
    const end = Math.max(anchor.offset, focus.offset);
    const text = ed.doc.copyText(anchor.node, start, anchor.node, end);
    ed.openLinkDialog({ node: anchor.node, start, end, text });
  }

  for (const entry of ed.REVIEW_SURFACE) {
    for (const button of entry.buttons()) {
      if (!button) continue;
      if (!entry.ownsClick) onButton(button, entry.run);
      button.dataset.command = entry.command;
    }
  }

  for (const entry of ed.INSERT_SURFACE) {
    for (const button of entry.buttons) {
      if (!button) continue;
      if (entry.activate) onButton(button, entry.activate);
      button.dataset.command = entry.command;
    }
  }

  for (const entry of [...ed.LAYOUT_SURFACE, ...ed.REFERENCE_SURFACE]) {
    for (const button of entry.buttons?.() ?? []) {
      if (!button) continue;
      button.dataset.command = entry.command;
      button.dataset.enabledTitle = button.title;
      if (entry.run && !entry.ownsClick) onButton(button, entry.run);
    }
  }
  for (const key of ["bold", "italic", "underline", "strike"] as const) {
    onButton(ed.fmtButtons[key], () => toggleFormat(key));
  }
  onButton(ed.clearFormattingBtn, () => {
    if (!ed.hasRange()) {
      ed.setStatus("Select the text whose formatting you want to clear", "error");
      return;
    }
    if (ed.reviewMode === "suggesting") {
      ed.setStatus("Clear formatting is not tracked; switch to Editing to apply it", "error");
      return;
    }
    ed.runToolbarEdit((a, b, c, d) => ed.doc!.clearFormatting(a, b, a === c ? d : ed.doc!.paragraphLength(a)));
  });

  return {
    NO_TABLE_STYLE, UNDERLINE_STYLE_LABELS, caretFormatState, editSelectionLink,
    formatToggleButtons, formatToggleCache, hexToRgb, populateTableStyles, reflectFontFamily,
    reflectUnderlineControl, selectionFormat, suggestAcrossParagraphs, toggleFormat,
  };
}
