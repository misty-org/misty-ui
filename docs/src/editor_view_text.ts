// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// View and text extras: Dark document, Multiple pages, Print selection, the
// personal dictionary, Alt+X and Insert text from file (`docs/153`
// shell.dark-document, shell.multiple-pages-view, shell.print-selection,
// review.personal-dictionary-manage, text.unicode-code-toggle, page.textFromFile).
//
// One module for six small capabilities because each is a few dozen lines of
// chrome over an engine call or a pure rule that lives elsewhere
// (`page_scroll.mjs`'s page grid, `unicode_toggle.mjs`, `print_selection.rs`,
// `insert_file.rs`), and `main.js` pays one import, one construction and one
// context getter for all of them. It reaches the editor only through `ed`.
//
// Every one of them is reachable from the palette (`paletteRows`) and from a
// menu (`command_taxonomy.mjs`); Print selection is on the text context menu as
// well, where ONLYOFFICE puts it, and Alt+X is a chord (`keymap.mjs`).
import { t } from "./i18n";
import { importFormatForName } from "./format_io";
import { editRefusalMessage } from "./edit_errors";
import { defineModal } from "./modal";
import { loadPrefObject, savePrefObject } from "./prefs";
import { printDocument } from "./print";
import { insertFileLossMessage } from "./paste_loss";
import { PAGE_GAP_PX, setPageGrid } from "./page_scroll";
import { stringIndexToByteOffset } from "./text_rules";
import { toggleBeforeCaret, toggleSelection } from "./unicode_toggle";
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { currentScope, defineLocal, defineSlice, elementOf } from "./scope";

/** View preferences: per reader, never in the file (Word keeps both as view
 *  state; ONLYOFFICE keeps Multiple pages in local storage). */
const PREF_KEY = "misty-docs.viewExtras";
const PREF_DEFAULTS = Object.freeze({ darkDocument: false, multiplePages: false });

/** CSS px per twip at 100% zoom. */
const CSS_PER_TWIP_AT_100 = 96 / 1440;

/** The viewport's horizontal breathing room either side of a row of pages. */
const ROW_MARGIN_PX = 48;

export interface MultiplePagesZoomInput {
  viewportWidth: number;
  pageWidthTwip: number;
  currentZoom: number;
  minZoom?: number;
}

export interface ViewTextPreference {
  darkDocument: boolean;
  multiplePages: boolean;
}

export interface ViewTextPaletteRow {
  id: string;
  label: string;
  group: string;
  kw: string;
  noDoc?: boolean;
  enabled?: boolean;
  disabledReason?: string;
  run: () => void;
}

export interface EditorViewTextEd {
  doc: WasmDocument | null;
  selection: { anchor: { node: string; offset: number }; focus: { node: string; offset: number } } | null;
  viewportEl: HTMLElement | null | undefined;
  pagesEl: HTMLElement;
  pages: { wTwip?: number }[] | null | undefined;
  zoomFactor: number;
  reviewMode: string;
  HOST_CAPS: Set<string>;
  SESSION?: { sentenceFor?: (code: string) => string } | null;
  reflowView?: { isOn?(): boolean } | null;
  spellChecker?: {
    personalWords(): Iterable<string>;
    addToDictionary(word: string): Promise<boolean>;
    removeFromDictionary(word: string): Promise<boolean>;
    clearDictionary(): Promise<boolean>;
  } | null;
  setStatus(text: string, kind?: string): void;
  setZoom(factor: number, restoreFocus?: boolean): void;
  renderAll?(): Promise<unknown> | unknown;
  hasRange(): boolean | null;
  runEdit(thunk: () => EditResult, options?: { gate?: boolean }): Promise<unknown>;
  blockMutationInViewing(): boolean;
}

/** The zoom Multiple pages drops to so that two pages sit side by side, at most
 *  the current zoom and never below 25%: the widest page twice, plus the gap,
 *  inside the viewport. Pure, so `editor_view_text.test.mjs`-style questions
 *  are arithmetic. */
