// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Word count: the dialog, and the selection's count in the status bar (HF-051).
//
// THE SHAPE, FROM THE THREE REFERENCES.
//
//   * Word: Review ▸ Proofing ▸ Word Count, Ctrl+Shift+G (⌘⇧G on a Mac), and a
//     click on the status bar's word count, all open one dialog — Pages, Words,
//     Characters (no spaces), Characters (with spaces), Paragraphs, Lines. With
//     text selected the status bar reads "23 of 1,204 words" and the dialog
//     counts the selection.
//   * Google Docs: Tools ▸ Word count (Ctrl+Shift+C) — Pages, Words, Characters,
//     Characters excluding spaces, "x of y" for a selection.
//   * ONLYOFFICE: a "Word count" button in the status bar whose menu lists
//     Pages, Paragraphs, Words, Symbols and Spaces for the document
//     (`web-apps/apps/documenteditor/main/app/view/Statusbar.js:325-343`), and
//     the same block under File ▸ Document Info ▸ Statistics
//     (`view/FileMenuPanels.js:1464-1479`). Neither counts a selection.
//
// So: Word's dialog and Word's chord, reached from the Review band's Proofing
// group, the Review menu, the palette, the chord and the status bar itself, with
// a Selection column beside Document whenever there is one, and Word's "x of y
// words" in the status bar.
//
// WHERE WE DIFFER. Word's "Lines" row is not offered: a line count is a layout
// figure, and the engine counts text, not lines. Word's "Include textboxes,
// footnotes and endnotes" switch is not offered either, because the engine's
// count always includes them (and headers and footers): the dialog SAYS so in a
// sentence rather than offering a switch that could not change the number.
// Not the Ctrl+Shift+C of Google Docs: that chord is the format painter here, as
// it is in Word.
//
// COUNTING. The document figures are the engine's own (`documentStats`, O(1)
// while its ledger is current). The selection's are counted here from the text
// `copyText` returns, by the engine's rule — a word is a maximal run of
// non-whitespace, whitespace is Unicode `White_Space` (Rust's
// `char::is_whitespace`), and the paragraph separators `copyText` writes are not
// characters. A paragraph counts toward the selection when the selection holds
// at least one of its characters.
import { n, t } from "./i18n";
import { orderedSelectionEnds } from "./caret_navigation";
import { defineModal } from "./modal";
import type { ModalController } from "./modal";
import type { WasmDocument } from "../pkg/casual_doc_wasm";
import { currentScope, defineSlice, elementOf, type DocsScope } from "./scope";
import { bindCommand } from "./control_state";

export interface WordCountPoint {
  node: string;
  offset: number;
}

export interface WordCountSelection {
  anchor: WordCountPoint;
  focus: WordCountPoint;
}

export interface TextCounts {
  words: number;
  characters: number;
  charactersWithSpaces: number;
  paragraphs: number;
}

export interface DocumentCounts extends TextCounts {
  pages: number;
}

export interface WordCountFigures {
  document: DocumentCounts;
  selection: TextCounts | null;
}

export interface WordCountIo {
  getDoc(): WasmDocument | null;
  getSelection(): WordCountSelection | null;
  fallbackFocus(): HTMLElement | null;
  setStatus(text: string, kind?: string): void;
}

/** One row of the dialog's table as it shows it: the document's figure and the selection's, already in words. */
export interface WordCountRowText {
  document: string;
  selection: string;
}

/** What the Word count dialog and the status bar's words cell render. `rows` is null until the dialog first
 *  opens; `words` is null until a document's count is in, when the cell says "0 words". */
export const wordCountSlice = defineSlice("wordCount", () => ({
  hasSelection: false,
  rows: null as Readonly<Record<string, WordCountRowText>> | null,
  shown: false,
  title: null as string | null,
  words: null as string | null,
}));

/** The status bar's counts, from the footer's sweep: the words cell's text and the tooltip naming every count, or
 *  null with no document, which hides the cell. */
export function reflectDocumentCounts(counts: { words: string; title: string } | null, scope: DocsScope = currentScope()): void {
  if (!counts) {
    wordCountSlice.set(scope, { shown: false });
    return;
  }
  wordCountSlice.set(scope, { words: counts.words, title: counts.title, shown: true });
}

const WHITE_SPACE = /\p{White_Space}/u;

/**
 * Counts a selection's plain text the way the engine counts a paragraph.
 *
 * `text` is `copyText`'s output: paragraphs joined by `\n`. Complexity:
 * O(characters), one pass, no allocation per character.
 *
 * @param {string} text
 * @returns {{words: number, characters: number, charactersWithSpaces: number, paragraphs: number}}
 *   `characters` excludes whitespace, as the engine's field of that name does.
 */
export function countText(text: string | null | undefined): TextCounts {
  let words = 0;
  let characters = 0;
  let charactersWithSpaces = 0;
  let paragraphs = 0;
  let inWord = false;
  let paragraphHasText = false;
  for (const ch of String(text ?? "")) {
    if (ch === "\n") {
      if (paragraphHasText) paragraphs += 1;
      paragraphHasText = false;
      inWord = false;
      continue;
    }
    paragraphHasText = true;
    charactersWithSpaces += 1;
    if (WHITE_SPACE.test(ch)) {
      inWord = false;
      continue;
    }
    characters += 1;
    if (!inWord) words += 1;
    inWord = true;
  }
  if (paragraphHasText) paragraphs += 1;
  return { words, characters, charactersWithSpaces, paragraphs };
}

