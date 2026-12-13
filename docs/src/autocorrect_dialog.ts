// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The AutoCorrect options dialog: every AutoCorrect switch in one place, the
// per-language replace table and the first-letter exceptions (`docs/153`
// `review.autocorrect-options`, `text.autocorrect-replace`,
// `review.autocorrect-replace-as-you-type`, `text.autocapitalise`; `docs/109`
// RM-19).
//
// THE SHAPE, FROM THE REFERENCES. Word's AutoCorrect dialog has a "Replace
// text as you type" switch over a Replace/With pair and the table below it,
// with Add (Replace, when the entry exists) and Delete; its first-letter
// exceptions are a second list behind an Exceptions button; the
// "AutoFormat As You Type" switches are a second tab. ONLYOFFICE's dialog
// (`web-apps/apps/common/main/lib/view/AutoCorrectDialog.js`) has the same
// lists, adds Reset to default (`:192-195`) and keys the exceptions by a
// language picker (`:344-383`).
//
// So one dialog, three groups: the as-you-type switches, the replace table, and
// the exceptions, both lists under ONE language picker, because both are
// properties of the language being typed. Changes apply at once and are
// remembered, as ONLYOFFICE's do; there is nothing to confirm, so the dialog has
// Close and not OK/Cancel.
//
// Keyboard and screen reader: the lists are native `<select size>` list boxes
// (arrow keys, type-ahead, announced as "list box, n items"), every control has
// a visible label, and every change is said in the dialog's live note.
import type { WasmDocument } from "../pkg/casual_doc_wasm";
import { t } from "./i18n";
import { defineModal } from "./modal";
import { currentScope, defineLocal, defineSlice, elementOf } from "./scope";
import { bindCommand } from "./control_state";
import { languageKey } from "./autocorrect_table";
import { languageName } from "./proof_languages";
import { selectionLanguage } from "./language_selection";
import type { LanguageSelectionRange } from "./language_selection";
import type { AutoCorrect } from "./autocorrect";

export interface AutoCorrectDialogEditor {
  doc?: WasmDocument | null;
  selection?: LanguageSelectionRange | null;
  settings?: { spellLanguage?: string | null } | null;
  pagesEl?: HTMLElement | null;
}

export interface AutoCorrectDialogOptions {
  locale?: () => string;
}

export interface AutoCorrectDialog {
  open(): void;
}

/** One option of a list box: its value and the words it shows. */
export interface AutoCorrectOption {
  value: string;
  label: string;
}

/** What the AutoCorrect dialog renders: the language picker, the two fields and the two lists with their picks,
 *  whether the typed entry exists (Add or Replace), whether Reset applies, and the live note. */
export const autoCorrectSlice = defineSlice("autoCorrectDialog", () => ({
  languages: [] as readonly AutoCorrectOption[],
  language: "",
  from: "",
  to: "",
  entries: [] as readonly AutoCorrectOption[],
  entry: "",
  exceptionInput: "",
  exceptions: [] as readonly string[],
  exception: "",
  exists: false,
  resetDisabled: true,
  note: "",
}));

/** The dialog's own handlers, for its component. */
export const autoCorrectActions = defineLocal("autoCorrectDialog", () => ({
  done: () => {},
  language: (_key: string) => {},
  from: (_value: string) => {},
  to: (_value: string) => {},
  exceptionInput: (_value: string) => {},
  pickEntry: (_value: string) => {},
  pickException: (_value: string) => {},
  add: () => {},
  remove: () => {},
  addException: () => {},
  removeException: () => {},
  reset: () => {},
}));

/**
 * @param {object} ed the editor context (docs/177): `doc`, `selection`,
 *   `settings`, `pagesEl`.
 * @param {ReturnType<import("./autocorrect").createAutoCorrect>} autoCorrect
 * @param {{locale?: () => string}} [options]
 */
