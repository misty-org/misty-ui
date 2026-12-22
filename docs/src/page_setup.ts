// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Word's Layout ▸ Page Setup group: the page-geometry dialog, line numbers, and
// the watermark.
//
// Extracted from `main.js` under `109` HF-085, and for the reason the ratchet in
// `module_seams.test.mjs` exists — the file was AT its ceiling, and line
// numbering needed somewhere to live. It is the same candidate shape as
// `bookmark_manager.mjs`: a surface that owns its own markup and its own state,
// whose entire need of the application is a handful of verbs it can be handed.
//
// The three belong together rather than in three modules. In Word they are one
// group (bar the watermark, which Word keeps on a Design tab this product does
// not have), and here they are additionally one QUESTION — "which section is the
// caret in" — answered by one engine call (`section_of`, shared behind
// `pageSetupSections`, `lineNumbering` and `watermark`). Separate modules would
// have meant separate copies of the section list and as many chances to show one
// section's values while writing another's, which is the defect the engine side
// of the line-numbering change fixed.
//
// What did NOT come across: `updateToolbar`'s enable/disable sweep and the
// review-mode gate. Both are about the application's state rather than about
// page setup, so they stay where the rest of that logic is and arrive here as
// `io.runEdit` (which gates) and `setEnabled`.
import { t } from "./i18n";
import { createColumnEditor } from "./page_columns";
import type { ColumnsValue } from "./page_columns";
import { mountPagePresets } from "./page_presets";
import type { createMeasurementUnits } from "./measurement_units";
import { defineModal } from "./modal";
import { reflectControl } from "./control_state";
import { commit, currentScope, defineLocal, defineSlice, elementOf } from "./scope";
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";

export type PageSetupMeasure = ReturnType<typeof createMeasurementUnits>;

export interface PageSetupIo {
  getDoc: () => WasmDocument | null | undefined;
  fontInventory?: () => string[];
  selectionNode: () => string;
  selectionEndpoints: () => [string, number, string, number] | null | undefined;
  runEdit: (thunk: () => EditResult, options?: { gate?: boolean }) => Promise<unknown>;
  registerPopover: (button: HTMLElement, menu: HTMLElement, reflect: () => void) => unknown;
  pageSetupBtn: HTMLButtonElement | null;
  lineNumbersBtn: HTMLButtonElement | null;
  watermarkBtn: HTMLButtonElement | null;
  measure: PageSetupMeasure;
}

export interface PageSetupSection {
  section: string;
  pageSize: { widthTwips: number; heightTwips: number };
  pageMargins: {
    topTwips: number;
    bottomTwips: number;
    startTwips: number;
    endTwips: number;
    gutterTwips?: number | null;
    headerTwips?: number;
    footerTwips?: number;
  };
  orientation?: string | null;
  columns?: ColumnsValue | null;
}

export interface PageSetupSections {
  current: string;
  sections: PageSetupSection[];
}

export interface SectionLayoutEntry {
  section: string;
  verticalAlignment?: string | null;
  pageNumberFormat?: string | null;
  pageNumberStart?: number | null;
}

export interface SectionLayoutList {
  sections: SectionLayoutEntry[];
}

export interface LineNumberRule {
  section?: string;
  countBy?: number | null;
  start?: number | null;
  distance?: number | null;
  restart?: string | null;
  suppressed?: boolean;
}

export interface WatermarkState {
  section?: string;
  kind?: string;
  text?: string | null;
  font?: string | null;
  sizeHalfPoints?: number | null;
  color?: string | null;
  semiTransparent?: boolean;
  layout?: string | null;
  bold?: boolean;
  italic?: boolean;
  [key: string]: unknown;
}

export interface PageSetup {
  open: (open?: boolean | null, intent?: string | null) => void;
  setEnabled: (on: boolean) => void;
  openWatermark?: (open?: boolean) => void;
  reflectUnits?: () => void;
  reflect?: () => boolean;
  openLineNumbers?: () => void;
}

/** One choice of a select as the dialog shows it. */
export interface PageSetupOption {
  readonly value: string;
  readonly label: string;
}

/** The page preview's picture: its shape, its four margins as percentages, and its caption. */
export interface PagePreview {
  readonly orientation: "landscape" | "portrait";
  readonly ratio: string;
  readonly top: string;
  readonly bottom: string;
  readonly left: string;
  readonly right: string;
  readonly label: string;
}

/** The distance fields only this module writes. The rest of the dialog's distance fields are written by
 *  `page_presets.ts` and `page_columns.ts` too, and keep their value on the element. */
export type OwnDistance = "pageMarginGutter" | "pageColumnGap" | "lineNumberDistance";

/** What the Page setup dialog renders: the Apply to list, the orientation, the fields only this module writes,
 *  the Advanced disclosure and the preview (null until the dialog is first filled). */
export const pageSetupSlice = defineSlice("pageSetup", () => ({
  sections: [] as readonly PageSetupOption[],
  section: "",
  orientation: null as string | null,
  distances: { pageMarginGutter: "", pageColumnGap: "", lineNumberDistance: "" } as Readonly<Record<OwnDistance, string>>,
  verticalAlignment: "top",
  mirror: false,
  pageColor: "#ffffff",
  columnCount: "1",
  columnSeparator: false,
  advancedOpen: false,
  preview: null as PagePreview | null,
}));

/** What the Line numbers popover renders, besides its "From text" distance (`pageSetupSlice.distances`). */
export const lineNumbersSlice = defineSlice("lineNumbers", () => ({
  mode: "none",
  suppressed: false,
  start: "",
  countBy: "",
}));

/** Word's own watermark size list, in points. Appended from script rather than
 *  authored in the markup because a number is not a string a translator has to
 *  see; "Auto" is in the markup precisely because it is. */
export const WATERMARK_SIZES: readonly number[] = Object.freeze([8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72, 96, 120, 144]);

