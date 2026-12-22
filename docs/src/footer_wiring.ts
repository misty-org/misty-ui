// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { pageTotalLabel } from "./background_measure";
import type { buildPageBand } from "./page_scroll";
import { createStatusChannel } from "./status_channel";
import { countLabels, pageIndicator, readerPosition } from "./status_counts";
import { installStatusLineTitle } from "./status_line";
import { reflectDocumentCounts } from "./word_count";
import { currentScope, defineSlice, elementOf, type DocsScope } from "./scope";

/** The status bar's characters and paragraphs cells (`ui/WordCountStatus.tsx`) and its page indicator
 *  (`ui/Footer.tsx`), from the footer's sweep: their text, the characters cell's tooltip, and whether the page
 *  indicator shows. Null until a document's count is in, when they say "0 characters", "0 paragraphs" and
 *  "Page 1 of 1". */
export const footerCountsSlice = defineSlice("footerCounts", () => ({
  characters: null as string | null,
  charactersTitle: null as string | null,
  paragraphs: null as string | null,
  pages: null as string | null,
  pagesShown: false,
}));

/** The status bar's page indicator ("Page 3 of 12"), for every writer of it: the footer's sweep and the page in
 *  view as the reader scrolls. */
export function reflectPageIndicator(text: string, scope: DocsScope = currentScope()): void {
  footerCountsSlice.set(scope, { pages: text });
}

export interface FooterWiringEd {
  readonly doc: WasmDocument | null;
  readonly selection: { focus: { node: string; offset: number } } | null;
  readonly pages: readonly { hTwip: number }[];
  readonly pageBandModel: ReturnType<typeof buildPageBand> | null;
  readonly reflowView: { isOn(): boolean };
  readonly pagesPanelView: { reflect(pageNumber: number): void };
}

export function installFooterWiring(ed: FooterWiringEd) {
  const scope = currentScope();
  const statusEl = elementOf<HTMLElement>(scope, "status")!;
  // Every channel a status message can reach a person through, wired once (`109`
  // UX-017). The regions and the toast are body-level, outside the footer half
  // that `display: none` takes away below 620px — see the comment beside them in
  // editor.html for the measurement that forced the move.
  const statusChannel = createStatusChannel({
    scope,
    statusLine: statusEl,
  });
  const zoomEl = elementOf<HTMLInputElement>(scope, "zoom")!;
  // The two zoom steppers are looked up where they are USED, below: one reader
  // each, and a name in the widest scope in the product for it.

  /** Refreshes the footer word / paragraph / page counts from the engine. */
  function updateStats() {
    const doc = ed.doc;
    if (!doc) {
      reflectDocumentCounts(null, scope);
      return;
    }
    const s = doc.documentStats();
    const labels = countLabels({
      words: s.words,
      characters: s.charactersWithSpaces,
      charactersNoSpaces: s.characters,
      paragraphs: s.paragraphs,
    });
    s.free();
    footerCountsSlice.set(scope, { characters: labels.characters, charactersTitle: labels.charactersTitle, paragraphs: labels.paragraphs });
    reflectDocumentCounts({ words: labels.words, title: labels.allTitle }, scope);
    footerCountsSlice.set(scope, { pagesShown: true });
    updatePageNumber();
  }

  /** Cheap current-page update (caret's page / total), for caret moves. */
  function updatePageNumber() {
    const doc = ed.doc;
    const pages = ed.pages;
    const selection = ed.selection;
    if (!doc || !pages.length) return;
    const flat = selection ? doc.caretRect(selection.focus.node, selection.focus.offset) : [];
    const cur = flat.length ? flat[0] : 1;
    const total = pageTotalLabel(pages.length, doc.estimatedPageCount, doc.pageCountIsExact);
    reflectPageIndicator(pageIndicator(cur, total, ed.reflowView.isOn() ? readerPosition(flat, ed.pageBandModel, pages) : null), scope);
    ed.pagesPanelView.reflect(cur);
  }

  return { statusEl, statusChannel, zoomEl, updateStats, updatePageNumber };
}

export function installFooterStatusLine(_find?: (id: string) => HTMLElement | null) {
  return installStatusLineTitle(elementOf<HTMLElement>(currentScope(), "status"));
}
