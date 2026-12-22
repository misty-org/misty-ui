// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The font family menu (searchable, each name in its own face, recently used),
// grow and shrink font, change case, and the list marker galleries. Moved out
// of `main.js` unchanged (docs/177); it reaches the rest of the editor only
// through the context `ed`.
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { recaseRichRuns } from "./text_rules";
import { nextFontSizeStep } from "./style_picker";
import { onButton, closePopover, registerPopover } from "./popover_manager";
import { commit, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

export type FontMenuToolbarThunk = (startNode: string, startOffset: number, endNode: string, endOffset: number) => EditResult;

/** One font in the font menu's list. */
export interface FontMenuRow {
  name: string;
  group?: string;
  current: boolean;
}

/** What the font menu's list shows: the recently-used fonts (under their heading) and the rest, which row the
 *  keyboard is on, and whether nothing matched. */
export const fontMenuSlice = defineSlice("fontMenu", () => ({
  recent: [] as readonly FontMenuRow[],
  inventory: [] as readonly FontMenuRow[],
  active: -1,
  empty: false,
}));

/** The font list's press, for its component. */
export const fontMenuHooks = defineLocal("fontMenu", () => ({ choose: (_name: string): void => {} }));

export interface EditorFontMenuEd {
  readonly scope: DocsScope;
  readonly doc: WasmDocument | null;
  readonly selection: { anchor: { node: string; offset: number }; focus: { node: string; offset: number } } | null;
  readonly pendingFormat: { sizeHalfPoints?: number | null; [key: string]: unknown } | null;
  readonly currentFontFamily: string;
  readonly fontMenuInput: HTMLInputElement;
  readonly fontMenuList: HTMLElement;
  readonly fontMenuEmpty: HTMLElement;
  readonly fontFamilyBtn: HTMLElement;
  readonly fontMenu: HTMLElement;
  readonly fontSizeSel: HTMLInputElement | HTMLSelectElement;
  readonly growFontBtn: HTMLElement;
  readonly shrinkFontBtn: HTMLElement;
  readonly changeCaseBtn: HTMLElement;
  readonly changeCaseMenu: HTMLElement;
  applyFontFamily(name: string): void;
  reflectFontFamily(name: string): void;
  recordRecent(list: string[], value: string): void;
  focusEditorSurface(): void;
  armOrApplyRun(patch: Record<string, unknown>, applyFn: () => unknown): void;
  runToolbarEdit(thunk: FontMenuToolbarThunk, opts?: { allowInSuggesting?: boolean; paragraphLevel?: boolean }): Promise<void>;
  hasRange(): boolean | null;
  pasteRichRunsJson(json: string): Promise<unknown>;
}

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createFontMenu(ed: EditorFontMenuEd) {
  // ---- Font family menu (Q2): searchable, own-typeface, recently-used group ----
  // No font-enumeration API is exposed to the webapp, so this is a curated common
  // list (the registry seam populates faces for rendering; this list is the menu
  // inventory). The caret's actual family is always included so an imported font
  // stays selectable/visible even when it is not in the list.
  const COMMON_FONTS = [
    "Arial", "Calibri", "Cambria", "Comic Sans MS", "Consolas", "Courier New",
    "Georgia", "Helvetica", "Lato", "Montserrat", "Noto Sans", "Noto Serif",
    "Open Sans", "Roboto", "Segoe UI", "Tahoma", "Times New Roman",
    "Trebuchet MS", "Verdana",
  ];
  const scope = ed.scope;
  const recentFonts: string[] = [];
  let fontMenuActiveIndex = -1;

  function fontInventory(): string[] {
    const all = new Set(COMMON_FONTS);
    if (ed.currentFontFamily) all.add(ed.currentFontFamily);
    return [...all].sort((a, b) => a.localeCompare(b));
  }

  /** (Re)renders the font list filtered by the search box; recently-used first,
   *  then the alphabetical inventory, each name shown in its own typeface. */
  function renderFontMenu() {
    const query = ed.fontMenuInput.value.trim().toLowerCase();
    const match = (name: string) => name.toLowerCase().includes(query);
    const recent = recentFonts.filter(match);
    const inventory = fontInventory().filter((name) => match(name) && !recent.includes(name));
    const row = (name: string, group?: string): FontMenuRow => ({ name, group, current: name === ed.currentFontFamily });
    const rows = [...recent.map((name) => row(name, "recent")), ...inventory.map((name) => row(name))];
    // Default the active row to the current font (or the first row).
    fontMenuActiveIndex = rows.findIndex((r) => r.name === ed.currentFontFamily);
    if (fontMenuActiveIndex < 0 && rows.length) fontMenuActiveIndex = 0;
    commit(() =>
      fontMenuSlice.set(scope, {
        recent: rows.slice(0, recent.length),
        inventory: rows.slice(recent.length),
        empty: rows.length === 0,
      }),
    );
    paintFontActive();
  }
  function fontRows(): readonly FontMenuRow[] {
    const state = fontMenuSlice.get(scope);
    return [...state.recent, ...state.inventory];
  }
  function paintFontActive() {
    commit(() => fontMenuSlice.set(scope, { active: fontMenuActiveIndex }));
    elementOf(scope, `fontMenuRow:${fontMenuActiveIndex}`)?.scrollIntoView({ block: "nearest" });
  }
  function chooseFont(name: string) {
    ed.applyFontFamily(name);
    ed.reflectFontFamily(name);
    ed.recordRecent(recentFonts, name);
    closePopover(fontPopover);
    ed.focusEditorSurface();
  }

  const fontPopover = registerPopover(ed.fontFamilyBtn, ed.fontMenu, () => {
    ed.fontMenuInput.value = "";
    renderFontMenu();
    requestAnimationFrame(() => ed.fontMenuInput.focus());
  });
  ed.fontMenuInput.addEventListener("input", renderFontMenu);
  ed.fontMenuInput.addEventListener("keydown", (e) => {
    const rows = fontRows();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      fontMenuActiveIndex = Math.min(rows.length - 1, fontMenuActiveIndex + 1);
      paintFontActive();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      fontMenuActiveIndex = Math.max(0, fontMenuActiveIndex - 1);
      paintFontActive();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const row = rows[fontMenuActiveIndex];
      if (row) chooseFont(row.name);
    }
  });
  fontMenuHooks(scope).choose = chooseFont;

  // ---- Grow / shrink font (Q5) -------------------------------------------------
  // The ladder and the step rule are `nextFontSizeStep` in `style_picker.mjs`,
  // beside `previewPx`: both are point sizes, and the epsilon and the past-the-end
  // behaviour are exactly the parts that want a unit test rather than a browser.
  function currentFontPt(): number {
    const v = Number(ed.fontSizeSel.value);
    if (Number.isFinite(v) && v >= 1) return v;
    if (ed.pendingFormat?.sizeHalfPoints != null) return ed.pendingFormat.sizeHalfPoints / 2;
    return 11;
  }
  function stepFontSize(dir: number) {
    const next = nextFontSizeStep(currentFontPt(), dir);
    ed.armOrApplyRun({ sizeHalfPoints: Math.round(next * 2) }, () =>
      ed.runToolbarEdit((a, b, c, d) => ed.doc!.setFontSize(a, b, c, d, next)),
    );
  }
  onButton(ed.growFontBtn, () => stepFontSize(1));
  onButton(ed.shrinkFontBtn, () => stepFontSize(-1));

  // ---- Change case (Q5): transform selected text, preserving per-run format ----
  // The cross-run re-slicing rule is `recaseRichRuns` in `text_rules.mjs`, with
  // the two formatting boundaries that make it hard; what is left here is reading
  // the runs out of the engine and writing them back.
  async function applyChangeCase(mode: string) {
    if (!ed.doc || !ed.hasRange()) return;
    const { anchor, focus } = ed.selection!;
    let runs: unknown;
    try {
      runs = JSON.parse(ed.doc.copyRichRuns(anchor.node, anchor.offset, focus.node, focus.offset));
    } catch {
      return;
    }
    if (!Array.isArray(runs) || !runs.length) return;
    await ed.pasteRichRunsJson(JSON.stringify(recaseRichRuns(runs, mode)));
  }
  const changeCasePopover = registerPopover(ed.changeCaseBtn, ed.changeCaseMenu, () => {});
  ed.changeCaseMenu.addEventListener("click", (e) => {
    const item = (e.target as Element).closest<HTMLElement>("[data-case]");
    if (!item) return;
    closePopover(changeCasePopover);
    void applyChangeCase(item.dataset.case!);
  });

  // -- List marker-format galleries (bullet glyph / number format) ---------------
  // The bullet and numbered buttons carry a ▾ split that opens a small gallery of
  // marker choices; picking one retargets the caret's list through the gated
  // `setListFormat` path (one undo; blocked in Viewing/Suggesting like the sibling
  // restart/continue list ops). The main button keeps its plain on/off toggle.
  /** Mark the gallery cell matching the caret's current list marker as checked. */
  function reflectListGallery(menu: HTMLElement) {
    const current = ed.doc && ed.selection ? ed.doc.listFormatAt(ed.selection.focus.node) : "";
    for (const cell of menu.querySelectorAll<HTMLElement>(".list-gallery-cell")) {
      cell.setAttribute("aria-checked", String(cell.dataset.spec === current));
    }
  }
  return { applyChangeCase, fontInventory, reflectListGallery, stepFontSize };
}
