// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// References ▸ Table of contents: generating one, and updating one.
//
// Both controls shipped DISABLED with a reason for as long as there was no
// engine operation behind them — the rule this repository keeps
// (`docs/63`: never a control that silently does nothing). The operations exist
// now (`insertTableOfContents`, `updateTableOfContents`), so the reasons come
// off and this module is what the buttons run.
//
// ## The competitive standard, and which one this follows
//
// * **Word** — References ▸ Table of Contents inserts one, and **Update Table**
//   opens a two-radio dialog: *Update page numbers only* / *Update entire
//   table*. The insert side offers **Show levels**, 1..9, defaulting to 3.
// * **ONLYOFFICE** — the same split, as two rows of one dropdown rather than a
//   modal, and the same 1..9 level choice in its settings dialog.
// * **Google Docs** — inserts with no options at all and updates with a refresh
//   button on the table itself; no level choice anywhere.
//
// **Followed: Word.** The two products that offer a level choice agree on the
// range and the default, and the update split is the first thing a user reaches
// for after editing a document — which is exactly why "update" cannot be one
// button that guesses. Word's radio pair is kept as a radio pair, and each mode
// ALSO gets its own command so the choice is reachable without the modal.
//
// ## Which table of contents is being updated
//
// `updateTableOfContents("")` means "the document's only contents field", and
// the engine refuses rather than guessing when there are none or several. So the
// empty id covers the ordinary document, and only a document with more than one
// pays for `fieldRangeSpans()` — which is **O(document)** and documented as not
// a keystroke accessor. It is called here on the update gesture itself, never
// from enablement: the ribbon's enablement reads `fieldRangeEntries()`, which is
// O(field ranges) and walks nothing, cached the way the stale-caption count is.
//
// ## Settings, removal, Add text and the table of figures (`docs/153` RM-25)
//
// The insert dialog is the settings dialog both rivals ship — page numbers,
// right alignment, the tab leader, links, outline levels or chosen styles, and a
// format gallery — and in its figures mode, Word's Insert Table of Figures. The
// engine stores every choice where Word does (the instruction's switches and the
// entries' tab stop), so an update keeps them and the dialog re-opens on them.
// Remove takes the field and its entries as one undo step. Add text lists a
// paragraph at a level WITHOUT restyling it, which is Word's outline-level
// behaviour and deliberately not ONLYOFFICE's (theirs applies `Heading n`,
// `sdkjs/word/api.js:12183-12187`; the engine's doc comment says why).
//
// The style-based path in `toc_navigation.mjs` stays exactly as it is and stays
// necessary: a hand-built table of contents has no field at all, so nothing here
// reports it, and following one of its entries is not a field question.
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { t } from "./i18n";
import { defineModal } from "./modal";
import { currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";
// The popover registry, imported rather than injected, as `break_commands.mjs`
// does: one ESM instance, so Add text's menu gets the shared dismissal,
// Escape, `aria-expanded` and focus-return handling.
import { closePopover, definePopover, onButton, openPopover, popoverIsOpen } from "./popover_manager";

/** One row of the Table of contents dialog's style list: a paragraph style and the level box beside it. */
export interface TocStyleRow {
  name: string;
  level: string;
}

/** What the Table of contents dialog (`ui/TocDialog.tsx`) shows: its mode and every field's value. */
export const tocDialogSlice = defineSlice("tocDialog", () => ({
  mode: "contents" as "contents" | "figures",
  pageNumbers: true,
  rightAlign: true,
  leader: "dot",
  hyperlinks: false,
  source: "outline" as "outline" | "styles",
  levels: String(DEFAULT_TOC_LEVELS),
  styles: [] as readonly TocStyleRow[],
  format: "current",
  captions: [] as readonly string[],
  caption: "",
  includeLabel: true,
}));

/** The Update table of contents dialog's choice (`ui/TocUpdateDialog.tsx`), and Add text's checked level
 *  (`ui/RefAddTextMenu.tsx`). */
export const tocUpdateSlice = defineSlice("tocUpdate", () => ({
  mode: "pageNumbers",
  addTextCurrent: null as number | null,
}));

/** The dialogs' and the Add text menu's handlers, for their components. */
export const tocHooks = defineLocal("tocCommands", () => ({
  insertSubmit: null as (() => void) | null,
  insertClose: null as (() => void) | null,
  updateSubmit: null as (() => void) | null,
  updateClose: null as (() => void) | null,
  addText: null as ((level: number) => void) | null,
}));

export interface TocForm {
  mode: "contents" | "figures";
  pageNumbers: boolean;
  rightAlign: boolean;
  leader: string | undefined;
  hyperlinks: boolean;
  source: "outline" | "styles";
  levels: number;
  styles: Array<[string, string]> | null | undefined;
  format: string | undefined;
  caption: string | undefined;
  includeLabel: boolean;
}

export interface TocSettings {
  pageNumbers: boolean;
  rightAlign: boolean;
  leader: string;
  hyperlinks: boolean;
  caption?: string;
  includeLabel?: boolean;
  format?: string;
  styles?: Array<[string, number]>;
  levels?: number;
}

export interface TocSurfaceRow {
  command: string;
  readonly label: string;
  kw: string;
  buttons: () => Array<HTMLElement | null>;
  requires: string;
  ownsClick?: boolean;
  run: () => void;
}

export interface TocFieldSpan {
  id: string;
  instruction: string;
  nodes: string[];
}

export type TocDocument = Pick<
  WasmDocument,
  | "fieldRangeSpans"
  | "tableOfContentsSettings"
  | "insertTableOfContentsWith"
  | "removeTableOfContents"
  | "updateTableOfContents"
  | "addParagraphsToContents"
  | "contentsLevelAt"
> &
  Partial<Pick<WasmDocument, "fieldRangeEntries" | "listStyles" | "captionLabels">>;

export interface TocPosition {
  node: string;
  offset: number;
}

export interface TocModal {
  open(): void;
  close(): void;
}

export interface TocModalOptions {
  initialFocus: () => HTMLElement | null;
  fallbackFocus: TocCommandsIo["fallbackFocus"];
}

export interface TocCommandsIo {
  getDoc(): TocDocument | null;
  caretNode(): string | null;
  selection?(): { anchor: TocPosition; focus: TocPosition } | null;
  applyEdit(fn: () => EditResult): Promise<boolean>;
  mutationBlocked(): boolean;
  status(text: string, kind?: string): void;
  registerModal(dialog: HTMLElement, options: TocModalOptions): TocModal;
  fallbackFocus?: () => HTMLElement | null | undefined;
  changed?(): void;
}

/** Word's default for "Show levels", and the engine's own default for `0`. */
export const DEFAULT_TOC_LEVELS = 3;

/** The deepest heading level a table of contents can list (`w:outlineLvl` is
 *  0..8, so nine levels). */
export const MAX_TOC_LEVELS = 9;

/** The two update modes the facade takes, in the order Word's dialog lists them. */
export const UPDATE_MODES = Object.freeze(["pageNumbers", "entire"]);

/** The tab leaders the settings dialog offers — ONLYOFFICE's four
 *  (`TableOfContentsSettings.js:197-216`: none, dots, dashes, underline) — as
 *  the engine's `TocSettings.leader` tokens. */
export const TOC_LEADERS = Object.freeze(["none", "dot", "hyphen", "underscore"]);

/** The format gallery, in ONLYOFFICE's order (`TableOfContentsSettings.js:936-943`):
 *  `current` keeps the document's own `TOC n` styles; the rest rewrite them. */
export const TOC_FORMATS = Object.freeze(["current", "simple", "standard", "modern", "classic", "online"]);

/** Add text's rows: "Do not show" (`-1`), then levels 1..9. */
export const ADD_TEXT_LEVELS = Object.freeze([-1, 1, 2, 3, 4, 5, 6, 7, 8, 9]);

/** The command id of one Add text row: `reference.addText.none` or
 *  `reference.addText.<level>`. O(1). */
export function addTextCommand(level: number): string {
  return `reference.addText.${level < 0 ? "none" : level}`;
}

/** The menu label of one Add text row, from the catalogue. O(1). */
export function addTextLabel(level: number): string {
  return level < 0 ? t("toc.addText.none") : t("toc.addText.level", { level });
}

/**
 * The engine's `insertTableOfContentsWith` settings for what the dialog's
 * controls say, or `null` when building from styles and no style was given a
 * level (an empty list is a table with nothing to list, which the dialog
 * refuses before the engine has to).
 *
 * Pure, so `toc_commands.test.mjs` can hold every branch without a browser.
 * O(styles listed).
 *
 * @param {object} form
 * @param {"contents"|"figures"} form.mode
 * @param {boolean} form.pageNumbers
 * @param {boolean} form.rightAlign
 * @param {string} form.leader one of `TOC_LEADERS`
 * @param {boolean} form.hyperlinks
 * @param {"outline"|"styles"} form.source
 * @param {number} form.levels
 * @param {Array<[string, string]>} form.styles `[name, level box value]`
 * @param {string} form.format one of `TOC_FORMATS`
 * @param {string} form.caption the caption label (figures)
 * @param {boolean} form.includeLabel
 */
export function tocSettingsFromForm(form: TocForm): TocSettings | null {
  const settings: TocSettings = {
    pageNumbers: !!form.pageNumbers,
    rightAlign: !!form.rightAlign,
    leader: typeof form.leader === "string" && TOC_LEADERS.includes(form.leader) ? form.leader : "dot",
    hyperlinks: !!form.hyperlinks,
  };
  if (form.mode === "figures") {
    settings.caption = String(form.caption ?? "").trim() || "Figure";
    settings.includeLabel = !!form.includeLabel;
    return settings;
  }
  settings.format = typeof form.format === "string" && TOC_FORMATS.includes(form.format) ? form.format : "current";
  if (form.source === "styles") {
    const styles: Array<[string, number]> = [];
    for (const [name, raw] of form.styles ?? []) {
      if (String(raw ?? "").trim() === "") continue;
      const level = Number(raw);
      if (!Number.isInteger(level) || level < 1 || level > MAX_TOC_LEVELS) continue;
      styles.push([name, level]);
    }
    if (styles.length === 0) return null;
    settings.styles = styles;
    return settings;
  }
  const raw = Number(form.levels);
  settings.levels = Number.isFinite(raw)
    ? Math.min(MAX_TOC_LEVELS, Math.max(1, Math.round(raw)))
    : DEFAULT_TOC_LEVELS;
  return settings;
}

/**
 * The References rows this module owns, shaped for `REFERENCE_SURFACE`: Remove
 * table of contents, Table of figures, and the ten Add text rows.
 *
 * `label` is a GETTER, for the reason `break_commands.mjs` spells out: the
 * surface table is built before a catalogue is installed, so a value would
 * freeze the KEY into the palette. `commands` is a thunk for the same kind of
 * reason — the surfaces are declared before the dialogs are built.
 *
 * The ten Add text rows share one ribbon face, whose click opens the popover
 * (`ownsClick`); each row is its own palette entry, so a level is reachable
 * without the pointer.
 *
 * Complexity: O(1) per row; nothing here reads the document.
 *
 * @param {() => object} commands the `createTocCommands` result, read lazily
 */
export function tocSurfaceRows(commands: () => TocCommands, scope: DocsScope = currentScope()): TocSurfaceRow[] {
  const button = (id: string) => () => [elementOf(scope, id)];
  return [
    {
      command: "reference.removeToc",
      get label() {
        return t("toc.remove.command");
      },
      kw: "remove delete table of contents toc field entries",
      buttons: button("refTocRemoveBtn"),
      requires: "tocField",
      run: () => void commands().remove.run(),
    },
    {
      command: "reference.tableOfFigures",
      get label() {
        return t("toc.figures.command");
      },
      kw: "table of figures captions list figure table equation index",
      buttons: button("refTableOfFiguresBtn"),
      requires: "bodyCaret",
      run: () => commands().insert.open("figures"),
    },
    ...ADD_TEXT_LEVELS.map((level) => ({
      command: addTextCommand(level),
      get label() {
        return level < 0 ? t("toc.addText.paletteNone") : t("toc.addText.paletteLevel", { level });
      },
      kw: `add text table of contents toc level outline list paragraph ${level < 0 ? "do not show hide" : level}`,
      buttons: button("refAddTextBtn"),
      requires: "bodyCaret",
      ownsClick: true,
      run: () => void commands().addText.run(level),
    })),
  ];
}

/**
 * Whether a field instruction is a table of contents.
 *
 * `TOC` is the field kind; `TOC \o "1-3" \z \u` is what we generate and
 * ` TOC \h ` is what Word writes. Matched on the first word so a `TOA` (table of
 * authorities) or a `RD` in the same document is not mistaken for one.
 *
 * O(length of the instruction).
 */
export function isTocInstruction(instruction: unknown): boolean {
  return /^\s*TOC\b/i.test(String(instruction ?? ""));
}

/**
 * `fieldRangeSpans()`'s lines as `{ id, instruction, nodes }`.
 *
 * The wire shape is `id\tinstruction\tnode node …`; a range whose markers are
 * missing reports an empty node list rather than being dropped, so an entry with
 * no third column is kept with no nodes rather than skipped.
 *
 * O(total line length).
 */
export function parseFieldRangeSpans(lines: Iterable<unknown> | null | undefined): TocFieldSpan[] {
  return [...(lines ?? [])].map((line) => {
    const [id = "", instruction = "", nodes = ""] = String(line).split("\t");
    return { id, instruction, nodes: nodes ? nodes.split(" ").filter(Boolean) : [] };
  });
}

/**
 * The id of the contents field covering `node`, or `""`.
 *
 * This is the question `toc_navigation.mjs` could not ask before the spans
 * accessor existed — "is the caret inside the contents field" — and it is what
 * decides which table an update is aimed at when a document holds several.
 *
 * O(spans × nodes per span).
 */
export function tocFieldAt(spans: readonly TocFieldSpan[], node: string | null | undefined): string {
  if (!node) return "";
  for (const span of spans) {
    if (!isTocInstruction(span.instruction)) continue;
    if (span.nodes.includes(node)) return span.id;
  }
  return "";
}

/**
 * Builds the two dialogs and the contents-field cache.
 *
 * `io` is the whole contact with the application:
 *
 *   `getDoc()`           the open document, or null
 *   `caretNode()`        the caret's paragraph id, or null
 *   `selection()`        `{anchor, focus}` positions, for Add text
 *   `applyEdit(fn)`      Promise<boolean>; one gated, undoable engine call
 *   `mutationBlocked()`  true (having said why) when the review mode refuses
 *   `status(text, kind)` the status line
 *   `registerModal(dialog, options)`
 *   `fallbackFocus()`
 */
export type TocCommands = ReturnType<typeof createTocCommands>;

export function createTocCommands(io: TocCommandsIo) {
  const scope = currentScope();
  const form = () => tocDialogSlice.get(scope);
  const setForm = (patch: Partial<ReturnType<typeof form>>) => tocDialogSlice.set(scope, patch);
  /** How many contents FIELDS the document holds. Read by the ribbon on every
   *  keystroke, so it is a cached number and never a walk. */
  let fieldCount = 0;

  const fields = {
    get count() {
      return fieldCount;
    },

    /** One `fieldRangeEntries()` read — O(field ranges), no document walk. Called
     *  from the same deliberate interactions the stale-caption count is: opening
     *  a document, inserting or updating a table, and reaching the References
     *  tab.
     *
     *  `io.changed()` is called after, because the count is what the ribbon's
     *  enablement reads and the ribbon syncs INSIDE the edit that changed it —
     *  so without this the Update button stays disabled until something else
     *  happens to sync it, which is exactly the shape of a control that does
     *  nothing for no visible reason. */
    refresh(): void {
      const doc = io.getDoc();
      const previous = fieldCount;
      fieldCount = 0;
      try {
        fieldCount = (doc?.fieldRangeEntries?.() ?? []).filter((line) =>
          isTocInstruction(String(line).split("\t")[1] ?? ""),
        ).length;
      } catch {
        // A build whose engine predates the binding: "no contents field" is the
        // honest state, and the button then says so rather than throwing.
        fieldCount = 0;
      }
      if (fieldCount !== previous) io.changed?.();
    },
  };

  // ---- Insert: the settings dialog ----------------------------------------
  //
  // ONE dialog in two modes, as ONLYOFFICE's is (`TableOfContentsSettings.js`,
  // `type == 1` for figures): Table of contents builds from outline levels or
  // from chosen styles, Table of figures from the captions of one label; the
  // page-number, leader and link controls are shared. Opened with the caret in
  // an existing table of the same kind, it opens ON that table's settings and
  // its Insert replaces it — Word's "Replace this table of contents?" without
  // the extra question, because the caret placement already asked it.
  const insertModal = defineModal("toc", {
    initialFocus: () => elementOf(scope, form().mode === "figures" ? "tocCaptionLabel" : "tocLevels"),
    fallbackFocus: io.fallbackFocus,
  }, scope);

  /** The level the dialog is asking for, clamped to what the engine accepts.
   *  A blank or unreadable box is Word's default rather than a refusal: the
   *  question is "how deep", and 3 is the answer every product ships with. */
  function levels(): number {
    const raw = Number(form().levels);
    if (!Number.isFinite(raw)) return DEFAULT_TOC_LEVELS;
    return Math.min(MAX_TOC_LEVELS, Math.max(1, Math.round(raw)));
  }

  /** Shows the controls of `next` and hides the other mode's. */
  function showMode(next: string): void {
    setForm({ mode: next === "figures" ? "figures" : "contents" });
  }

  /** Rebuilds the style list: one row per paragraph style, its level box
   *  prefilled from `chosen` (`[[name, level], …]`), and Heading 1..3 at their
   *  own levels when nothing was chosen yet. O(styles). */
  function renderStyles(doc: TocDocument, chosen: Array<[string, number]> | null): void {
    const levelsByName = new Map<string, number>(chosen ?? []);
    if (!chosen) {
      for (let level = 1; level <= DEFAULT_TOC_LEVELS; level += 1) levelsByName.set(`Heading ${level}`, level);
    }
    let names: string[] = [];
    try {
      names = [...(doc.listStyles?.() ?? [])];
    } catch {
      names = [];
    }
    setForm({
      styles: [...new Set([...names, ...levelsByName.keys()])].map((name) => ({
        name,
        level: levelsByName.has(name) ? String(levelsByName.get(name)) : "",
      })),
    });
  }

  /** The caption labels the document uses plus Word's built-ins. O(document),
   *  on the opening gesture only. */
  function renderCaptionLabels(doc: TocDocument, chosen: string): void {
    let labels: string[] = [];
    try {
      labels = [...(doc.captionLabels?.() ?? [])];
    } catch {
      labels = [];
    }
    if (chosen && !labels.includes(chosen)) labels.push(chosen);
    if (labels.length === 0) labels = ["Figure"];
    setForm({
      captions: labels,
      caption: chosen && labels.includes(chosen) ? chosen : labels.includes("Figure") ? "Figure" : labels[0],
    });
  }

  /** Puts `settings` (the engine's `tableOfContentsSettings` shape) into the
   *  form. Absent fields take the defaults the engine itself uses. */
  function fill(doc: TocDocument, settings: Partial<TocSettings> | null): void {
    const values: Partial<TocSettings> = settings ?? {};
    setForm({
      pageNumbers: !!(values.pageNumbers ?? true),
      rightAlign: !!(values.rightAlign ?? true),
      hyperlinks: !!(values.hyperlinks ?? false),
      leader: typeof values.leader === "string" && TOC_LEADERS.includes(values.leader) ? values.leader : "dot",
      // The format is not stored on a table (it lives in the TOC n styles), so a
      // table re-opened here is "from document" — keep what it looks like.
      format: "current",
      levels: String(values.levels ?? DEFAULT_TOC_LEVELS),
      source: values.styles ? "styles" : "outline",
    });
    renderStyles(doc, values.styles ?? null);
    renderCaptionLabels(doc, values.caption ?? "");
    setForm({ includeLabel: !!(values.includeLabel ?? true) });
  }

  /** The id of the table the caret is in, and its settings, or `null`. The span
   *  read is O(document) and runs on the opening gesture only. */
  function tableAtCaret(doc: TocDocument): { id: string; settings: Partial<TocSettings> | null } | null {
    if (fields.count === 0) return null;
    let id = "";
    try {
      id = tocFieldAt(parseFieldRangeSpans(doc.fieldRangeSpans()), io.caretNode());
    } catch {
      return null;
    }
    if (!id) return null;
    try {
      return { id, settings: JSON.parse(doc.tableOfContentsSettings(id)) as Partial<TocSettings> | null };
    } catch {
      return null;
    }
  }

  const insert = {
    /** Opens the dialog in `which` mode ("contents" or "figures"). */
    open(which: string = "contents"): void {
      const doc = io.getDoc();
      if (!doc || io.mutationBlocked()) return;
      const existing = tableAtCaret(doc);
      const existingMode = existing?.settings?.caption ? "figures" : "contents";
      if (existing && existingMode !== which) {
        // The engine would REPLACE the table the caret is in; replacing a table of
        // contents with a table of figures (or back) is never what was meant.
        io.status(t("toc.caretInOtherTable"), "warn");
        return;
      }
      showMode(which);
      fill(doc, existing?.settings ?? null);
      insertModal.open();
    },

    close(): void {
      insertModal.close();
    },

    /** The settings the form describes, in the engine's shape. */
    settings(): TocSettings | null {
      const f = form();
      return tocSettingsFromForm({
        mode: f.mode,
        pageNumbers: f.pageNumbers,
        rightAlign: f.rightAlign,
        leader: f.leader,
        hyperlinks: f.hyperlinks,
        source: f.source,
        levels: levels(),
        styles: f.styles.map((row): [string, string] => [row.name, row.level]),
        format: f.format,
        caption: f.caption,
        includeLabel: f.includeLabel,
      });
    },

    /** Inserts (or, with the caret in a table, replaces) at the caret, then
     *  re-reads the cache the insert invalidates.
     *
     *  The engine's refusals here are sentences a reader can act on — "the
     *  document has no headings at level 3 or above to list" is the whole
     *  explanation — so they are shown verbatim instead of being flattened into
     *  the generic "that edit isn't supported" `runEdit` writes for internal
     *  vocabulary (`edit_errors.mjs`). */
    async run(): Promise<void> {
      const doc = io.getDoc();
      const node = io.caretNode();
      if (!doc || !node || io.mutationBlocked()) return;
      const settings = insert.settings();
      if (!settings) {
        io.status(t("toc.noStylesChosen"), "warn");
        return;
      }
      const figures = form().mode === "figures";
      let refusal = "";
      const applied = await io.applyEdit(() => {
        try {
          return doc.insertTableOfContentsWith(node, JSON.stringify(settings));
        } catch (error) {
          refusal = String((error as { message?: unknown } | null | undefined)?.message ?? error ?? "");
          throw error;
        }
      });
      fields.refresh();
      if (refusal) io.status(refusal, "warn");
      else if (applied) io.status(t(figures ? "toc.figures.inserted" : "toc.inserted"));
      if (applied) insert.close();
    },
  };


  /** The id of the table an update or a removal is aimed at: `""` for the only
   *  one, the caret's when there are several, `null` (having said why) when the
   *  caret is in none of them. O(document) only when there are several. */
  function targetTable(doc: TocDocument): string | null {
    if (fields.count <= 1) return "";
    const id = tocFieldAt(parseFieldRangeSpans(doc.fieldRangeSpans()), io.caretNode());
    if (!id) {
      io.status(t("toc.whichTable"), "warn");
      return null;
    }
    return id;
  }

  // ---- Remove -------------------------------------------------------------
  const remove = {
    /** Removes the table as a unit — its field and every entry, one undo step
     *  (ONLYOFFICE's `textContentsRemove`, Word's Remove Table of Contents). */
    async run(): Promise<void> {
      const doc = io.getDoc();
      if (!doc || io.mutationBlocked()) return;
      const id = targetTable(doc);
      if (id === null) return;
      let refusal = "";
      const applied = await io.applyEdit(() => {
        try {
          return doc.removeTableOfContents(id);
        } catch (error) {
          refusal = String((error as { message?: unknown } | null | undefined)?.message ?? error ?? "");
          throw error;
        }
      });
      fields.refresh();
      if (refusal) io.status(refusal, "warn");
      else if (applied) io.status(t("toc.removed"));
    },
  };

  // ---- Add text -----------------------------------------------------------

  const addText = {
    /** Lists the selected paragraphs at `level` (1..9), or keeps them out of the
     *  table (`-1`), without restyling them. */
    async run(level: number): Promise<void> {
      const doc = io.getDoc();
      const selection = io.selection?.();
      if (!doc || !selection || io.mutationBlocked()) return;
      const { anchor, focus } = selection;
      let refusal = "";
      const applied = await io.applyEdit(() => {
        try {
          return doc.addParagraphsToContents(anchor.node, anchor.offset, focus.node, focus.offset, level);
        } catch (error) {
          refusal = String((error as { message?: unknown } | null | undefined)?.message ?? error ?? "");
          throw error;
        }
      });
      if (refusal) io.status(refusal, "warn");
      else if (applied) {
        io.status(level < 0 ? t("toc.addText.removed") : t("toc.addText.done", { level }));
      }
    },

    /** The contents level the caret's paragraph is listed at, or -1. */
    current(): number {
      const doc = io.getDoc();
      const node = io.caretNode();
      if (!doc || !node) return -1;
      try {
        return Number(doc.contentsLevelAt(node));
      } catch {
        return -1;
      }
    },
  };

  const addTextButton = elementOf(scope, "refAddTextBtn");
  if (addTextButton) {
    // Rows are built when the menu opens, so the current level is the checked
    // one and every label is read from the catalogue that is installed now.
    scope.elements.set("popover:refAddText:button", addTextButton);
    const popover = definePopover("refAddText", () => {
      tocUpdateSlice.set(scope, { addTextCurrent: addText.current() });
    }, {}, scope);
    onButton(addTextButton, (event) => {
      if (popoverIsOpen(popover)) closePopover(popover);
      else openPopover(popover, { keyboard: event.detail === 0 });
    });
    tocHooks(scope).addText = (level) => {
      popover.close();
      void addText.run(level);
    };
  }

  // ---- Update -------------------------------------------------------------
  const updateModal = defineModal("tocUpdate", {
    initialFocus: () => elementOf(scope, `tocUpdateMode:${tocUpdateSlice.get(scope).mode}`),
    fallbackFocus: io.fallbackFocus,
  }, scope);

  const update = {
    open(): void {
      if (!io.getDoc() || io.mutationBlocked()) return;
      updateModal.open();
    },

    close(): void {
      updateModal.close();
    },

    /** The mode the dialog's radios are on. */
    chosenMode(): string {
      const picked = tocUpdateSlice.get(scope).mode;
      return typeof picked === "string" && UPDATE_MODES.includes(picked) ? picked : UPDATE_MODES[0];
    },

    /**
     * Updates one table of contents.
     *
     * With exactly one in the document the empty id says so and no walk happens
     * at all. With several, the caret decides — which is Word's rule, and the
     * question `fieldRangeSpans()` exists to answer. That call is O(document)
     * and runs HERE, on a gesture, never on the enablement path.
     */
    async run(mode: string): Promise<void> {
      const doc = io.getDoc();
      if (!doc || io.mutationBlocked()) return;
      const id = targetTable(doc);
      if (id === null) return;
      let refusal = "";
      const applied = await io.applyEdit(() => {
        try {
          return doc.updateTableOfContents(id, mode);
        } catch (error) {
          refusal = String((error as { message?: unknown } | null | undefined)?.message ?? error ?? "");
          throw error;
        }
      });
      fields.refresh();
      if (refusal) io.status(refusal, "warn");
      else if (applied) {
        io.status(t(mode === "entire" ? "toc.rebuilt" : "toc.pageNumbersUpdated"));
      }
      if (applied) update.close();
    },
  };

  const hooks = tocHooks(scope);
  hooks.insertSubmit = () => void insert.run();
  hooks.insertClose = () => insert.close();
  hooks.updateSubmit = () => void update.run(update.chosenMode());
  hooks.updateClose = () => update.close();

  return { fields, insert, update, remove, addText };
}
