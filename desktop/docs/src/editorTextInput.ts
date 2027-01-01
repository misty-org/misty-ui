// SPDX-License-Identifier: Apache-2.0

import { activeLocale, t } from "./i18n";
import { createAutoCorrect } from "./autocorrect";
import { createAutoCorrectDialog } from "./autocorrectDialog";
import { createLanguageSelection } from "./languageSelection";
import { readPref, writePref } from "./prefs";
import { smartQuoteForTyped } from "./textRules";
import { orderedSelectionEnds } from "./caretNavigation";
import { exitEmptyListItem } from "./listEnter";
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { editorSignal } from "./domRoot";
import { type DocsScope } from "./scope";

type AutoCorrectDialogEd = Parameters<typeof createAutoCorrectDialog>[0];
type LanguageSelectionEd = Parameters<typeof createLanguageSelection>[0];
type ExitEmptyListItemEd = Parameters<typeof exitEmptyListItem>[0];

export interface EditorTextInputEd extends Omit<AutoCorrectDialogEd, "pagesEl">, Omit<LanguageSelectionEd, "pagesEl">, ExitEmptyListItemEd {
  pagesEl: HTMLElement | null;
  scope: DocsScope;
  doc: WasmDocument | null;
  selection: { anchor: { node: string; offset: number }; focus: { node: string; offset: number } } | null;
  composingText: boolean;
  pendingFormat: unknown;
  reviewMode: string;
  settings?: { spellLanguage?: string } | null;
  editorTextInputEl: HTMLTextAreaElement | null;
  spellChecker: { addToDictionary(word: string): Promise<boolean> };
  editorTextInputEvent(event: Event): boolean | null;
  pasteText(text: string, source: string): Promise<unknown>;
  insertLineBreakAtSelection(): Promise<unknown>;
  breakTypingSession(): void;
  showImePreedit(node: string, offset: number, text: string): void;
  updateImePreedit(text: string): void;
  hideImePreedit(): void;
  commitComposedText(text: string): Promise<unknown>;
  runEdit(thunk: () => EditResult, options?: { gate?: boolean; keepSelection?: boolean }): Promise<unknown>;
  setStatus(text: string, kind?: string): void;
  updateToolbar(): void;
}

export function createTextInput(ed: EditorTextInputEd) {
  const signal = editorSignal();
  document.addEventListener("beforeinput", async (e) => {
    if (!ed.editorTextInputEvent(e)) return;
    if (ed.composingText) return;
    const type = e.inputType;
    if (type === "insertText" || type === "insertFromPaste" || type === "insertReplacementText") {
      let data = e.data ?? "";
      if (!data) return;
      e.preventDefault();
      ed.pendingFormat = null;
      if (type === "insertText" && (data === '"' || data === "'") && ed.selection && ed.doc) {
        const [start] = orderedSelectionEnds(ed.selection, ed.doc);
        data = smartQuoteForTyped(data, {
          enabled: autoCorrect.enabled("smartQuotes"),
          offset: start.offset,
          readPrefix: () => ed.doc!.copyText(start.node, 0, start.node, start.offset),
        });
      }
      await ed.pasteText(data, "typing");
      if (type === "insertText") {
        const last = [...data].at(-1);
        if (last) await autoCorrect.afterTyped(last);
      }
      else if (type === "insertFromPaste") await autoCorrect.afterPaste(data);
      return;
    }
    if (type === "insertLineBreak" || type === "insertParagraph") {
      e.preventDefault();
      if (type === "insertParagraph" && ed.reviewMode !== "suggesting" && (await exitEmptyListItem(ed))) return;
      await (type === "insertLineBreak" ? ed.insertLineBreakAtSelection() : ed.pasteText("\n", "typing"));
    }
  }, { signal });

  if (ed.editorTextInputEl) {
    ed.editorTextInputEl.addEventListener("input", () => {
      if (ed.composingText) return;
      ed.editorTextInputEl!.value = "";
    });
  }

  document.addEventListener("compositionstart", (e) => {
    if (!ed.editorTextInputEvent(e)) return;
    ed.breakTypingSession();
    ed.composingText = true;
    ed.pendingFormat = null;
    if (ed.selection) ed.showImePreedit(ed.selection.focus.node, ed.selection.focus.offset, e.data || "");
  }, { signal });
  document.addEventListener("compositionupdate", (e) => {
    if (!ed.composingText) return;
    ed.updateImePreedit(e.data || "");
  }, { signal });
  document.addEventListener("compositionend", async (e) => {
    ed.hideImePreedit();
    if (!ed.editorTextInputEvent(e)) {
      ed.composingText = false;
      return;
    }
    e.preventDefault();
    ed.composingText = false;
    if (ed.editorTextInputEl) ed.editorTextInputEl.value = "";
    await ed.commitComposedText(e.data || "");
  }, { signal });

  const autoCorrect = createAutoCorrect({
    readPref,
    writePref: (key: string, value: string | null) => writePref(key, value ?? ""),
    t,
    getDoc: () => ed.doc,
    getSelection: () => ed.selection,
    editing: () => ed.reviewMode === "editing",
    runEdit: (thunk: () => EditResult, options?: object) => ed.runEdit(thunk, options as { gate?: boolean; keepSelection?: boolean }),
    setStatus: (text: string) => ed.setStatus(text),
    reflect: () => ed.updateToolbar(),
    defaultLanguage: () => ed.settings?.spellLanguage || "en-US",
    toggles: Object.fromEntries(
      ["smartQuotes", "lists", "autocorrect", "capitalise", "capitaliseCells", "dashes", "hyperlinks"].map((key) => [
        key,
        [] as HTMLInputElement[],
      ]),
    ),
  });
  const autoCorrectDialog = createAutoCorrectDialog(ed, autoCorrect, { locale: activeLocale });
  const languageSelection = createLanguageSelection(ed, { locale: activeLocale });

  async function addWordToDictionary(word: string) {
    const stored = await ed.spellChecker.addToDictionary(word);
    ed.setStatus(
      stored
        ? `Added “${word}” to your dictionary`
        : `“${word}” is accepted for this session — your dictionary could not be saved`,
      stored ? "" : "error",
    );
  }

  return { addWordToDictionary, autoCorrect, autoCorrectDialog, languageSelection };
}