/** True when `selection` covers at least one position (not a bare caret). */
export function selectionIsRange(selection: Partial<WordCountSelection> | null | undefined): selection is WordCountSelection {
  if (!selection?.anchor || !selection?.focus) return false;
  return selection.anchor!.node !== selection.focus!.node || selection.anchor!.offset !== selection.focus!.offset;
}

/** The engine's document figures, read and freed. O(1) while its ledger is current. */
function documentFigures(doc: WasmDocument): DocumentCounts {
  const s = doc.documentStats();
  const out = {
    pages: s.pages,
    words: s.words,
    characters: s.characters,
    charactersWithSpaces: s.charactersWithSpaces,
    paragraphs: s.paragraphs,
  };
  s.free();
  return out;
}

/** The selection's figures, or null for a caret. O(selection). */
function selectionFigures(doc: WasmDocument, selection: WordCountSelection | null): TextCounts | null {
  if (!selectionIsRange(selection)) return null;
  const [start, end] = orderedSelectionEnds(selection, doc);
  return countText(doc.copyText(start.node, start.offset, end.node, end.offset));
}

/** The rows the dialog shows, in Word's order. `selection: false` marks a figure
 *  that has no meaning for a selection (a selection has no page count of its own). */
const ROWS: ReadonlyArray<{ readonly key: keyof DocumentCounts; readonly selection: boolean }> = Object.freeze([
  Object.freeze({ key: "pages", selection: false }),
  Object.freeze({ key: "words", selection: true }),
  Object.freeze({ key: "characters", selection: true }),
  Object.freeze({ key: "charactersWithSpaces", selection: true }),
  Object.freeze({ key: "paragraphs", selection: true }),
]);

/** How long the selection must sit still before the status bar recounts it. A
 *  drag-select moves the selection every frame, and the count is O(selection),
 *  so it is taken once the hand stops rather than per frame. */
const SETTLE_MS = 120;

/**
 * Wires the Word count dialog and the status bar's selection count.
 *
 * @param {object} io
 * @param {() => object|null} io.getDoc the live document, or null.
 * @param {() => object|null} io.getSelection the editor selection, or null.
 * @param {() => Element|null} io.fallbackFocus where focus goes when the opener is gone.
 * @param {(text: string, kind?: string) => void} io.setStatus
 * @returns {{open: () => void, reflect: () => void, figures: () => object|null}}
 */
export function createWordCount(io: WordCountIo) {
  const scope = currentScope();
  const modal: ModalController = defineModal("wordCount", {
    initialFocus: () => elementOf(scope, "wordCountDone"),
    fallbackFocus: io.fallbackFocus,
    defaultAction: () => modal.close("done"),
    // The chord that opened it closes it again, as Word's does.
    toggleChord: (e) => (e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.key.toLowerCase() === "g",
  }, scope);

  /** Both columns' figures, or null without a document. */
  function figures(): WordCountFigures | null {
    const doc = io.getDoc();
    if (!doc) return null;
    return { document: documentFigures(doc), selection: selectionFigures(doc, io.getSelection()) };
  }

  /** Fills the table. The Selection column is shown only when there is one, so a
   *  reader never sees a column of zeros that could be mistaken for a count. */
  function render(f: WordCountFigures) {
    const hasSelection = !!f.selection;
    const rows: Record<string, WordCountRowText> = {};
    for (const row of ROWS) {
      rows[row.key] = {
        document: n(f.document[row.key]),
        selection: hasSelection && row.selection ? n(f.selection![row.key as keyof TextCounts]) : "—",
      };
    }
    wordCountSlice.set(scope, { hasSelection, rows });
  }

  function open() {
    const f = figures();
    if (!f) {
      io.setStatus(t("command.needsDocument"), "error");
      return;
    }
    render(f);
    modal.open();
  }

  // ---- The status bar ------------------------------------------------------
  // Word's status bar reads "23 of 1,204 words" while text is selected. This
  // writes only the words cell, and only while there is a range or right after
  // one ends: a caret move with no range on either side costs one flag test,
  // which keeps the per-interaction path O(1) (`107` §4).
  let timer: ReturnType<typeof setTimeout> | 0 = 0;
  let showingSelection = false;

  function writeWordsCell() {
    timer = 0;
    const doc = io.getDoc();
    if (!doc) return;
    const selection = io.getSelection();
    const total = documentFigures(doc).words;
    if (selectionIsRange(selection)) {
      const selected = selectionFigures(doc, selection)!.words;
      wordCountSlice.set(scope, { words: t("status.wordsOfTotal", { count: total, selected: n(selected) }) });
      showingSelection = true;
    } else {
      wordCountSlice.set(scope, { words: t("status.words", { count: total }) });
      showingSelection = false;
    }
  }

  function reflect() {
    if (!selectionIsRange(io.getSelection()) && !showingSelection) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(writeWordsCell, SETTLE_MS);
  }

  bindCommand("tools.wordCount", () => open(), scope);

  return { open, reflect, figures };
}