/** What the Watermark dialog renders. `fonts` is the Font list after its document-default row; `extraSizes` are
 *  the off-list sizes that joined the Size list. */
export const watermarkSlice = defineSlice("watermark", () => ({
  kind: "none",
  text: "",
  fonts: [] as readonly string[],
  font: "",
  extraSizes: [] as readonly PageSetupOption[],
  size: "",
  color: "#c0c0c0",
  semiTransparent: false,
  layout: "diagonal",
}));

export type LineNumberField = "start" | "countBy" | "distance";

/** The three surfaces' handlers, for their components. */
export const pageSetupHooks = defineLocal("pageSetup", () => ({
  close: (): void => {},
  apply: (): void => {},
  pickSection: (_section: string): void => {},
  pickOrientation: (_orientation: string, _focus: boolean): void => {},
  geometryInput: (): void => {},
  setDistance: (_name: OwnDistance, _value: string): void => {},
  lineNumberPreset: (_mode: string): void => {},
  lineNumberSuppress: (_on: boolean): void => {},
  lineNumberCommit: (_field: LineNumberField): void => {},
  watermarkKind: (_kind: string): void => {},
  watermarkLayout: (_layout: string, _focus: boolean): void => {},
  watermarkApply: (): void => {},
  watermarkClose: (): void => {},
}));

/** The Line Numbers presets, in Word's order. `rule` is merged over the
 *  section's current numbering, so switching mode keeps Start at / Count by /
 *  From text — changing "restart each page" to "continuous" should not silently
 *  reset the other three fields.
 *
 *  `null` is None, and None is the EMPTY rule rather than a rule that numbers
 *  nothing: import, layout and export all read the empty value as "no line
 *  numbering" (`misty-docs-layout/src/line_number.rs`), so anything else would
 *  read as off here while exporting a `w:lnNumType` no other producer writes. */
const LINE_NUMBER_MODES = new Map<string, Partial<LineNumberRule> | null>([
  ["none", null],
  ["continuous", { restart: "continuous" }],
  ["newPage", { restart: "newPage" }],
  ["newSection", { restart: "newSection" }],
]);

const WATERMARK_KINDS: readonly string[] = ["none", "text", "picture"];

const WIDTH = "pageWidth";
const HEIGHT = "pageHeight";
const TOP = "pageMarginTop";
const BOTTOM = "pageMarginBottom";
const LEFT = "pageMarginLeft";
const RIGHT = "pageMarginRight";
const GUTTER: OwnDistance = "pageMarginGutter";
const GAP: OwnDistance = "pageColumnGap";
const LINE_DISTANCE: OwnDistance = "lineNumberDistance";

/**
 * Mounts the Page Setup dialog and the Line Numbers popover over the markup
 * already in the page.
 *
 * `io` is its entire contact with the application:
 *
 *   `getDoc()`            the open document, or null
 *   `fontInventory()`     the font names the editor offers anywhere else
 *   `selectionNode()`     the focus node id, or "" when there is no selection
 *   `selectionEndpoints()` `[sNode, sOff, eNode, eOff]`, or null
 *   `runEdit(thunk, options)` Promise; applies an engine edit, repaints, and
 *                         refuses it in the review modes that forbid it
 *   `registerModal(dialog, options)`  the host's modal registry
 *   `registerPopover(button, menu, reflect)` the host's popover manager, which
 *                         is what gives a new menu the light-dismiss contract
 *                         for free (`light-dismiss-contract.spec.mjs`)
 *   `measure`             the reader's measurement-unit preference
 *                         (`measurement_units.mjs`): `format(twips)` for a field,
 *                         `display(twips)` for prose, `parse(text)` for what was
 *                         typed, and `applyToField(input)` for the spinner's step,
 *                         bounds and suffix. Word's *Measurement units* setting
 *                         governs exactly this dialog, which is why it arrives
 *                         here rather than being read from a global.
 */
