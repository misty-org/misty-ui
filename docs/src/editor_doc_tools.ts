// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Formatting marks, measurement units, access chrome, document protection, and
// Compare documents. Moved out of `main.js` unchanged (docs/177); it reaches
// the rest of the editor only through the context `ed`.
import { open, beginVersionDiff, defaultDiffSlice, decimalSeparatorForLanguage, defaultMeasurementUnit, formatMeasurement, measurementUnits, parseMeasurement } from "../pkg/misty_docs_wasm";
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { bindComparePanel, buildRedline, comparableBytes } from "./compare_documents";
import type { CompareAnchor, RedlineEngine, RedlineRequest, RedlineView } from "./compare_documents";
import { mutationBlockedMessage } from "./edit_errors";
import { registerModal } from "./modal";
import { activeLocale, t } from "./i18n";
import { createFormattingMarks } from "./formatting_marks";
import { createMeasurementUnits } from "./measurement_units";
import { createDocumentProtection } from "./document_protection";
import { bindRadioGroup } from "./radio_group";
import { createAccessChrome } from "./access_chrome";
import type { AccessChromeIo } from "./access_chrome";
import { revealOnSettings } from "./surface_reveal";
import type { SettingsSurface } from "./surface_reveal";
import { createWordCount } from "./word_count";
import { elementOf, type DocsScope } from "./scope";

export interface EditorDocToolsPosition {
  node: string;
  offset: number;
}

export interface EditorDocToolsSelection {
  anchor: EditorDocToolsPosition;
  focus: EditorDocToolsPosition;
}