export function createAutoCorrectDialog(
  ed: AutoCorrectDialogEditor,
  autoCorrect: Pick<AutoCorrect, "tables">,
  { locale = () => "en" }: AutoCorrectDialogOptions = {},
): AutoCorrectDialog {
  const scope = currentScope();
  const state = () => autoCorrectSlice.get(scope);
  const set = (patch: Partial<ReturnType<typeof state>>) => autoCorrectSlice.set(scope, patch);
  const modal = defineModal("autoCorrect", {
    initialFocus: () => elementOf(scope, "autocorrectSwitch:smartQuotes"),
    fallbackFocus: () => ed.pagesEl,
  }, scope);
  const { tables } = autoCorrect;
  const say = (text: string) => {
    set({ note: text });
  };
  const current = () => state().language || "en";
  const nameOf = (key: string) => languageName(key, locale());

  function renderLanguages(selected: string) {
    const keys = [...new Set([...tables.languages(), selected])];
    const named = keys.map((key) => ({ key, name: nameOf(key) })).sort((a, b) => a.name.localeCompare(b.name, locale()));
    set({ languages: named.map(({ key, name }) => ({ value: key, label: name })), language: selected });
  }

  function renderLists() {
    const key = current();
    const keep = state().entry;
    const entries = [...tables.replacements(key)].sort(([a], [b]) => a.localeCompare(b)).map(([source, target]) => ({
      value: source,
      label: t("autocorrect.entry", { from: source, to: target }),
    }));
    set({
      entries,
      entry: keep && entries.some((option) => option.value === keep) ? keep : "",
      exceptions: [...tables.exceptions(key)].sort(),
      exception: "",
      resetDisabled: !tables.customised(key),
    });
    reflectAddLabel();
  }

  /** "Add" for a new entry, "Replace" for one that exists, as Word's button reads. */
  function reflectAddLabel() {
    set({ exists: tables.replacements(current()).has(state().from) });
  }

  function open() {
    // The language picker starts on the language being typed at the caret, so
    // the list a reader sees is the list in force where they are writing.
    const at = ed.doc && ed.selection ? selectionLanguage(ed.doc, ed.selection).tag : "";
    const key = languageKey(at || ed.settings?.spellLanguage || "en");
    renderLanguages(key);
    set({ from: "", to: "", exceptionInput: "" });
    say("");
    renderLists();
    modal.open();
  }

  function addEntry() {
    const source = state().from;
    const target = state().to;
    if (!tables.setReplacement(current(), source, target)) {
      say(t("autocorrect.entryRefused"));
      return;
    }
    renderLists();
    if (state().entries.some((option) => option.value === source)) set({ entry: source });
    say(t("autocorrect.entryAdded", { from: source, to: target }));
    reflectAddLabel();
  }

  function addException() {
    const word = state().exceptionInput;
    if (!tables.addException(current(), word)) {
      say(t("autocorrect.entryRefused"));
      return;
    }
    renderLists();
    say(t("autocorrect.exceptionAdded", { word: word.trim().toLowerCase() }));
  }

  Object.assign(autoCorrectActions(scope), {
    done: () => modal.close("done"),
    language: (key: string) => {
      set({ language: key });
      renderLists();
      say(t("autocorrect.languageShown", { language: nameOf(current()) }));
    },
    from: (value: string) => {
      set({ from: value });
      reflectAddLabel();
    },
    to: (value: string) => set({ to: value }),
    exceptionInput: (value: string) => set({ exceptionInput: value }),
    pickEntry: (value: string) => {
      const target = tables.replacements(current()).get(value);
      set(target !== undefined ? { entry: value, from: value, to: target } : { entry: value, from: value });
      reflectAddLabel();
    },
    pickException: (value: string) => set({ exception: value, exceptionInput: value }),
    add: addEntry,
    remove: () => {
      const source = state().entry;
      if (!source) return;
      tables.deleteReplacement(current(), source);
      renderLists();
      say(t("autocorrect.entryDeleted", { from: source }));
    },
    addException,
    removeException: () => {
      const word = state().exception;
      if (!word) return;
      tables.deleteException(current(), word);
      renderLists();
      say(t("autocorrect.exceptionDeleted", { word }));
    },
    reset: () => {
      tables.reset(current());
      renderLists();
      say(t("autocorrect.listsReset", { language: nameOf(current()) }));
    },
  });
  // Settings ▸ AutoCorrect opens this too: the dialog stacks over Settings.
  bindCommand("tools.autoCorrectOptions", () => open(), scope);

  return { open };
}
