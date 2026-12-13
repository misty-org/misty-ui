// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Text colour and highlight: the swatch popovers, recent colours, and the
// underline style menu. Moved out of `main.js` unchanged (docs/177); it reaches
// the rest of the editor only through the context `ed`.
import type { EditResult, WasmDocument } from "../pkg/casual_doc_wasm";
import { closePopover, definePopover, registerPopover } from "./popover_manager";
import { HIGHLIGHT_COLORS, HIGHLIGHT_LABEL, TEXT_STANDARD_COLORS, highlightHex } from "./palettes";
import { commit, currentScope, defineLocal, defineSlice } from "./scope";

/** One swatch cell as the pickers render it (`picker_chrome.ts`'s `makeSwatchCell`): `value` is what gets applied
 *  (a hex for text, a named colour for highlight), `color` the display hex, `label` its tooltip and name. */
export interface SwatchView {
  value: string;
  color: string;
  label: string;
  active: boolean;
}

/** A colour picker menu's contents: the standard swatches and the recently used row. */
export interface ColorMenuView {
  kind: "text" | "highlight";
  swatches: readonly SwatchView[];
  recents: readonly SwatchView[];
  labels: { reset: string; heading: string; recent: string; more: string };
}

/** The underline menu's contents: the style radio group (`current` null while mixed), the Automatic row, the
 *  colour swatches and the recent row. */
export interface UnderlineMenuView {
  styles: readonly { style: string; label: string; preview: string }[];
  current: string | null;
  automatic: boolean;
  swatches: readonly SwatchView[];
  recents: readonly SwatchView[];
  labels: { style: string; color: string; automatic: string; recent: string; more: string };
}

/** The four colour menus: the ribbon's two and the floating selection toolbar's two. */
export type ColorMenuKey = "text" | "highlight" | "selText" | "selHighlight";

/** What the colour pickers render: each menu's rows (null until it first opens), the underline menu's, and the
 *  colour bars under the ribbon's and the selection toolbar's "A" and highlighter (`textBar` the bar's colour,
 *  `highlightBar` the highlighter's colour or null for none; neither set until first reflected). */
export const fontColorSlice = defineSlice("fontColor", () => ({
  menus: {} as Readonly<Partial<Record<ColorMenuKey, ColorMenuView>>>,
  underline: null as UnderlineMenuView | null,
  textBar: null as string | null,
  highlightBar: undefined as string | null | undefined,
}));

/** The pickers' handlers, installed by `createFontColor` for the menus to call. */
export const fontColorHooks = defineLocal("fontColorHooks", () => ({
  pickText: (_menu: ColorMenuKey, _value: string | null, _more: boolean) => {},
  pickHighlight: (_menu: ColorMenuKey, _name: string) => {},
  underlineStyle: (_style: string, _dismiss: boolean) => {},
  underlineColor: (_color: string) => {},
  underlineMore: () => {},
}));

export type FontColorToolbarThunk = (startNode: string, startOffset: number, endNode: string, endOffset: number) => EditResult;