export function multiplePagesZoom({ viewportWidth, pageWidthTwip, currentZoom, minZoom = 0.25 }: MultiplePagesZoomInput) {
  const pageAt100 = pageWidthTwip * CSS_PER_TWIP_AT_100;
  if (!(pageAt100 > 0) || !(viewportWidth > 0)) return currentZoom;
  const fit = (viewportWidth - ROW_MARGIN_PX - PAGE_GAP_PX) / (2 * pageAt100);
  return Math.max(minZoom, Math.min(currentZoom, Math.floor(fit * 20) / 20));
}

/** The usable width a row of pages may take in the viewport. */
export function rowWidthFor(viewportWidth: number) {
  return Math.max(0, viewportWidth - ROW_MARGIN_PX);
}

/** The format id `insertDocumentFile` is asked to read a file as: Markdown or
 *  HTML by its name (their bytes cannot say), anything else detected from the
 *  bytes as Open does. The same table Open reads (`format_io.mjs`). */
export function insertFormatFor(name: string): string {
  return importFormatForName(name) ?? "";
}

/** The command ids `paletteRows` declares, in its order. A test reads the
 *  palette's own source for ids, and these rows are built here, so the list is
 *  exported for it (`keymap.test.mjs` binds Alt+X to one of them) and
 *  `editor_view_text.test.mjs` holds `paletteRows` to exactly these. */
export const VIEW_TEXT_COMMAND_IDS = Object.freeze([
  "view.darkDocument",
  "view.multiplePages",
  "file.printSelection",
  "tools.personalDictionary",
  "insert.symbolByCode",
  "insert.textFromFile",
]);

/** What the Personal dictionary dialog renders: its words (null until it first opens), its status line and its typed word. */
export const dictionarySlice = defineSlice("dictionary", () => ({
  words: null as readonly string[] | null,
  status: "",
  word: "",
}));

/** The handlers the dictionary dialog and the Insert-from-file input call, installed by `createViewTextExtras`. */
export const viewTextHooks = defineLocal("viewTextHooks", () => ({
  addWord: () => {},
  wordInput: (_value: string) => {},
  removeWord: (_word: string) => {},
  clearDictionary: () => {},
  closeDictionary: () => {},
  insertFileChosen: (_input: HTMLInputElement) => {},
}));