export function createPageSetup(io: PageSetupIo): PageSetup {
  const scope = currentScope();
  const hooks = pageSetupHooks(scope);
  const el = <T extends HTMLElement = HTMLElement>(id: string) => elementOf<T>(scope, id);
  const input = (name: string) => elementOf<HTMLInputElement>(scope, name);
  const isOwn = (name: string): name is OwnDistance => name in pageSetupSlice.get(scope).distances;
  /** A distance field's text: the slice's for the fields only this module writes, the element's for the rest. */
  const text = (name: string): string => (isOwn(name) ? pageSetupSlice.get(scope).distances[name] : (input(name)?.value ?? ""));
  function write(name: string, value: string) {
    if (isOwn(name)) {
      pageSetupSlice.set(scope, (state) => ({ distances: { ...state.distances, [name]: value } }));
      return;
    }
    const field = input(name);
    if (field) field.value = value;
  }

  // ---- Page setup (page size, margins, orientation, columns) ---------------
  const columnEditor = createColumnEditor({ el, measure: io.measure, count: el<HTMLSelectElement>("pageColumnCount")!, gap: input(GAP)!, separator: input("pageColumnSeparator")!, contentWidth: () => (fieldTwips(WIDTH) as number) - (fieldTwips(LEFT) as number) - (fieldTwips(RIGHT) as number) - (fieldTwips(GUTTER) as number) });

  function reflectDocumentSettings() {
    const doc = io.getDoc();
    if (!doc) return;
    pageSetupSlice.set(scope, { mirror: doc.mirroredMargins(), pageColor: doc.pageColor() || '#ffffff' });
  }

  /** The section whose geometry the dialog is currently showing. */
  let current: PageSetupSection | null = null;
  /** Which control this opening should land on — Layout ▸ Margins and
   *  Layout ▸ Columns are the same dialog reached with a different intent, and
   *  both Word and Docs put you on the field you asked for. Landing everyone on
   *  Orientation would make three of the four buttons feel like the wrong one.
   *  Reset on every open, so a deep link cannot leak into the next plain one. */
  let focusIntent: { target: () => HTMLElement | null; advanced?: boolean } | null = null;

  const selectedOrientation = () => {
    const value = pageSetupSlice.get(scope).orientation;
    return value === null ? null : el(`pageOrientation:${value}`);
  };

  /** Where each opening intent lands. */
  const INTENTS = new Map<string | null, { target: () => HTMLElement | null; advanced?: boolean }>([
    ["orientation", { target: selectedOrientation }],
    ["margins", { target: () => input(TOP) }],
    ["size", { target: () => el("pagePaperPreset") }],
    // Layout ▸ Columns lands on a field inside Advanced: open it first.
    ["columns", { target: () => el("pageColumnCount"), advanced: true }],
  ]);

  /** Every distance field in this dialog, in the order a reader meets them.
   *
   *  One list rather than six mentions: the unit preference has to be applied to
   *  each one's step, bounds and suffix, and Apply has to be able to refuse when
   *  any of them is unreadable. A field added to the markup and left out of here
   *  would silently keep inch bounds, which is the drift this list prevents. */
  const GEOMETRY_FIELDS = (): string[] => [
    WIDTH,
    HEIGHT,
    TOP,
    BOTTOM,
    LEFT,
    RIGHT,
    GUTTER,
    GAP,
    ...columnEditor.fields.map((field) => field.id),
  ];

  /** The geometry fields plus the Line Numbers popover's "From text" distance,
   *  which is the one distance field OUTSIDE this dialog that the same preference
   *  governs. It is in the unit list and NOT in the Apply guard: it belongs to a
   *  popover that commits on change, and it is legitimately empty while line
   *  numbering is off, so refusing Page setup's Apply over it would be refusing on
   *  a control the reader is not looking at. */
  const DISTANCE_FIELDS = () => [...GEOMETRY_FIELDS(), LINE_DISTANCE];

  /** A distance field's value as twips, or `null` when the engine refuses it.
   *
   *  Was `inchesToTwips`, which read a blank or unparseable field as 0 and wrote a
   *  zero-inch margin nobody typed. This returns `null` and Apply declines rather
   *  than inventing a value (`AGENTS.md`: no silent data loss).
   *
   *  QUIET, because most readings are not a commit: converting the fields when the
   *  unit changes, the live preview, the "did this move" comparison. Only a commit
   *  (`commitTwips`) says what is wrong, naming the field. */
  const fieldTwips = (name: string) => io.measure.read(text(name));
  /** A field the reader is committing: a refusal is said, naming the field. */
  const commitTwips = (name: string) => io.measure.parseField(input(name));

  /** Twips → the text a page-geometry field shows, in the reader's own unit.
   *
   *  Unlike the general helper, 0 shows as "0": a page dimension or margin is
   *  never meaningfully unset, so blanking one would read as "inherited" when it
   *  is not. `measure.format` keeps that property. */
  function inchText(twip: number | null | undefined) {
    return io.measure.format(twip ?? 0);
  }

  /** Re-labels and re-bounds every distance field for the unit now in force, and
   *  repaints the values in it.
   *
   *  Called when the dialog opens and when the preference changes, so a reader who
   *  switches to centimetres while Page setup is open sees the fields convert
   *  rather than reading inches under a `cm` label. The values are re-read from the
   *  CONTROLS rather than from the document: a number the reader has typed and not
   *  applied is theirs, and converting it is not the same as discarding it.
   *
   *  Complexity: O(fields). */
  function reflectUnits() {
    const twips = DISTANCE_FIELDS().map((name) => fieldTwips(name));
    applyUnits();
    DISTANCE_FIELDS().forEach((name, index) => {
      if (twips[index] !== null) write(name, inchText(twips[index]));
    });
    updatePreview();
  }

  /** The unit in force, applied to every distance field's suffix, step and
   *  bounds — WITHOUT touching a value.
   *
   *  It is the half of `reflectUnits` that every PAINT needs, and it lives apart
   *  because the paints are where it was missing. `inchText` writes a value in
   *  the reader's unit, but the suffix beside it is whatever the markup says
   *  (`in`) until something applies the unit — and only `toggle()` did, through
   *  `reflectUnits`. So the File page's Page setup PANE, which calls `reflect()`
   *  and never `toggle()`, showed `21.59` / `27.94` centimetres labelled `in` on a
   *  centimetre preference whenever the dialog had not been opened first in that
   *  session; Apply would then have read those numerals back in centimetres, so
   *  the page was not resized — but a reader who "corrected" a field labelled
   *  inches would have typed inches into a centimetre field. The Line numbers
   *  popover's "From text" field had the same gap. Every path that paints a
   *  distance now applies the unit first, so a value and its label cannot come
   *  from two different units.
   *
   *  Complexity: O(fields). */
  function applyUnits() {
    for (const name of DISTANCE_FIELDS()) io.measure.applyToField(input(name));
  }

  function reflectColumns(columns: ColumnsValue | null | undefined) {
    const value: ColumnsValue = columns ?? { count: 1, spaceTwips: 0, separator: false };
    commit(() =>
      pageSetupSlice.set(scope, (state) => ({
        columnCount: String(Math.min(4, Math.max(1, value.count ?? 1))),
        distances: { ...state.distances, [GAP]: inchText(value.spaceTwips ?? 0) },
        columnSeparator: value.separator === true,
      })),
    );
    columnEditor.reflect(columns);
  }

  /** The columns half of a `setPageSetup` payload, compared against `section`'s
   *  own columns rather than the dialog's open-time snapshot: Apply reads the
   *  document fresh, so what counts as "the column controls did not change" has to
   *  be measured against the same fresh answer. */
  function columnsPayload(section: PageSetupSection) {
    return columnEditor.payload(section.columns);
  }

  function updatePreview() {
    // TWIPS, not inches. The preview is a ratio and a set of percentages, so it is
    // unit-free arithmetic once the fields are read through the preference — which
    // is the whole reason this stopped reading `Number(input.value)` directly.
    //
    // `?? 0` here and nowhere else: a picture drawn from a 0 is better than a
    // preview that stops updating while someone is still typing, and a field
    // half-typed is not yet a mistake, so the reading is quiet. Apply refuses the
    // same field, and says why, rather than writing that 0 (`applyBtn`'s guard).
    const width = Math.max(1, fieldTwips(WIDTH) ?? 0);
    const height = Math.max(1, fieldTwips(HEIGHT) ?? 0);
    const top = Math.max(0, fieldTwips(TOP) ?? 0);
    const bottom = Math.max(0, fieldTwips(BOTTOM) ?? 0);
    const left = Math.max(0, fieldTwips(LEFT) ?? 0);
    const right = Math.max(0, fieldTwips(RIGHT) ?? 0);
    const percent = (value: number, dimension: number) =>
      `${Math.min(38, Math.max(3, (value / dimension) * 100))}%`;

    pageSetupSlice.set(scope, {
      preview: {
        orientation: width > height ? "landscape" : "portrait",
        ratio: `${width} / ${height}`,
        top: percent(top, height),
        bottom: percent(bottom, height),
        left: percent(left, width),
        right: percent(right, width),
        // The caption is PROSE a reader reads rather than a field they type into, so it
        // is the only place that uses the locale's own decimal separator — `2,54` in
        // French — and it carries the unit's suffix, which used to be the English word
        // "in" baked into the catalogue string. A translated "po" under a centimetre
        // preference was a wrong unit presented as a right one.
        label: t("pageSetup.dimensions", {
          width: io.measure.display(width),
          height: io.measure.display(height),
          unit: io.measure.unit()!.suffix,
        }),
      },
    });
  }

  /** The section list from the engine, or null. */
  function sections(): PageSetupSections | null {
    const doc = io.getDoc();
    if (!doc) return null;
    const raw = doc.pageSetupSections(io.selectionNode());
    const list = raw === "null" ? null : (JSON.parse(raw) as PageSetupSections | null);
    return list?.sections?.length ? list : null;
  }

  /** Every section's vertical alignment and page numbering, or null.
   *
   *  A SECOND engine call rather than a second field on the first: `setPageSetup`
   *  installs page size, margins, orientation and columns and is documented to
   *  leave the rest of the section alone, so folding two more properties into that
   *  payload would make a Page setup Apply silently rewrite values this dialog does
   *  not show. It is a list for the same reason `pageSetupSections` is — the
   *  Section dropdown can pick any section, and painting the CARET's alignment
   *  under a dropdown reading "Section 2" is the defect that plumbing exists to
   *  prevent. Both calls happen once per opening, not per frame; each is
   *  O(document). */
  function layoutSections(): SectionLayoutList | null {
    const doc = io.getDoc();
    if (!doc) return null;
    const raw = doc.sectionLayout(io.selectionNode());
    const list = raw === "null" ? null : (JSON.parse(raw) as SectionLayoutList | null);
    return list?.sections?.length ? list : null;
  }

  /** One section's layout entry, by id. */
  function layoutOf(sectionId: string): SectionLayoutEntry | null {
    return layoutSections()?.sections?.find((entry) => entry.section === sectionId) ?? null;
  }

  /** Paints every field from one section's geometry. Both the initial reflect
   *  and the Section dropdown's change handler come through here; they were two
   *  copies of the same fourteen lines, which is how the column fields came to
   *  be repainted in one and not the other. */
  const presets = mountPagePresets({ el, measure: io.measure, orientation: () => pageSetupSlice.get(scope).orientation, updatePreview });

  function paintSection(section: PageSetupSection) {
    current = section;
    reflectDocumentSettings();
    const { pageSize, pageMargins, orientation } = section;
    write(WIDTH, inchText(pageSize.widthTwips));
    write(HEIGHT, inchText(pageSize.heightTwips));
    write(TOP, inchText(pageMargins.topTwips));
    write(BOTTOM, inchText(pageMargins.bottomTwips));
    write(LEFT, inchText(pageMargins.startTwips));
    write(RIGHT, inchText(pageMargins.endTwips));
    // `w:gutter` absent is 0, which layout already resolves it to, so 0 is the
    // honest reading and not a placeholder for "unset".
    write(GUTTER, inchText(pageMargins.gutterTwips ?? 0));
    // An absent `w:vAlign` is top everywhere in this pipeline, so "Top" is what
    // the absent value shows — and choosing Top writes the property away again
    // rather than asserting a default no other producer writes.
    pageSetupSlice.set(scope, { verticalAlignment: layoutOf(section.section)?.verticalAlignment ?? "top" });
    reflectColumns(section.columns);
    const active =
      orientation ?? (pageSize.widthTwips > pageSize.heightTwips ? "landscape" : "portrait");
    pageSetupSlice.set(scope, { orientation: active });
    presets.reflect();
    updatePreview();
  }

  /** Fills the dialog from the document. False when there is no section
   *  geometry to edit, which is what stops the dialog opening empty. */
  function reflect() {
    const list = sections();
    if (!list) return false;
    applyUnits();
    // "Apply to" (`docs/184` D2), offering the scopes the engine writes: one
    // section per Apply. A document with one section says so in the words a
    // reader uses, "Whole document"; with several, the caret's own section reads
    // "This section" and the others keep their numbers. A true "Whole document"
    // over several sections would be one write per section, so several undo
    // steps for one Apply, and it is not offered until the engine can do it as
    // one (recorded in `docs/109` UX-066).
    const single = list.sections.length === 1;
    pageSetupSlice.set(scope, {
      sections: list.sections.map((section, index) => ({
        value: section.section,
        label: single
          ? t("pageSetup.wholeDocument")
          : section.section === list.current
            ? t("pageSetup.thisSection", { number: index + 1 })
            : t("pageSetup.sectionNumber", { number: index + 1 }),
      })),
      section: list.current,
    });
    paintSection(
      list.sections.find((section) => section.section === list.current) ?? list.sections[0]!,
    );
    return true;
  }

  const modal = defineModal("pageSetup", {
    initialFocus: () => focusIntent?.target() ?? selectedOrientation(),
    fallbackFocus: () => io.pageSetupBtn,
  }, scope);

  /** Opens the dialog on the field `intent` asks for, or closes it.
   *  `intent` is a name rather than an element so that no caller needs to know
   *  which id holds which field. */
  function toggle(open?: boolean | null, intent: string | null = null) {
    const show = open ?? !modal.isOpen;
    if (show === modal.isOpen) return;
    if (show && !reflect()) return; // no section geometry to edit
    // The unit in force, applied to every field BEFORE the dialog is seen: the
    // reader may have changed the preference since this dialog was last open, and a
    // field labelled `cm` holding inches is the one state this must never show.
    if (show) reflectUnits();
    focusIntent = show ? (INTENTS.get(intent) ?? null) : null;
    if (focusIntent?.advanced && !pageSetupSlice.get(scope).advancedOpen) {
      commit(() => pageSetupSlice.set(scope, { advancedOpen: true }));
    }
    if (io.pageSetupBtn) reflectControl(io.pageSetupBtn, { expanded: show }, scope);
    if (show) modal.open();
    else modal.close();
  }

  hooks.pickSection = (sectionId) => {
    pageSetupSlice.set(scope, { section: sectionId });
    const list = sections();
    const picked = list?.sections?.find((section) => section.section === sectionId);
    if (picked) paintSection(picked);
  };

  io.pageSetupBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    toggle();
  });

  // Portrait/landscape is exactly-one-of, so it is a real radio group and goes
  // through the one implementation of that pattern (`109` UX-021). It used to
  // declare `role="radiogroup"` over two `aria-pressed` toggles, which a screen
  // reader announced as a contradiction, and the arrows did nothing.
  hooks.pickOrientation = (orientation, focus) => {
    pageSetupSlice.set(scope, { orientation });
    if (focus) el(`pageOrientation:${orientation}`)?.focus();
    // Swap width/height to match, mirroring Word's orientation toggle.
    // In twips, so the comparison is unit-free: in centimetres an A4 page is
    // 21 x 29.7, and `Number(value)` would have compared the numerals of two
    // different units' readings the moment the preference moved off inches.
    const widthTwips = fieldTwips(WIDTH) ?? 0;
    const heightTwips = fieldTwips(HEIGHT) ?? 0;
    if ((orientation === "landscape") === widthTwips > heightTwips) return; // already matches
    write(WIDTH, inchText(heightTwips));
    write(HEIGHT, inchText(widthTwips));
    updatePreview();
  };

  hooks.close = () => toggle(false);
  hooks.geometryInput = () => updatePreview();
  hooks.setDistance = (name, value) => write(name, value);

  /** Whether the geometry controls say anything different from what `section`
   *  already carries — the test that decides whether Apply issues `setPageSetup`
   *  at all.
   *
   *  ONE APPLY MUST BE ONE UNDO. This dialog writes two property families through
   *  two engine calls (`setPageSetup` for the geometry in `w:pgSz`/`w:pgMar`,
   *  `setSectionLayout` for `w:vAlign`), and `apply_action_caret` pushes a history
   *  entry for every call it is given — it has no no-op detection, by design, since
   *  an operation that reinstalls the same value is still an operation. So an
   *  unconditional `setPageSetup` made "change the vertical alignment and press
   *  Apply" cost TWO presses of undo: one for the alignment, one for a geometry
   *  write that changed nothing. Header and footer settings already compares each
   *  half before writing it for this exact reason; this is the other half of that
   *  family, and it was missed the first time.
   *
   *  Every distance compares against the value the FIELD WOULD SHOW for it, not
   *  against the stored twips. `inchText` keeps two decimals, so a section holding
   *  851 twips paints "0.59" and reads back as 850: comparing 850 against 851 would
   *  call an untouched field changed and defeat the whole function. What this asks
   *  is "did the user move this control", and the painted value is the only reading
   *  that answers it. The rounding itself is this dialog's existing behaviour and is
   *  unchanged — such a section keeps its 851 until something is actually edited,
   *  where before Apply quietly rewrote it to 850.
   *
   *  Orientation compares on its EFFECTIVE value, the way `paintSection` paints it:
   *  `w:pgSz/@w:orient` is absent on a portrait section and the control still reads
   *  "portrait", so comparing the control against a stored `null` would call every
   *  Apply a change. Skipping the write also stops Apply asserting an orientation
   *  the document had merely implied.
   *
   *  Columns compare by IDENTITY, because `columnsPayload` returns the section's own
   *  object when no column control moved; a structural comparison here would have to
   *  re-decide "did the columns change", and two answers to one question is how they
   *  come to disagree. */
  function geometryMoved(section: PageSetupSection, columns: ColumnsValue | null | undefined) {
    const size: Partial<PageSetupSection["pageSize"]> = section.pageSize ?? {};
    const margins: Partial<PageSetupSection["pageMargins"]> = section.pageMargins ?? {};
    const painted = (twip: number | null | undefined) => io.measure.read(inchText(twip ?? 0));
    const effective =
      section.orientation ??
      ((size.widthTwips ?? 0) > (size.heightTwips ?? 0) ? "landscape" : "portrait");
    return (
      fieldTwips(WIDTH) !== painted(size.widthTwips) ||
      fieldTwips(HEIGHT) !== painted(size.heightTwips) ||
      fieldTwips(TOP) !== painted(margins.topTwips) ||
      fieldTwips(BOTTOM) !== painted(margins.bottomTwips) ||
      fieldTwips(LEFT) !== painted(margins.startTwips) ||
      fieldTwips(RIGHT) !== painted(margins.endTwips) ||
      fieldTwips(GUTTER) !== painted(margins.gutterTwips) ||
      columns !== section.columns ||
      (pageSetupSlice.get(scope).orientation ?? "portrait") !== effective
    );
  }

  hooks.apply = async () => {
    const doc = io.getDoc();
    if (!doc || !current) return;
    // A REFUSAL, NEVER A ZERO. The previous reader turned a blank or unparseable
    // field into 0 and wrote it, so clearing the Top margin and pressing Apply set
    // a zero-inch margin the reader never typed. `commitTwips` says what is wrong
    // with the value and names the field; what is left is to decline to write and
    // put the caret on the field, rather than letting the rest of the payload
    // through with one invented number in it.
    const unreadable = GEOMETRY_FIELDS().find((name) => {
      const field = input(name);
      return field && !field.disabled && commitTwips(name) === null;
    });
    if (unreadable) {
      input(unreadable)?.focus();
      return;
    }
    // Read fresh rather than trusting the snapshot this dialog opened on, for the
    // same reason Header and footer settings does: the two dialogs share `w:pgMar`,
    // and an Apply built from a stale `pageMargins` would carry a band distance
    // backwards. It is also what makes the comparisons below honest — measuring
    // "did this change" against an old reading is how a needed write gets skipped.
    const fresh = sections()?.sections?.find((section) => section.section === current!.section);
    if (!fresh) return; // the section went away under us; say nothing, change nothing

    const columns = columnsPayload(fresh);
    if (geometryMoved(fresh, columns)) {
      const payload = {
        section: fresh.section,
        pageSize: { widthTwips: fieldTwips(WIDTH), heightTwips: fieldTwips(HEIGHT) },
        pageMargins: {
          // The spread still matters: it carries the two BAND distances this dialog
          // does not show (`headerTwips`/`footerTwips`, which Header and footer
          // settings owns), so opening Page setup and changing a margin cannot
          // silently move a header.
          ...fresh.pageMargins,
          topTwips: fieldTwips(TOP),
          bottomTwips: fieldTwips(BOTTOM),
          startTwips: fieldTwips(LEFT),
          endTwips: fieldTwips(RIGHT),
          gutterTwips: fieldTwips(GUTTER),
        },
        columns,
        orientation: pageSetupSlice.get(scope).orientation ?? "portrait",
      };
      await io.runEdit(() => doc.setPageSetup(JSON.stringify(payload)), { gate: true });
    }
    // Vertical alignment is a second engine call, and it only happens when the
    // control actually changed: `setSectionLayout` writes the page numbering too,
    // so an unconditional call would make every Page setup Apply a page-numbering
    // write as well — and a value read at dialog-open time could by then be stale.
    // Read fresh, compare, and write only the difference.
    const alignment = pageSetupSlice.get(scope).verticalAlignment;
    const wanted = alignment === "top" ? null : alignment;
    const layout = layoutOf(fresh.section);
    if (layout && (layout.verticalAlignment ?? null) !== wanted) {
      await io.runEdit(
        () =>
          doc.setSectionLayout(
            JSON.stringify({
              section: fresh.section,
              verticalAlignment: wanted,
              // Carried through untouched. This dialog does not show page
              // numbering, so Apply must not invent values for it.
              pageNumberFormat: layout.pageNumberFormat ?? null,
              pageNumberStart: layout.pageNumberStart ?? null,
            }),
          ),
        { gate: true },
      );
    }
    // Mirror margins and page colour are document-wide settings. They used to
    // have their own "Apply … to document" buttons inside this dialog; like
    // Google Docs' Page setup, the one Apply now writes them, and only when
    // they changed.
    const mirror = pageSetupSlice.get(scope).mirror;
    if (mirror !== doc.mirroredMargins()) {
      await io.runEdit(() => doc.setMirroredMargins(mirror), { gate: true });
    }
    const colour = pageSetupSlice.get(scope).pageColor;
    const stored = doc.pageColor() || "#ffffff";
    if (colour.toLowerCase() !== stored.toLowerCase()) {
      await io.runEdit(() => doc.setPageColor(colour.toLowerCase() === "#ffffff" ? "" : colour), { gate: true });
    }
    toggle(false);
  };

  // ---- Line numbers -------------------------------------------------------
  // The whole control is one popover, presets above the fields, which is the
  // shape `spacingMenu` already established here for "four common answers, plus
  // the exact ones". Word splits it into a dropdown and a modal; copying that
  // would put a second dismissal contract on screen for four radio buttons.

  /** The section's line numbering as the engine reports it, or null. */
  function lineNumbering(): LineNumberRule | null {
    const doc = io.getDoc();
    if (!doc) return null;
    const raw = doc.lineNumbering(io.selectionNode());
    return raw === "null" ? null : (JSON.parse(raw) as LineNumberRule | null);
  }

  /** Which preset a rule reads as. A rule with no `countBy` is off, whatever
   *  else it carries: `countBy` is what the engine steps the count by, and the
   *  empty rule is how numbering is turned off. */
  function modeOf(rule: LineNumberRule | null) {
    if (!rule || rule.countBy === null || rule.countBy === undefined) return "none";
    return rule.restart ?? "newPage"; // the schema default when `@w:restart` is absent
  }

  function reflectLineNumbers() {
    const rule = lineNumbering();
    applyUnits(); // the "From text" suffix, before its value is painted in that unit
    lineNumbersSlice.set(scope, {
      mode: modeOf(rule),
      suppressed: rule?.suppressed === true,
      start: String(rule?.start ?? 1),
      countBy: String(rule?.countBy ?? 1),
    });
    // `w:distance` absent is Word's "Auto", which it resolves against the text;
    // layout uses 0.25in for it, so that is what an empty field shows.
    write(LINE_DISTANCE, inchText(rule?.distance ?? 360));
  }

  const lineNumbersMenu = el("lineNumbersMenu");
  if (io.lineNumbersBtn && lineNumbersMenu) io.registerPopover(io.lineNumbersBtn, lineNumbersMenu, reflectLineNumbers);

  /** Writes the section's numbering, merging `patch` over what is there.
   *  `null` turns numbering off by installing the empty rule. */
  async function writeLineNumbering(patch: Partial<LineNumberRule> | null) {
    const doc = io.getDoc();
    const rule = lineNumbering();
    if (!doc || !rule) return;
    const payload: LineNumberRule =
      patch === null
        ? { section: rule.section }
        : {
            section: rule.section,
            // A mode is only "on" if the count steps, so a preset that does not
            // say otherwise numbers every line.
            countBy: rule.countBy ?? 1,
            start: rule.start,
            distance: rule.distance,
            restart: rule.restart,
            ...patch,
          };
    await io.runEdit(() => doc.setLineNumbering(JSON.stringify(payload)), { gate: true });
    reflectLineNumbers();
  }

  hooks.lineNumberPreset = (mode) => void writeLineNumbering(LINE_NUMBER_MODES.get(mode) ?? null);

  hooks.lineNumberSuppress = async (on) => {
    lineNumbersSlice.set(scope, { suppressed: on });
    const doc = io.getDoc();
    const range = io.selectionEndpoints();
    if (!doc || !range) return;
    await io.runEdit(() => doc.setSuppressLineNumbers(...range, on), { gate: true });
    reflectLineNumbers();
  };

  // The three numeric fields commit on change rather than on every keystroke: a
  // repagination per digit would make typing "120" repaginate at 1 and at 12.
  hooks.lineNumberCommit = async (field) => {
    const rule = lineNumbering();
    if (modeOf(rule) === "none") return; // nothing to number yet
    const raw = field === "distance" ? commitTwips(LINE_DISTANCE) : Number(lineNumbersSlice.get(scope)[field]);
    if (!Number.isFinite(raw)) return;
    const value = raw as number;
    // The engine refuses out-of-domain values and leaves the section alone;
    // clamping here means the field cannot silently do nothing instead.
    const max = field === "distance" ? 31_680 : 32_767;
    const min = field === "countBy" ? 1 : 0;
    await writeLineNumbering({ [field]: Math.min(max, Math.max(min, Math.round(value))) } as Partial<LineNumberRule>);
  };

  const api: PageSetup & { openWatermark: (open?: boolean) => void } = {
    open: toggle,
    /** Re-label and re-bound every distance field for the unit now in force.
     *  Called by `measurement_units.mjs` when the preference changes, so a reader
     *  who switches units with Page setup open sees the fields convert rather than
     *  reading inches under a centimetre label. */
    reflectUnits,
    /** Fill the controls from the caret's section WITHOUT opening the dialog.
     *  The File page shows this panel as a PANE rather than raising a modal over
     *  itself, so it needs the half of `toggle` that reads the document — the
     *  same preparation every other File pane does (`file_pane.mjs`). Returns
     *  false when there is no section geometry to edit, exactly as `toggle`
     *  treats that case. */
    reflect,
    /** The palette's route to the popover. Clicking the trigger rather than
     *  opening directly keeps ONE path through the popover manager, so the
     *  light-dismiss contract and the `aria-expanded` state cannot diverge
     *  between the two ways in. */
    openLineNumbers: () => io.lineNumbersBtn?.click(),
    openWatermark: () => {},
    /** Line numbers and page setup are both document-scoped, so they enable and
     *  disable together with the rest of the document-scoped chrome. The
     *  watermark button is NOT here: it is declared in `LAYOUT_SURFACE`, and
     *  that sweep already owns its `disabled` state and the reason it carries
     *  while disabled. Two owners for one attribute is how a control ends up
     *  enabled with the wrong tooltip. */
    setEnabled(on: boolean) {
      reflectControl(io.pageSetupBtn, { disabled: !on }, scope);
      reflectControl(io.lineNumbersBtn, { disabled: !on }, scope);
    },
  };

  // ---- Watermark (`109` OO-006) -------------------------------------------
  // Word's "Printed Watermark": a form that is filled in and then committed, so
  // a MODAL like the page-geometry dialog above rather than a popover like line
  // numbers. The engine has painted `Section::watermark` since the layout half of
  // OO-006 (`misty-docs-layout/src/watermark.rs`) and nothing could ask for one.
  //
  // Two deliberate departures from Word, recorded here rather than left to be
  // discovered:
  //
  //   * it applies to the CARET'S SECTION, not to every section. Word's dialog
  //     is document-wide; the engine's watermark is a section property, and the
  //     honest surface for a section property is the one the rest of this module
  //     already presents (the dialog's own note says so). A document-wide apply
  //     wants its own "Apply to" control, which is a bigger change than this;
  //   * the picture half is offered as a DISABLED choice carrying its reason.
  //     A picture watermark needs a media id the document already holds and the
  //     host cannot register one (`insertImage` places a drawing in the flow and
  //     returns no id), so a live control would be a dead control. It is still
  //     what an imported picture watermark reads back as, and Apply round-trips
  //     it untouched, so opening this dialog can never silently rewrite one.

  // Diagonal/horizontal is exactly-one-of, so it is a real radio group (`109`
  // UX-021). It needs nothing from the rest of the dialog when chosen: Apply
  // reads it back.
  hooks.watermarkLayout = (layout, focus) => {
    watermarkSlice.set(scope, { layout });
    if (focus) el(`watermarkLayout:${layout}`)?.focus();
  };

  /** The watermark the dialog is currently showing, as the engine reported it.
   *  Kept because Apply has to write back the fields this form does NOT offer —
   *  bold, italic, and a picture's media/scale/washout. */
  let currentWatermark: WatermarkState | null = null;

  /** The section's watermark as the engine reports it, or null when the document
   *  has no sections at all. A section with no watermark comes back as
   *  `kind: "none"` carrying the defaults for a NEW one, so this form has no
   *  separate "new watermark" state that could drift from the engine's idea of
   *  one. */
  function watermarkState(): WatermarkState | null {
    const doc = io.getDoc();
    if (!doc) return null;
    const raw = doc.watermark(io.selectionNode());
    return raw === "null" ? null : (JSON.parse(raw) as WatermarkState | null);
  }

  /** Which kind the radios are set to. */
  function watermarkKind() {
    const kind = watermarkSlice.get(scope).kind;
    return WATERMARK_KINDS.includes(kind) ? kind : "none";
  }

  /** Which way the stamp runs. */
  function watermarkLayout() {
    return watermarkSlice.get(scope).layout || "diagonal";
  }

  /** Fills the Font list from the editor's own inventory, so a watermark cannot
   *  be given a face no other control here can name. The first entry is the
   *  document's default, which is what an absent `w:rFonts` resolves to. A face
   *  the inventory does not hold — an imported watermark's own — is added rather
   *  than dropped, for the reason the size list has the same rule below. */
  function paintWatermarkFonts(selected: string | null | undefined) {
    const names = io.fontInventory?.() ?? [];
    watermarkSlice.set(scope, {
      fonts: selected && !names.includes(selected) ? [selected, ...names] : names,
      font: selected ?? "",
    });
  }

  /** Paints every control from the engine's answer. False when there is no
   *  section to carry a watermark, which is what stops the dialog opening on a
   *  form that cannot be applied. */
  function reflectWatermark() {
    const state = watermarkState();
    if (!state) return false;
    currentWatermark = state;
    paintWatermarkFonts(state.font ?? "");
    // An imported watermark can carry any size at all, and a <select> silently
    // falls back to its first option for a value it does not hold — which would
    // read as "Auto" and turn a 37pt stamp into an auto-fitted one the moment
    // anybody pressed Apply. An off-list size joins the list instead.
    const wanted = state.sizeHalfPoints == null ? "" : String(state.sizeHalfPoints);
    const extraSizes = watermarkSlice.get(scope).extraSizes;
    const listed = WATERMARK_SIZES.some((points) => String(points * 2) === wanted) || extraSizes.some((option) => option.value === wanted);
    watermarkSlice.set(scope, {
      kind: state.kind ?? "",
      text: state.text ?? "",
      extraSizes: wanted && !listed ? [...extraSizes, { value: wanted, label: String((state.sizeHalfPoints as number) / 2) }] : extraSizes,
      size: wanted,
      // A picture watermark reports no colour at all, and `<input type=color>`
      // resolves anything it cannot parse to black — which would read as a black
      // stamp that nobody asked for.
      color: /^#[0-9a-f]{6}$/i.test(state.color ?? "") ? (state.color as string) : "#c0c0c0",
      semiTransparent: state.semiTransparent === true,
      layout: state.layout || "diagonal",
    });
    return true;
  }

  const watermarkModal = defineModal("watermark", {
    initialFocus: () => el(`watermarkKind:${watermarkSlice.get(scope).kind}`) ?? el("watermarkKind:none"),
    fallbackFocus: () => io.watermarkBtn,
    defaultAction: () => void applyWatermark(),
  }, scope);

  /** Opens the dialog on the engine's current answer, or closes it. */
  function toggleWatermark(open?: boolean) {
    const show = open ?? !watermarkModal.isOpen;
    if (show === watermarkModal.isOpen) return;
    if (show && !reflectWatermark()) return; // no section to carry one
    if (show) watermarkModal.open();
    else watermarkModal.close();
  }

  /** Writes the section's watermark. One undoable action, whichever branch. */
  async function applyWatermark() {
    const doc = io.getDoc();
    if (!doc || !currentWatermark) return;
    const kind = watermarkKind();
    const form = watermarkSlice.get(scope);
    // The engine refuses an empty stamp and leaves the section exactly as it
    // was, so Apply would look like a button that does nothing. Refuse out loud,
    // at the field, and keep the dialog open.
    //
    // The field is blanked first because `required` refuses only an EMPTY value:
    // whitespace passes it, so a field holding three spaces would have been
    // refused here in silence — the very defect this branch exists to avoid. The
    // message is then the browser's own, in the browser's language, and costs no
    // key of ours.
    if (kind === "text" && !form.text.trim()) {
      commit(() => watermarkSlice.set(scope, { text: "" }));
      el<HTMLInputElement>("watermarkText")?.reportValidity();
      return;
    }
    const payload =
      kind === "none"
        ? { section: currentWatermark.section, kind: "none" }
        : kind === "picture"
          ? // Round-tripped verbatim: none of a picture's fields is editable
            // here, so Apply must not invent values for them.
            { ...currentWatermark }
          : {
              section: currentWatermark.section,
              kind: "text",
              text: form.text.trim(),
              font: form.font || null,
              sizeHalfPoints: form.size ? Number(form.size) : null,
              color: form.color,
              // Not in Word's dialog, and not invented here either: an imported
              // watermark can be bold or italic, and dropping that on Apply
              // would be a silent rewrite of the document.
              bold: currentWatermark.bold === true,
              italic: currentWatermark.italic === true,
              layout: watermarkLayout(),
              semiTransparent: form.semiTransparent,
            };
    await io.runEdit(() => doc.setWatermark(JSON.stringify(payload)), { gate: true });
    watermarkModal.close();
  }

  hooks.watermarkKind = (kind) => {
    commit(() => watermarkSlice.set(scope, { kind }));
    // Choosing "Text watermark" is choosing to type one, so the caret goes
    // where the words go — the same courtesy the page-setup dialog's opening
    // intents pay.
    if (watermarkKind() === "text") el("watermarkText")?.focus();
  };

  hooks.watermarkClose = () => toggleWatermark(false);
  hooks.watermarkApply = () => void applyWatermark();

  // The ribbon button's own click is wired by `LAYOUT_SURFACE`, which is also
  // what gives the command its palette row; this is only the palette's and the
  // ribbon's shared way in.
  api.openWatermark = (open = true) => toggleWatermark(open);
  return api;
}
