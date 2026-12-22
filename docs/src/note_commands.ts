// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Footnotes and endnotes: the options dialog, Next / Previous note, and Convert
// (`docs/153` `page.note.settings`, `page.note.goto`, `page.note.convert`;
// `docs/109` RM-24). The engine half is `misty-docs-wasm` `notes_settings.rs`.
//
// ---- THE SHAPE, FROM THE REFERENCES ------------------------------------------
//
//   * Word 365: References ▸ Footnotes holds Insert Footnote, Insert Endnote and
//     a Next Footnote split button (Next/Previous Footnote, Next/Previous
//     Endnote); the group's launcher opens the Footnote and Endnote dialog —
//     Location (footnotes: Bottom of page / Below text; endnotes: End of section
//     / End of document), Number format, Start at, Numbering (Continuous /
//     Restart each section / Restart each page), Apply changes to (This section /
//     Whole document) — whose Convert… button offers Convert all footnotes to
//     endnotes, Convert all endnotes to footnotes, and Swap.
//   * ONLYOFFICE: the References tab's Footnote dropdown carries the same set —
//     `DE.Views.Links` `textGotoFootnote` (with previous/next arrows),
//     `mniNoteSettings` and `mniConvertNote` with the same three conversions.
//
// So: ONE dropdown on the References band's Notes group holding the four
// navigation rows, Note settings… and Convert notes… — ONLYOFFICE's grouping,
// which costs the band one button rather than Word's two. The same six rows
// are References-menu rows and palette rows, declared once in
// `NOTE_COMMANDS` and handed to the References surface table, so the three
// faces cannot disagree about what is available or why not.
//
// Everything that changes the document goes through `runEdit` with the gate, as
// one undoable step; navigation changes nothing and needs no grant.
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { t } from "./i18n";
import { definePopover } from "./popover_manager";
import { defineModal } from "./modal";
import { currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

export type NoteKind = "footnote" | "endnote";

export interface NoteCommandRow {
  readonly command: string;
  readonly labelKey: string;
  readonly kind?: NoteKind;
  readonly forward?: boolean;
  readonly kw: string;
}

export interface NoteCaret {
  node: string;
  offset: number;
}

export interface NoteCommands {
  run(command: string): void;
  openSettings(): void;
  openConvert(): void;
}

export interface NoteSurfaceEd {
  readonly scope: DocsScope;
  readonly noteCommands: NoteCommands;
}

export interface NoteCommandsEd {
  readonly doc: WasmDocument | null;
  readonly selection: { anchor: NoteCaret; focus: NoteCaret } | null | undefined;
  readonly pagesEl: HTMLElement;
  setStatus(text: string): void;
  navigateToAnchor(node: string, offset: number): void;
  runEdit(edit: () => EditResult, options: { gate: boolean }): Promise<unknown>;
  hasRange(): boolean | null;
}

export interface NoteChoice {
  position: string | undefined;
  numberFormat: unknown;
  start: number | string;
  restart: string;
}

interface NoteSettingsReading {
  position: string;
  numberFormat: unknown;
  start: number;
  restart: string;
}

/** What the Footnotes and endnotes dialog shows: each select's value, the Start at field's text, and whether the
 *  "As in the document" format row is hidden. */
export const noteSettingsSlice = defineSlice("noteSettings", () => ({
  kind: "footnote" as NoteKind,
  position: "pageBottom",
  format: "decimal",
  keepHidden: true,
  start: "1",
  restart: "continuous",
  scope: "section",
}));

/** What the Convert notes dialog shows: the picked conversion and the selection-only box. */
export const convertNotesSlice = defineSlice("convertNotes", () => ({
  conversion: "footnotesToEndnotes",
  selectionOnly: false,
  selectionDisabled: false,
  selectionTitle: null as string | null,
}));

/** The handlers the menu and the two dialogs run, installed by `createNoteCommands`. */
export const noteHandlers = defineLocal("noteCommands", () => ({
  run: (_command: string) => {},
  changeKind: (_kind: NoteKind) => {},
  applySettings: () => {},
  openConvertFromSettings: () => {},
  applyConvert: () => {},
}));

/** The number formats the dialog offers a row for, in its order. */
export const NOTE_FORMATS: readonly string[] = Object.freeze(["decimal", "lowerLetter", "upperLetter", "lowerRoman", "upperRoman"]);

/** The six commands. `kind`/`forward` for the four navigation rows. */
export const NOTE_COMMANDS: readonly NoteCommandRow[] = Object.freeze([
  Object.freeze({ command: "reference.nextFootnote", labelKey: "notes.nextFootnote", kind: "footnote", forward: true, kw: "next footnote go to note navigate" }),
  Object.freeze({ command: "reference.previousFootnote", labelKey: "notes.previousFootnote", kind: "footnote", forward: false, kw: "previous footnote go to note navigate back" }),
  Object.freeze({ command: "reference.nextEndnote", labelKey: "notes.nextEndnote", kind: "endnote", forward: true, kw: "next endnote go to note navigate" }),
  Object.freeze({ command: "reference.previousEndnote", labelKey: "notes.previousEndnote", kind: "endnote", forward: false, kw: "previous endnote go to note navigate back" }),
  Object.freeze({ command: "reference.noteSettings", labelKey: "notes.settingsCommand", kw: "footnote endnote settings options number format start at restart location numbering" }),
  Object.freeze({ command: "reference.convertNotes", labelKey: "notes.convertCommand", kw: "convert footnotes endnotes swap change note kind" }),
]);

/** The note positions each kind can take (`ST_FtnPos` / `ST_EdnPos`), in Word's order. */
export const NOTE_POSITIONS: Readonly<Record<NoteKind, readonly string[]>> = Object.freeze({
  footnote: Object.freeze(["pageBottom", "beneathText"]),
  endnote: Object.freeze(["sectionEnd", "documentEnd"]),
});

/** The restart choices each kind offers. Word does not offer "each page" for endnotes. */
export const NOTE_RESTARTS: Readonly<Record<NoteKind, readonly string[]>> = Object.freeze({
  footnote: Object.freeze(["continuous", "eachSection", "eachPage"]),
  endnote: Object.freeze(["continuous", "eachSection"]),
});

/**
 * The dialog's choice as the engine's `NoteProperties` JSON. Pure, so the shape
 * the engine is handed is checked in node. A number format the dialog does not
 * offer (an imported `chicago`, say) is carried through as the value it read.
 *
 * @param {{position: string, numberFormat: unknown, start: number|string, restart: string}} choice
 */
export function notePropertiesJson(choice: NoteChoice): string {
  const start = Math.trunc(Number(choice.start));
  return JSON.stringify({
    position: choice.position,
    numberFormat: choice.numberFormat,
    numberStart: Number.isFinite(start) ? Math.min(Math.max(start, 0), 32767) : 1,
    numberRestart: choice.restart,
  });
}

/**
 * The References-surface rows for the six commands. `label` is a getter, read
 * when a surface is built rather than at import, so it is localised.
 *
 * @param {object} ed the editor context; `ed.noteCommands` is read lazily.
 */
export function noteSurfaceRows(ed: NoteSurfaceEd) {
  return NOTE_COMMANDS.map((row) => ({
    command: row.command,
    get label() {
      return t(row.labelKey);
    },
    kw: row.kw,
    buttons: () => [elementOf(ed.scope, "popover:refNotes:button")].filter(Boolean) as HTMLElement[],
    requires: "caret",
    // The button opens the popover, which `registerPopover` owns.
    ownsClick: true,
    run: () => ed.noteCommands.run(row.command),
  }));
}

/** Installs the menu and the two dialogs on the editor context `ed`. */
export function createNoteCommands(ed: NoteCommandsEd): NoteCommands {
  const scope = currentScope();

  /** Next or previous note of `kind` from the caret; says so at either end. */
  function go(kind: NoteKind, forward: boolean | undefined) {
    const caret = ed.selection?.focus;
    if (!ed.doc || !caret) return;
    let hit: NoteCaret | null = null;
    try {
      hit = JSON.parse(ed.doc.adjacentNote(kind, caret.node, caret.offset, forward as boolean)) as NoteCaret | null;
    } catch {
      hit = null;
    }
    if (!hit) {
      ed.setStatus(kind === "footnote" ? t("notes.noMoreFootnotes") : t("notes.noMoreEndnotes"));
      return;
    }
    ed.navigateToAnchor(hit.node, hit.offset);
  }

  // ---- Note settings ---------------------------------------------------------
  /** The number format the dialog opened on, for a format it has no row for. */
  let openedFormat: unknown = "decimal";
  const settingsModal = defineModal("noteSettings", {
    initialFocus: () => elementOf(scope, "noteSettingsKind"),
    fallbackFocus: () => ed.pagesEl,
    defaultAction: () => void applySettings(),
  }, scope);

  /** Loads what the caret's section resolves to for `kind`. */
  function loadSettings(kind: NoteKind) {
    const caret = ed.selection?.focus;
    let current: NoteSettingsReading | null = null;
    try {
      current = JSON.parse(ed.doc!.noteSettings(kind, caret?.node ?? "")) as NoteSettingsReading | null;
    } catch {
      current = null;
    }
    noteSettingsSlice.set(scope, { kind });
    if (!current) return;
    const format = current.numberFormat;
    openedFormat = format;
    const known = typeof format === "string" && (NOTE_FORMATS.includes(format) || format === "keep");
    noteSettingsSlice.set(scope, {
      position: current.position,
      keepHidden: known,
      format: typeof format === "string" && known ? format : "keep",
      start: String(current.start),
      restart: NOTE_RESTARTS[kind].includes(current.restart) ? current.restart : "continuous",
    });
  }

  function openSettings() {
    if (!ed.doc) return;
    loadSettings(noteSettingsSlice.get(scope).kind);
    noteSettingsSlice.set(scope, { scope: "section" });
    settingsModal.open();
  }

  async function applySettings() {
    if (!ed.doc) return;
    const state = noteSettingsSlice.get(scope);
    const kind: NoteKind = state.kind === "endnote" ? "endnote" : "footnote";
    const caret = ed.selection?.focus;
    const json = notePropertiesJson({
      position: state.position,
      numberFormat: state.format === "keep" ? openedFormat : state.format,
      start: state.start,
      restart: state.restart,
    });
    const applyTo = state.scope === "document" ? "document" : "section";
    const applied = await ed.runEdit(() => ed.doc!.setNoteSettings(kind, caret?.node ?? "", applyTo, json), { gate: true });
    if (!applied) return;
    settingsModal.close();
    ed.setStatus(kind === "footnote" ? t("notes.footnoteSettingsApplied") : t("notes.endnoteSettingsApplied"));
  }

  // ---- Convert notes -----------------------------------------------------------
  const convertModal = defineModal("convertNotes", {
    initialFocus: () => elementOf(scope, `convertNotes:${convertNotesSlice.get(scope).conversion}`),
    fallbackFocus: () => ed.pagesEl,
    defaultAction: () => void applyConvert(),
  }, scope);

  function openConvert() {
    if (!ed.doc) return;
    // A selection narrows the conversion; without one there is nothing to narrow to,
    // so the box is off and disabled WITH the reason rather than greyed in silence.
    const range = ed.hasRange();
    convertNotesSlice.set(scope, {
      selectionOnly: false,
      selectionDisabled: !range,
      selectionTitle: range ? "" : t("notes.convertNeedsSelection"),
    });
    convertModal.open();
  }

  async function applyConvert() {
    if (!ed.doc) return;
    const state = convertNotesSlice.get(scope);
    const conversion = state.conversion;
    const narrow = state.selectionOnly && ed.hasRange();
    const { anchor, focus }: { anchor?: NoteCaret; focus?: NoteCaret } = ed.selection ?? {};
    const applied = await ed.runEdit(
      () =>
        narrow
          ? ed.doc!.convertNotes(conversion, anchor!.node, anchor!.offset, focus!.node, focus!.offset)
          : ed.doc!.convertNotes(conversion, null, 0, null, 0),
      { gate: true },
    );
    if (!applied) return;
    convertModal.close();
    ed.setStatus(t("notes.converted"));
  }

  // ---- The menu ------------------------------------------------------------------
  const popover = definePopover("refNotes", () => {}, {}, scope);

  /** Runs one of the six by id — the menu rows, the References menu and the palette. */
  function run(command: string) {
    const row = NOTE_COMMANDS.find((candidate) => candidate.command === command);
    if (!row) return;
    if (row.kind) go(row.kind, row.forward);
    else if (command === "reference.noteSettings") openSettings();
    else if (command === "reference.convertNotes") openConvert();
  }

  Object.assign(noteHandlers(scope), {
    run: (command: string) => {
      popover.close();
      run(command);
    },
    changeKind: (kind: NoteKind) => loadSettings(kind),
    applySettings: () => void applySettings(),
    // Word's Convert… button inside the dialog: the same Convert dialog the menu opens.
    openConvertFromSettings: () => {
      settingsModal.close();
      openConvert();
    },
    applyConvert: () => void applyConvert(),
  });

  return { run, openSettings, openConvert };
}