/** Installs this domain on the editor context `ed` (docs/177). */
export function createViewTextExtras(ed: EditorViewTextEd) {
  const scope = currentScope();
  const hooks = viewTextHooks(scope);
  let preference: ViewTextPreference = loadPrefObject(PREF_KEY, PREF_DEFAULTS);

  // ---- Dark document ---------------------------------------------------------
  // The page's raster inverted with its hue turned back, so black text on white
  // reads white on near-black and a red stays red. A paint-time filter only: the
  // file, the export and the print are untouched, which is the whole contract
  // ("a view setting that never changes the file"). Pictures are inverted with
  // the page — the raster does not separate them — which is the one place this
  // differs from Word's dark page; ONLYOFFICE's content theme has the same
  // limit for images.
  function applyDarkDocument() {
    ed.viewportEl?.classList.toggle("dark-document", preference.darkDocument);
  }

  function setDarkDocument(on: boolean) {
    preference = { ...preference, darkDocument: Boolean(on) };
    savePrefObject(PREF_KEY, preference);
    applyDarkDocument();
    ed.setStatus(t(on ? "darkDocument.on" : "darkDocument.off"));
  }

  // ---- Multiple pages --------------------------------------------------------
  let resizeTimer: ReturnType<typeof setTimeout> | 0 = 0;

  function viewportWidth() {
    return ed.viewportEl?.clientWidth ?? 0;
  }

  function applyPageGrid() {
    setPageGrid({ on: preference.multiplePages, availableWidth: rowWidthFor(viewportWidth()) });
  }

  function setMultiplePages(on: boolean) {
    preference = { ...preference, multiplePages: Boolean(on) };
    savePrefObject(PREF_KEY, preference);
    applyPageGrid();
    const widest = (ed.pages ?? []).reduce((most, page) => Math.max(most, page.wTwip ?? 0), 0);
    if (on && widest > 0) {
      const zoom = multiplePagesZoom({ viewportWidth: viewportWidth(), pageWidthTwip: widest, currentZoom: ed.zoomFactor });
      if (zoom !== ed.zoomFactor) {
        ed.setZoom(zoom, false);
        ed.setStatus(t("multiplePages.on"));
        return;
      }
    }
    void ed.renderAll?.();
    ed.setStatus(t(on ? "multiplePages.on" : "multiplePages.off"));
  }

  // The row width follows the window, as Word's and ONLYOFFICE's do: a wider
  // window holds more pages across.
  if (typeof ResizeObserver === "function" && ed.viewportEl) {
    let lastWidth = viewportWidth();
    new ResizeObserver(() => {
      if (!preference.multiplePages) return;
      const width = viewportWidth();
      if (width === lastWidth) return;
      lastWidth = width;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        applyPageGrid();
        void ed.renderAll?.();
      }, 150);
    }).observe(ed.viewportEl);
  }

  // ---- Print selection -------------------------------------------------------
  /** Prints only the selection: a throwaway copy of the document holding it
   *  (`selectionDocument`) through the same print path as File ▸ Print. */
  async function printSelection() {
    const selection = ed.selection;
    if (!ed.doc || !selection || !ed.hasRange()) {
      ed.setStatus(t("printSelection.needsRange"), "error");
      return;
    }
    let copy: WasmDocument | null = null;
    try {
      copy = ed.doc.selectionDocument(selection.anchor.node, selection.anchor.offset, selection.focus.node, selection.focus.offset);
    } catch (err) {
      ed.setStatus(editRefusalMessage(err, { routeRefusal: ed.SESSION?.sentenceFor }), "error");
      return;
    }
    try {
      await printDocument(copy, scope);
    } finally {
      copy.free();
    }
  }

  // ---- Personal dictionary ---------------------------------------------------
  const dictionaryModal = defineModal("dictionary", {
    initialFocus: () => elementOf(scope, "dictionaryWord"),
    fallbackFocus: () => ed.pagesEl,
  }, scope);
  hooks.closeDictionary = () => dictionaryModal.close("done");

  function renderDictionary() {
    const words = [...(ed.spellChecker?.personalWords() ?? [])].sort((a, b) => a.localeCompare(b));
    dictionarySlice.set(scope, { words });
  }

  /** Says what happened, and says it differently when storage refused: a word
   *  that only changed in memory is back after a reload (`docs/112` §4.1). */
  function sayDictionary(stored: boolean, done: string, word: string) {
    dictionarySlice.set(scope, { status: stored ? done : t("dictionaryDialog.notSaved", { word }) });
  }

  async function removeWord(word: string) {
    const stored = await ed.spellChecker!.removeFromDictionary(word);
    renderDictionary();
    sayDictionary(stored, t("dictionaryDialog.removed", { word }), word);
    elementOf(scope, "dictionaryWord")?.focus({ preventScroll: true });
  }
  hooks.removeWord = (word) => void removeWord(word);

  hooks.wordInput = (value) => dictionarySlice.set(scope, { word: value });

  hooks.addWord = async () => {
    const word = dictionarySlice.get(scope).word.trim();
    if (!word || /\s/.test(word)) {
      dictionarySlice.set(scope, { status: t("dictionaryDialog.oneWord") });
      return;
    }
    const stored = await ed.spellChecker!.addToDictionary(word);
    dictionarySlice.set(scope, { word: "" });
    renderDictionary();
    sayDictionary(stored, t("dictionaryDialog.added", { word }), word);
  };

  hooks.clearDictionary = async () => {
    const stored = await ed.spellChecker!.clearDictionary();
    renderDictionary();
    sayDictionary(stored, t("dictionaryDialog.cleared"), "");
    elementOf(scope, "dictionaryWord")?.focus({ preventScroll: true });
  };

  function openDictionary() {
    if (!ed.spellChecker) return;
    dictionarySlice.set(scope, { status: "" });
    renderDictionary();
    dictionaryModal.open();
  }

  // ---- Alt+X -----------------------------------------------------------------
  /** Word's Alt+X at the caret or over the selection (`unicode_toggle.mjs`). */
  async function toggleUnicode() {
    const selection = ed.selection;
    if (!ed.doc || !selection) return;
    const doc = ed.doc;
    const { anchor, focus } = selection;
    if (ed.hasRange()) {
      if (anchor.node !== focus.node) return;
      const selected = doc.copyText(anchor.node, anchor.offset, focus.node, focus.offset);
      const replacement = toggleSelection(selected);
      if (replacement === null) {
        ed.setStatus(t("unicodeToggle.nothing"));
        return;
      }
      await ed.runEdit(() => ed.doc!.replaceSelection(anchor.node, anchor.offset, focus.node, focus.offset, replacement));
      return;
    }
    const before = doc.copyText(anchor.node, 0, anchor.node, anchor.offset);
    const edit = toggleBeforeCaret(before);
    if (!edit) {
      ed.setStatus(t("unicodeToggle.nothing"));
      return;
    }
    const start = stringIndexToByteOffset(before, before.length - edit.remove);
    await ed.runEdit(() => ed.doc!.replaceSelection(anchor.node, start, anchor.node, anchor.offset, edit.insert));
  }

  // ---- Insert text from file -------------------------------------------------
  hooks.insertFileChosen = async (insertFileInput) => {
    const file = insertFileInput.files?.[0];
    insertFileInput.value = "";
    if (!file || !ed.doc || !ed.selection) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const caret = ed.selection.focus;
    let loss: string | null = null;
    const applied = await ed.runEdit(
      () => {
        const result = ed.doc!.insertDocumentFile(caret.node, caret.offset, bytes, insertFormatFor(file.name));
        loss = insertFileLossMessage(result.pasteLoss, file.name);
        return result;
      },
      { gate: true },
    );
    if (!applied) return;
    const said = loss as string | null;
    ed.setStatus(said ?? t("insertFile.done", { name: file.name }), said ? "error" : "");
  };

  function insertFromFile() {
    if (!ed.doc || !ed.selection) {
      ed.setStatus(t("paragraph.caretRequired"), "error");
      return;
    }
    if (ed.blockMutationInViewing()) return;
    elementOf<HTMLInputElement>(scope, "insertFromFileInput")?.click();
  }

  applyDarkDocument();
  applyPageGrid();

  /** The palette rows. Labels read as the switch's state, the shape
   *  `view.compactRibbon` and `tools.spellCheck` already use. */
  function paletteRows(): ViewTextPaletteRow[] {
    const caret = !!ed.doc && !!ed.selection;
    return [
      { id: "view.darkDocument", label: t(preference.darkDocument ? "darkDocument.commandOn" : "darkDocument.commandOff"), group: "View", kw: "dark document page night invert black background reading mode theme", noDoc: true, run: () => setDarkDocument(!preference.darkDocument) },
      { id: "view.multiplePages", label: t(preference.multiplePages ? "multiplePages.commandOn" : "multiplePages.commandOff"), group: "View", kw: "multiple pages side by side two pages spread zoom out across overview", enabled: !ed.reflowView?.isOn?.(), disabledReason: t("multiplePages.reflow"), run: () => setMultiplePages(!preference.multiplePages) },
      { id: "file.printSelection", label: t("printSelection.command"), group: "File", kw: "print selection selected text only part", enabled: ed.HOST_CAPS.has("print") && !!ed.doc && !!ed.hasRange(), disabledReason: ed.HOST_CAPS.has("print") ? t("printSelection.needsRange") : t("capability.notGranted"), run: () => void printSelection() },
      { id: "tools.personalDictionary", label: t("dictionaryDialog.command"), group: "Tools", kw: "personal custom dictionary words added remove delete clear spelling edit word list", noDoc: true, run: () => openDictionary() },
      { id: "insert.symbolByCode", label: t("unicodeToggle.command"), group: "Insert", kw: "unicode code point hex alt x character convert symbol", enabled: caret && ed.reviewMode !== "viewing", disabledReason: t("paragraph.caretRequired"), run: () => void toggleUnicode() },
      { id: "insert.textFromFile", label: t("insertFile.command"), group: "Insert", kw: "insert text from file document merge combine object docx odt markdown txt", enabled: caret && ed.reviewMode !== "viewing", disabledReason: t("paragraph.caretRequired"), run: () => insertFromFile() },
    ];
  }

  return {
    darkDocumentOn: () => preference.darkDocument,
    multiplePagesOn: () => preference.multiplePages,
    insertFromFile,
    openDictionary,
    paletteRows,
    printSelection,
    setDarkDocument,
    setMultiplePages,
    toggleUnicode,
  };
}