export interface EditorFontColorEd {
  readonly doc: WasmDocument | null;
  readonly selection: unknown;
  pendingFormat: Record<string, unknown> | null;
  readonly reviewMode: string;
  lastTextColor: string;
  lastHighlight: string;
  readonly textColorMenu: HTMLElement;
  readonly highlightMenu: HTMLElement;
  readonly underlineMenu: HTMLElement;
  readonly textColorCaret: HTMLElement;
  readonly highlightCaret: HTMLElement;
  readonly underlineMenuBtn: HTMLElement;
  readonly underlineColorInput: HTMLInputElement;
  readonly textColorInput: HTMLInputElement;
  readonly selTextColorBtn: HTMLElement;
  readonly selTextColorMenu: HTMLElement;
  readonly selHighlightBtn: HTMLElement;
  readonly selHighlightMenu: HTMLElement;
  readonly UNDERLINE_STYLE_LABELS: Map<string, string>;
  readonly currentUnderlineMixed: boolean;
  readonly currentUnderlineStyle: string;
  readonly currentUnderlineColor: string;
  runToolbarEdit(thunk: FontColorToolbarThunk, opts?: { allowInSuggesting?: boolean; paragraphLevel?: boolean }): Promise<void>;
  hasRange(): boolean | null;
  updateToolbar(): void;
  focusEditorSurface(): void;
  applyTextColor(hex: string): void;
  applyHighlight(name: string): void;
}

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createFontColor(ed: EditorFontColorEd) {
  const scope = currentScope();
  // -- Font family menu, color/highlight pickers, grow/shrink, change case -------
  // (Q1/Q2/Q5) Real dropdown swatch pickers replace the raw OS color input and
  // the native highlight <select>; a searchable font menu replaces the native
  // font <select>; A⁺/A⁻ step the standard sizes; a Change case menu transforms
  // the selection through the existing rich-run copy/paste ops (no new engine op).

  // The swatch vocabularies themselves live in `palettes.mjs`: literal data plus
  // one lookup, with the engine-parity guard that keeps the highlight list from
  // falling behind `HighlightColor`.

  // Session-remembered recently-used swatches (most-recent first, deduped, capped).
  const recentTextColors: string[] = [];
  const recentHighlights: string[] = [];
  const recentUnderlineColors: string[] = [];
  function recordRecent(list: string[], value: string) {
    const i = list.indexOf(value);
    if (i !== -1) list.splice(i, 1);
    list.unshift(value);
    if (list.length > 10) list.length = 10;
  }


  /** Reflect the current text color onto the "A" underline bar (and remember it as
   *  the color the split-button's apply half reapplies). */
  function reflectTextColorSwatch(hex?: string | null) {
    if (hex) ed.lastTextColor = hex;
    fontColorSlice.set(scope, { textBar: ed.lastTextColor });
  }
  /** Reflect the current highlight onto the highlighter bar (transparent for none). */
  function reflectHighlightSwatch(name?: string | null) {
    if (name && name !== "none") ed.lastHighlight = name;
    const hex = name === "none" ? null : highlightHex(name || ed.lastHighlight);
    fontColorSlice.set(scope, { highlightBar: hex || null });
  }

  /** (Re)renders a color picker menu, marking the active swatch and refreshing the
   *  recently-used row. Called on each open via the popover's reflect hook. The
   *  menu's SHAPE is `picker_chrome.mjs`; what is here is the two vocabularies and
   *  the session state that decide which swatch is lit. */
  function renderColorMenu(kind: "text" | "highlight", menu: ColorMenuKey = kind) {
    const isText = kind === "text";
    const active = isText ? ed.lastTextColor.toLowerCase() : ed.lastHighlight;
    const colorOf = (v: string) => (isText ? v : highlightHex(v) ?? "#000000");
    const labelOf = (v: string) => (isText ? v.toUpperCase() : HIGHLIGHT_LABEL.get(v) ?? v);
    const matches = (v: string) => (isText ? v.toLowerCase() === active : v === active);
    const cell = (v: string): SwatchView => ({ value: v, color: colorOf(v), label: labelOf(v), active: matches(v) });
    const swatches = isText ? TEXT_STANDARD_COLORS : HIGHLIGHT_COLORS.map((c) => c.name);
    const recents = isText ? recentTextColors : recentHighlights;
    const view: ColorMenuView = {
      kind,
      swatches: swatches.map(cell),
      recents: recents.map(cell),
      labels: { reset: isText ? "Automatic" : "No color", heading: isText ? "Standard colors" : "Highlight colors", recent: "Recent", more: "More colors…" },
    };
    commit(() => fontColorSlice.set(scope, (state) => ({ menus: { ...state.menus, [menu]: view } })));
  }

  /** Builds the combined underline style/color menu from canonical engine tokens.
   *  The explicit Automatic row maps to `Some(None)` in the edit delta. */
  function renderUnderlineMenu() {
    // The menu is rebuilt on every open, so the group is bound per render. It is a
    // real radio group — one of the eleven underline styles is always the current
    // one — and it now gets the same single Tab stop and arrow behaviour as every
    // other segmented control instead of eleven Tab stops and dead arrows.
    const cell = (hex: string): SwatchView => ({
      value: hex,
      color: hex,
      label: `Underline ${hex.toUpperCase()}`,
      active: !ed.currentUnderlineMixed && hex.toLowerCase() === ed.currentUnderlineColor.toLowerCase(),
    });
    const view: UnderlineMenuView = {
      styles: [...ed.UNDERLINE_STYLE_LABELS].map(([style, label]) => ({ style, label, preview: style === "none" ? "ab" : "Sample" })),
      current: ed.currentUnderlineMixed ? null : ed.currentUnderlineStyle,
      automatic: !ed.currentUnderlineMixed && !ed.currentUnderlineColor,
      swatches: TEXT_STANDARD_COLORS.map(cell),
      recents: recentUnderlineColors.map(cell),
      labels: { style: "Underline style", color: "Underline color", automatic: "Automatic (text color)", recent: "Recent", more: "More colors…" },
    };
    commit(() => fontColorSlice.set(scope, { underline: view }));
  }

  const textColorPopover = registerPopover(ed.textColorCaret, ed.textColorMenu, () => renderColorMenu("text"));
  const highlightPopover = registerPopover(ed.highlightCaret, ed.highlightMenu, () => renderColorMenu("highlight"));
  const underlinePopover = registerPopover(ed.underlineMenuBtn, ed.underlineMenu, renderUnderlineMenu);

  // HF-255. Suggesting mode used to refuse an underline style or colour with
  // "not tracked yet"; the tracked-format delta carries both, so a range now
  // records a suggestion (`suggestUnderline`) and a caret arms the format, which
  // `typeArmedCharacter` types as a tracked insert. Word tracks both as a
  // formatting change; so does this.
  function applyUnderlineRange(style: string | undefined, color: string | undefined, direct: () => Promise<void>) {
    if (ed.reviewMode !== "suggesting") return direct();
    return ed.runToolbarEdit(
      (a, b, c, d) => ed.doc!.suggestUnderline(a, b, c, d, style, color, new Date().toISOString()),
      { allowInSuggesting: true },
    );
  }

  function armOrApplyUnderline(patch: Record<string, unknown>, style: string | undefined, color: string | undefined, direct: () => Promise<void>) {
    if (ed.hasRange()) return applyUnderlineRange(style, color, direct);
    if (ed.selection) {
      ed.pendingFormat = { ...(ed.pendingFormat || {}), ...patch };
      ed.updateToolbar();
    }
  }

  function applyUnderlineStyle(style: string) {
    const patch = style === "none"
      ? { underline: false, underlineStyle: "single", underlineColor: "" }
      : { underline: true, underlineStyle: style };
    armOrApplyUnderline(patch, style, undefined, () =>
      ed.runToolbarEdit((a, b, c, d) => ed.doc!.setUnderlineStyle(a, b, c, d, style)),
    );
  }

  function applyUnderlineColor(color: string) {
    const patch = color ? { underline: true, underlineColor: color } : { underlineColor: "" };
    armOrApplyUnderline(patch, undefined, color, () =>
      ed.runToolbarEdit((a, b, c, d) => ed.doc!.setUnderlineColor(a, b, c, d, color)),
    );
  }

  const hooks = fontColorHooks(scope);
  hooks.underlineStyle = (style, dismiss) => {
    applyUnderlineStyle(style);
    fontColorSlice.set(scope, (state) => (state.underline ? { underline: { ...state.underline, current: style } } : {}));
    // The style radio group applies the pick itself (so the arrow keys work, which
    // is the whole of `109` UX-021); what a POINTER pick adds is dismissal.
    if (!dismiss) return;
    closePopover(underlinePopover);
    ed.focusEditorSurface();
  };
  hooks.underlineMore = () => {
    ed.underlineColorInput.value = ed.currentUnderlineColor || "#000000";
    ed.underlineColorInput.click();
  };
  hooks.underlineColor = (color) => {
    applyUnderlineColor(color);
    if (color) recordRecent(recentUnderlineColors, color);
    closePopover(underlinePopover);
    ed.focusEditorSurface();
  };
  ed.underlineColorInput.addEventListener("change", () => {
    const color = ed.underlineColorInput.value;
    applyUnderlineColor(color);
    recordRecent(recentUnderlineColors, color);
    closePopover(underlinePopover);
    ed.focusEditorSurface();
  });

  // One text-color menu-click handler, shared by the ribbon menu and the floating
  // selection-toolbar menu. `popover` is the popover to close after applying; the
  // apply goes through the same `applyTextColor` path (one undoable action, gated
  // in Viewing/Suggesting). (mousedown is preventDefault'd by the popover manager,
  // so the document selection survives the pointer press.)
  function handleTextColorMenuClick(value: string | null, more: boolean, popover: ReturnType<typeof registerPopover>) {
    if (more) {
      ed.textColorInput.value = ed.lastTextColor;
      ed.textColorInput.click(); // opens the OS color input as the custom fallback
      return;
    }
    const hex = value === null ? "#000000" : value;
    ed.applyTextColor(hex);
    ed.lastTextColor = hex;
    if (value !== null) recordRecent(recentTextColors, hex);
    reflectTextColorSwatch(hex);
    closePopover(popover);
    ed.focusEditorSurface();
  }
  function handleHighlightMenuClick(name: string, popover: ReturnType<typeof registerPopover>) {
    ed.applyHighlight(name);
    if (name !== "none") {
      ed.lastHighlight = name;
      recordRecent(recentHighlights, name);
    }
    reflectHighlightSwatch(name);
    closePopover(popover);
    ed.focusEditorSurface();
  }

  // "More colors…" custom fallback commits when the OS picker closes.
  ed.textColorInput.addEventListener("change", () => {
    const hex = ed.textColorInput.value;
    ed.applyTextColor(hex);
    ed.lastTextColor = hex;
    recordRecent(recentTextColors, hex);
    reflectTextColorSwatch(hex);
  });


  // Floating selection-toolbar pickers: same renderer, same apply path, popovers
  // anchored to the floating buttons so they open next to the selection. Registered
  // after the ribbon popovers so the ribbon behavior is untouched.
  const selTextColorPopover = definePopover("selTextColor", () =>
    renderColorMenu("text", "selText"),
  );
  const selHighlightPopover = definePopover("selHighlight", () =>
    renderColorMenu("highlight", "selHighlight"),
  );
  hooks.pickText = (menu, value, more) => handleTextColorMenuClick(value, more, menu === "selText" ? selTextColorPopover : textColorPopover);
  hooks.pickHighlight = (menu, name) => handleHighlightMenuClick(name, menu === "selHighlight" ? selHighlightPopover : highlightPopover);

  return {
    applyUnderlineStyle, highlightPopover, recentHighlights, recentTextColors, recordRecent,
    reflectHighlightSwatch, reflectTextColorSwatch, textColorPopover,
  };
}