export interface EditorDocToolsEd {
  scope: DocsScope;
  doc: WasmDocument | null;
  selection: EditorDocToolsSelection | null;
  pageWindow: { first: number; last: number };
  pagesEl: HTMLElement;
  SETTINGS_SURFACE: SettingsSurface;
  SESSION: {
    grant: ReturnType<AccessChromeIo["getGrant"]>;
    refusalFor(command: string): string;
  };
  collab: ReturnType<AccessChromeIo["getTransport"]>;
  HOST_CAPS: Set<string>;
  readOnlyReason: string;
  currentSourceFormat: string;
  pageSetup: { reflectUnits?(): void };
  versionHistory: { closePreview(): Promise<void> };
  setStatus(text: string, kind?: string): void;
  repaintPage(index: number): void;
  runEdit(thunk: () => EditResult, options?: { gate?: boolean }): Promise<boolean>;
  updateToolbar(): void;
  drawSelection(): void;
  scrollModelRectIntoView(rect: unknown, block?: string): boolean;
  selectionModelRect(): unknown;
  paintOverlayLayer(): void;
  showVersionPreview(view: RedlineView | null, opts?: { markup?: boolean; reason?: string }): Promise<void>;
  blockMutationInViewing(): boolean;
  applyEditResult(res: EditResult): Promise<unknown>;
  setShowingChanges(on: boolean): Promise<unknown>;
  scheduleReviewMarginRender(): void;
}

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createDocTools(ed: EditorDocToolsEd) {
  // ---- Four engine capabilities that had no control at all --------------------
  // Each of these was reachable from the engine in one call and from the product in
  // none (`SKILL` §9 rule 4). What stays here is the editor state they need; every
  // decision — the competitor shape, the labels, the refusals, the command rows —
  // lives with its own control.
  //
  // `repaint` for the marks is the page WINDOW, not the document: turning marks on
  // is a repaint and never a repagination, so re-rastering what is on screen is the
  // whole of the chrome's duty and it is O(window) rather than O(document).
  const formattingMarks = createFormattingMarks({
    getDoc: () => ed.doc,
    repaint: () => {
      for (let i = ed.pageWindow.first; i <= ed.pageWindow.last; i++) ed.repaintPage(i);
    },
    setStatus: ed.setStatus,
  });
  const measurement = createMeasurementUnits({
    engine: {
      measurementUnits,
      defaultMeasurementUnit,
      decimalSeparatorForLanguage,
      parseMeasurement,
      formatMeasurement,
    },
    select: elementOf<HTMLSelectElement>(ed.scope, "measurementUnitSelect"),
    locale: () => activeLocale(),
    // The browser's tag, because it carries a REGION: the first-run default is
    // inches only for the US and Canada, and the UI locale is a language choice
    // that is usually just "en".
    region: () => navigator.language || activeLocale(),
    onChanged: () => ed.pageSetup.reflectUnits!(),
    setStatus: ed.setStatus,
    openChooser: () => {
      revealOnSettings(ed.SETTINGS_SURFACE, elementOf(ed.scope, "measurementUnitSelect"), {
        group: ".settings-row",
      });
    },
  });
  /** "Who may do what", in one handle — `access_chrome.mjs`, which composes the
   *  rights dialog and the persistent access indicator over the same four
   *  authorities. One call here rather than two modules wired separately, because a
   *  permission resolved at two call sites is a permission two call sites can
   *  disagree about. Constructed after `documentProtection` because it reads that
   *  module's state, which is the DOCUMENT's own authority. */
  const accessChrome = createAccessChrome({
    getDoc: () => ed.doc,
    getTransport: () => ed.collab,
    getGrant: () => ed.SESSION.grant,
    getProtection: () => documentProtection.state(),
    getCapabilities: () => ed.HOST_CAPS,
    getReadOnlyReason: () => ed.readOnlyReason,
    registerModal,
    fallbackFocus: () => ed.pagesEl,
    setStatus: ed.setStatus,
    t: (key, values) => t(key, values),
  });
  const documentProtection = createDocumentProtection({
    getDoc: () => ed.doc,
    runEdit: ed.runEdit,
    registerModal,
    fallbackFocus: () => ed.pagesEl,
    bindRadioGroup,
    setStatus: ed.setStatus,
    participantRefusal: () => ed.SESSION.refusalFor("review.restrictEditing"),
    onChanged: () => ed.updateToolbar(),
  });
  // Review ▸ Compare's seams (ADR-061, ADR-065), inline because this module has no
  // mount seam (`109` HF-085); `landed` is also the capability test for "Keep".
  const yieldFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  const redlineOf = (io: RedlineRequest) => buildRedline({ ...io, engine: { begin: beginVersionDiff, slice: defaultDiffSlice, open } as unknown as RedlineEngine<WasmDocument & RedlineView>, yieldToHost: yieldFrame });
  /** Takes the reader to one change on a redline (ADR-065): the selection and the scroll, focus left on the control they stepped with. */
  const showChange = (a: CompareAnchor) => { ed.selection = { anchor: { node: a.node, offset: Number(a.start) || 0 }, focus: { node: a.node, offset: Number(a.end) || Number(a.start) || 0 } }; ed.drawSelection(); if (ed.scrollModelRectIntoView(ed.selectionModelRect(), "center")) ed.paintOverlayLayer(); };
  const comparePanel = bindComparePanel({ doc: () => ed.doc, currentBytes: () => comparableBytes(ed.doc, ed.currentSourceFormat), redline: redlineOf, showView: (view) => (view ? ed.showVersionPreview(view, { markup: true, reason: t("compare.viewReadOnly") }) : ed.showVersionPreview(null)), beforeView: () => ed.versionHistory.closePreview(), yieldToHost: yieldFrame, setStatus: (text, kind) => ed.setStatus(text, kind), allowed: () => ed.HOST_CAPS.has("open"), refusedReason: t("capability.notGranted"), blockedReason: () => (ed.blockMutationInViewing() ? mutationBlockedMessage({ editingUnavailableReason: ed.readOnlyReason }) : ""), readOnlyReason: () => ed.readOnlyReason, landed: async (res) => { await ed.applyEditResult(res); await ed.setShowingChanges(true); ed.scheduleReviewMarginRender(); }, navigate: showChange });

  // The band's structural controls, declared in `table_band.mjs` (`109` UX-005).
  // Its Select handler used to be a second copy of `selectTableContext`.
  // Word count (HF-051): the dialog and the status bar's "x of y words".
  // The band button opens a dialog, so it takes focus before the shared surface
  // handler runs (see page_borders.mjs): otherwise Escape returns to the editor.
  elementOf(ed.scope, "reviewWordCountBtn")?.addEventListener(
    "click",
    (event) => (event.currentTarget as HTMLElement).focus({ preventScroll: true }),
    { capture: true },
  );
  const wordCount = createWordCount({
    getDoc: () => ed.doc,
    getSelection: () => ed.selection,
    fallbackFocus: () => ed.pagesEl,
    setStatus: (text, kind) => ed.setStatus(text, kind),
  });
  return {
    accessChrome, comparePanel, documentProtection, formattingMarks, measurement, redlineOf,
    showChange, wordCount,
  };
}
