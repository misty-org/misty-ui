// SPDX-License-Identifier: Apache-2.0

import { n, t } from "./i18n";
import { orderedSelectionEnds } from "./caretNavigation";
import { defineModal } from "./modal";
import type { ModalController } from "./modal";
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { currentScope, defineSlice, type DocsScope } from "./scope";
import { bindCommand } from "./controlState";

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

export interface WordCountRowText {
  document: string;
  selection: string;
}

export const wordCountSlice = defineSlice("wordCount", () => ({
  hasSelection: false,
  rows: null as Readonly<Record<string, WordCountRowText>> | null,
  shown: false,
  title: null as string | null,
  words: null as string | null,
}));

export function reflectDocumentCounts(counts: { words: string; title: string } | null, scope: DocsScope = currentScope()): void {
  if (!counts) {
    wordCountSlice.set(scope, { shown: false });
    return;
  }
  wordCountSlice.set(scope, { words: counts.words, title: counts.title, shown: true });
}

const WHITE_SPACE = /\p{White_Space}/u;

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

export function selectionIsRange(selection: Partial<WordCountSelection> | null | undefined): selection is WordCountSelection {
  if (!selection?.anchor || !selection?.focus) return false;
  return selection.anchor!.node !== selection.focus!.node || selection.anchor!.offset !== selection.focus!.offset;
}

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

function selectionFigures(doc: WasmDocument, selection: WordCountSelection | null): TextCounts | null {
  if (!selectionIsRange(selection)) return null;
  const [start, end] = orderedSelectionEnds(selection, doc);
  return countText(doc.copyText(start.node, start.offset, end.node, end.offset));
}

const ROWS: ReadonlyArray<{ readonly key: keyof DocumentCounts; readonly selection: boolean }> = Object.freeze([
  Object.freeze({ key: "pages", selection: false }),
  Object.freeze({ key: "words", selection: true }),
  Object.freeze({ key: "characters", selection: true }),
  Object.freeze({ key: "charactersWithSpaces", selection: true }),
  Object.freeze({ key: "paragraphs", selection: true }),
]);

const SETTLE_MS = 120;

export function createWordCount(io: WordCountIo) {
  const scope = currentScope();
  const modal: ModalController = defineModal("wordCount", {
    fallbackFocus: io.fallbackFocus,
  });

  function figures(): WordCountFigures | null {
    const doc = io.getDoc();
    if (!doc) return null;
    return { document: documentFigures(doc), selection: selectionFigures(doc, io.getSelection()) };
  }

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
