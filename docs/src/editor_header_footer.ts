// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Header and footer editing: entering and leaving a running band, its markers
// and context, notes, and the page-setup gate. Moved out of `main.js` unchanged
// (docs/177); it reaches the rest of the editor only through the context `ed`.
import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { runWrapPlan, wrapAvailability, wrapPlan } from "./object_arrange";
import { list, t } from "./i18n";
import { closePopover, definePopover } from "./popover_manager";
import {
  BAND_COMMANDS, PAGE_NUMBER_POSITIONS, bandCommandLabel, bandCommandReason, bandLabel, parseLinkState,
} from "./header_footer_commands";
import { PAGE_OF_TOTAL, splitPageOfTotal } from "./header_footer_commands";
import { setRootClass } from "./root_state";
import { reflectControl } from "./control_state";
import { defineLocal, defineSlice, elementOf } from "./scope";
import type { DocsScope } from "./scope";

export interface HeaderFooterPage {
  pageNumber: number;
  wrap?: HTMLElement | null;
  wTwip: number;
  hTwip: number;
}

export type HeaderFooterContextPage = { pageNumber?: number | null } | null | undefined;

export interface HeaderFooterSelectionPoint {
  node: string;
  offset: number;
}

export interface HeaderFooterVariants {
  firstPage?: boolean;
  evenOdd?: boolean;
}

/** One page's open-band paint: the dashed boundary with its label, and the veil over the inactive layer, drawn
 *  into the page's own wrap. */
export interface RunningBandPaint {
  host: HTMLElement;
  footer: boolean;
  height: number;
  label: string;
  veilTop: number;
  veilBottom: number;
}

/** The marker over a margin band, where it is and what it says. */
export interface RunningMarkerView {
  host: HTMLElement;
  band: string;
  text: string;
  name: string;
}

/** The open band's bar and Options menu, as the engine last answered for the band and page. `link` is null until
 *  the bar is first reflected, when the controls show their markup defaults. */
export interface RunningBandBarView {
  host: HTMLElement | null;
  shown: boolean;
  footer: boolean;
  top: string;
  bottom: string;
  link: { checked: boolean; disabled: boolean; title: string } | null;
  firstPage: boolean;
  oddEven: boolean;
  removeBand: string;
  removeReason: string;
}

/** The contextual Header & Footer tab's switches and its two band-specific controls, null until first reflected. */
export interface HeaderFooterTabView {
  band: string;
  linked: boolean;
  linkReason: string;
  removeReason: string;
  firstPage: boolean;
  evenOdd: boolean;
}

/** What the header and footer chrome renders: the marker, the bands' paint, the band bar and the contextual tab. */
export const runningBandSlice = defineSlice("runningBand", () => ({
  marker: null as RunningMarkerView | null,
  markerShown: false,
  bands: [] as readonly RunningBandPaint[],
  bar: {
    host: null,
    shown: false,
    footer: false,
    top: "auto",
    bottom: "auto",
    link: null,
    firstPage: false,
    oddEven: false,
    removeBand: "header",
    removeReason: "",
  } as RunningBandBarView,
  tab: null as HeaderFooterTabView | null,
}));

/** The handlers the header and footer chrome's components reach, installed by `createHeaderFooter`. */
export const headerFooterHooks = defineLocal("headerFooterHooks", () => ({
  marker: () => {},
  link: (_checked: boolean) => {},
  firstPage: () => {},
  close: () => {},
  choose: (_item: string, _align?: string) => {},
  tab: (_control: string) => {},
  pageNumber: (_index: number) => {},
}));

/** The rows of the Header & Footer tab's Page number menu, in order. */
export const HF_PAGE_NUMBER_ROWS: readonly { command: string; labelKey: string }[] = Object.freeze([
  ...PAGE_NUMBER_POSITIONS.map((row) => ({ command: row.command, labelKey: row.labelKey })),
  { command: PAGE_OF_TOTAL.command, labelKey: PAGE_OF_TOTAL.labelKey },
  { command: "insert.field.page", labelKey: "pageNumber.atCursor" },
]);

export interface EditorHeaderFooterEd {
  readonly scope: DocsScope;
  readonly ribbonTabs: readonly HTMLButtonElement[];
  doc: WasmDocument | null;
  runningEditBand: string | null;
  runningEditPage: number | null;
  pages: HeaderFooterPage[];
  pagesEl: HTMLElement;
  viewportEl: HTMLElement;
  reviewMode: string;
  selection: { anchor: HeaderFooterSelectionPoint; focus: HeaderFooterSelectionPoint } | null;
  objectSelection: { mode: string; canDelete?: boolean; ref: { root: string }; node: string } | null;
  tableRange: { clear(): void };
  headerFooterSettings?: {
    variantState?(page: HeaderFooterPage | null): HeaderFooterVariants;
    toggleVariant?(variant: string): unknown;
    open?(fromBand?: boolean): unknown;
  } | null;
  headerFooterBand: unknown;
  pointToTwip(page: HeaderFooterPage, event: MouseEvent): { x: number; y: number };
  blockMutationInViewing(): boolean;
  setStatus(message: string, kind?: string): void;
  applyEditResult(result: EditResult): Promise<unknown> | unknown;
  drawSelection(): void;
  updateToolbar(): void;
  focusEditorSurface(): void;
  materializedPages(): Iterable<HeaderFooterPage>;
  scaleOf(page: HeaderFooterPage): { sx: number; sy: number };
  breakTypingSession(): void;
  arrangeState(): {
    read: Parameters<typeof wrapAvailability>[0];
    wrap: Parameters<typeof wrapPlan>[2];
    root: Parameters<typeof runWrapPlan>[1];
  } | null;
  runEdit(edit: () => unknown, opts?: { gate?: boolean; keepView?: boolean }): Promise<boolean>;
  insideGroupSelection(): boolean;
  clearObjectStatus(): void;
  selectRibbonTab?(tab: string): void;
  insertFieldAtCaret(kind: string): unknown;
  openFieldDialog(): void;
  insertImageFromFile(): void;
}

/** Installs this domain on the editor context `ed` (docs/177) and returns what the rest
 *  of the editor calls. Runs once, from `main.js`, at the point this code used to sit. */
export function createHeaderFooter(ed: EditorHeaderFooterEd) {
  // ---- Header / footer editing -----------------------------------------------

  /** One viewport-driven projection update per animation frame. */
  let runningContextScrollFrame = 0;

  // ---- Header / footer markers -------------------------------------------------
  // LibreOffice Writer raises a marker with a `+` button when the pointer is in the
  // top or bottom margin, and that is the affordance adopted in docs/85 §8d. Word
  // and Docs rely on a bare double-click, which is invisible to anyone who has not
  // been told about it — and an ABSENT header has nothing to double-click on, so
  // the capability is unreachable without knowing the command exists. This is the
  // same one-surface-only reachability failure the command-surface audit kept
  // finding, so it is worth the small piece of chrome.
  const scope = ed.scope;
  let runningMarkerBand: string | null = null;
  const marker = () => runningBandSlice.get(scope);

  /** ONE page's running-content context: its top/bottom margin bands in page-local
   *  twips, which section (1-based, of how many) the page belongs to, and whether
   *  each band is inherited from the previous section ("Same as Previous").
   *
   *  Asked of the engine PER PAGE. This used to read `pageSetup()` — the FIRST
   *  section's geometry — so on a document whose later section changes orientation
   *  or margins (the reported case: page 5 turns landscape) every page of that
   *  section drew its header boundary at the wrong height, and nothing on screen
   *  could say which section's header was open. */
  function runningBandsOf(page: HeaderFooterPage | null | undefined) {
    if (!ed.doc || !page) return null;
    let bands: {
      headerTwips: number;
      footerTwips: number;
      section: number;
      sectionCount: number;
      headerLinked?: boolean;
      footerLinked?: boolean;
    } | null;
    try {
      bands = JSON.parse(ed.doc.runningBands(page.pageNumber));
    } catch {
      return null;
    }
    if (!bands) return null;
    return {
      top: bands.headerTwips,
      bottom: bands.footerTwips,
      section: bands.section,
      sectionCount: bands.sectionCount,
      headerLinked: bands.headerLinked === true,
      footerLinked: bands.footerLinked === true,
    };
  }

  function hideRunningMarker() {
    if (!marker().marker) return;
    runningBandSlice.set(scope, { markerShown: false });
    runningMarkerBand = null;
  }

  /** Shows the marker over `band` on `page`, creating the element on first use. */
  function showRunningMarker(page: HeaderFooterPage, band: string) {
    if (runningMarkerBand === band && marker().marker && marker().markerShown) return;
    const host = page.wrap ?? marker().marker?.host ?? null;
    runningMarkerBand = band;
    const text = band === "header" ? t("runningBand.addHeader") : t("runningBand.addFooter");
    const name = band === "header" ? t("runningBand.editHeader") : t("runningBand.editFooter");
    if (!host) return;
    runningBandSlice.set(scope, { marker: { host, band, text, name }, markerShown: true });
  }

  function pressRunningMarker() {
    const target = runningMarkerBand;
    hideRunningMarker();
    if (target) editRunningContent(target);
  }

  /** Which margin band a page-local y falls in, or `null` for the body. The one
   *  place the band geometry is interpreted, so the marker, the double-click and
   *  the context all agree on where the header is. */
  function runningBandAt(page: HeaderFooterPage | null | undefined, yTwip: number) {
    if (!ed.doc || !page) return null;
    // Asked of the engine, which owns page geometry. Deriving it here from the
    // DOCUMENT's page setup was wrong the moment a document had two sections with
    // different margins: the host and the engine then disagreed about where a
    // page's header ends, and the same click meant two different things.
    return ed.doc.bandAt(page.pageNumber, 0, yTwip) || null;
  }

  /** Decides whether the pointer is in a margin band and shows/hides the marker.
   *  Suppressed while already editing running content — the context is open, so
   *  the marker would only be an invitation to do what is already happening. */
  function updateRunningMarker(page: HeaderFooterPage | null | undefined, event: MouseEvent) {
    // Moving onto the marker itself must not dismiss it: the pointer is then over
    // the button rather than a page, so `pageFromEvent` finds nothing and the
    // naive read of that is "left the band". Hovering an affordance cannot be the
    // thing that destroys it.
    const runningMarkerEl = elementOf(scope, "runningMarker");
    if (runningMarkerEl && event?.target && runningMarkerEl.contains(event.target as Node)) return;
    if (!ed.doc || ed.runningEditBand || !page) {
      hideRunningMarker();
      return;
    }
    // `bandAt` alone answers this. Asking `runningBands` first — a second engine
    // call and a JSON parse, per pointer move — only proved the page had margins.
    const { y } = ed.pointToTwip(page, event);
    const band = runningBandAt(page, y);
    if (band) showRunningMarker(page, band);
    else hideRunningMarker();
  }

  /** The page every running-content command acts on: the page whose band is open
   *  while editing one, otherwise the page in view. Stays here rather than moving
   *  with the variant toggles, because it reads `runningEditPage` and `pages` — the
   *  application's own state — and is handed to the module as `io.runningPage`. */
  function runningEditPageOrView() {
    if (ed.runningEditPage) {
      return ed.pages.find((page) => page.pageNumber === ed.runningEditPage) ?? pageInView();
    }
    return pageInView();
  }

  /** Whether a section-property change is forbidden right now, having already said
   *  why. The two review gates every page-setup edit shares, in one place: the
   *  modules that own those surfaces take this as `io.blockedFromMutating` rather
   *  than each carrying its own copy of the review policy. */
  function blockedFromPageSetup() {
    if (ed.blockMutationInViewing()) return true;
    if (ed.reviewMode === "suggesting") {
      ed.setStatus("Page-setup changes cannot be tracked yet; switch to Editing", "error");
      return true;
    }
    return false;
  }

  /** Inserts a footnote or endnote at the caret and puts the caret IN the new
   *  note's body, which is where Word and Docs both leave it.
   *
   *  The engine ops existed but nothing called them, precisely because a note body
   *  could not be typed into: inserting one would have created a note the user
   *  could not fill in. That is fixed — a note body is an ordinary block surface
   *  now — so the command can finally ship. */
  async function insertNote(kind: string) {
    if (!ed.doc || !ed.selection) return;
    if (ed.blockMutationInViewing()) return;
    if (ed.reviewMode === "suggesting") {
      ed.setStatus(`Inserting a ${kind} cannot be tracked yet; switch to Editing`, "error");
      return;
    }
    let result: EditResult;
    try {
      result =
        kind === "footnote"
          ? ed.doc.insertFootnote(ed.selection.focus.node, ed.selection.focus.offset)
          : ed.doc.insertEndnote(ed.selection.focus.node, ed.selection.focus.offset);
    } catch (err) {
      ed.setStatus(`Could not insert the ${kind}: ${(err as Error).message ?? err}`, "error");
      return;
    }
    const node = result.node;
    const offset = result.offset;
    await ed.applyEditResult(result);
    // `applyEditResult` already left the caret on the note's first paragraph; make
    // that explicit and tell the user where they now are.
    ed.selection = { anchor: { node, offset }, focus: { node, offset } };
    ed.drawSelection();
    ed.updateToolbar();
    ed.setStatus(`${kind === "footnote" ? "Footnote" : "Endnote"} added — type the note text`);
    ed.focusEditorSurface();
  }

  /** Creates an empty header or footer **for the section `page` belongs to** and
   *  enters it. Gated like any other mutation: refused read-only in Viewing, and
   *  blocked in Suggesting because adding running content has no tracked-change
   *  representation. */
  async function createRunningContent(band: string, page: HeaderFooterPage | null = pageInView()) {
    if (!ed.doc || !page) return;
    if (ed.blockMutationInViewing()) return;
    if (ed.reviewMode === "suggesting") {
      ed.setStatus(`Adding a ${band} cannot be tracked yet; switch to Editing`, "error");
      return;
    }
    // The context is known BEFORE the edit — the user asked for this page's band —
    // and the edit needs it: applying an edit places and scrolls to its caret, and
    // a caret in running content has a placement on every page. Entering
    // afterwards meant that scroll resolved without a context and landed on the
    // last page's copy, throwing the user to the end of the document.
    const previous = { band: ed.runningEditBand, page: ed.runningEditPage };
    setRunningContext(band, page);
    let result: EditResult;
    try {
      result = ed.doc.createRunningContent(band, page.pageNumber);
    } catch (err) {
      if (previous.band) setRunningContext(previous.band, { pageNumber: previous.page });
      else exitRunningEdit();
      ed.setStatus(`Could not add a ${band}: ${(err as Error).message ?? err}`, "error");
      return;
    }
    const node = result.node;
    const offset = result.offset;
    await ed.applyEditResult(result);
    // The new body is now laid out, so its paragraph has geometry to put a caret
    // on; entering after the render is what makes the caret visible.
    enterRunningEdit(band, node, offset, page);
  }

  /** Finds a caret position inside a page's header or footer by walking the band
   *  inward from the page edge until the engine answers.
   *
   *  `runningHitTest` resolves only points actually inside placed running content,
   *  and the band's height depends on the document's own margins, so a fixed probe
   *  point would miss. Walking in from the edge finds the first line whatever the
   *  geometry, and stops well before the body's content area so a document with no
   *  running content answers nothing rather than capturing a body line. */
  function probeRunningBand(page: HeaderFooterPage, band: string) {
    if (!ed.doc) return null;
    const x = Math.round(page.wTwip / 2);
    // A generous fraction of the page, which covers ordinary and large margins
    // without reaching the middle of the sheet.
    const span = Math.round(page.hTwip * 0.2);
    const STEP = 40; // ~0.7mm; fine enough to land inside a single line box
    for (let d = 0; d <= span; d += STEP) {
      const y = band === "header" ? d : page.hTwip - d;
      const hit = ed.doc.runningHitTest(page.pageNumber, x, y);
      if (!hit) continue;
      const found = { band: hit.band, node: hit.node, offset: hit.offset };
      hit.free?.();
      if (found.band === band) return found;
    }
    return null;
  }

  /** Enters header/footer editing at `position`, an ordinary caret position that
   *  happens to live in running content. */
  function enterRunningEdit(band: string, node: string, offset: number, page: HeaderFooterContextPage) {
    setRunningContext(band, page);
    ed.objectSelection = null;
    ed.tableRange.clear();
    ed.selection = { anchor: { node, offset }, focus: { node, offset } };
    ed.pagesEl.dataset.runningEdit = band;
    setRootClass("body", "running-edit", true);
    hideRunningMarker();
    showBandTab();
    drawRunningBands(band);
    ed.setStatus(band === "header" ? t("runningBand.editingHeader") : t("runningBand.editingFooter"));
    ed.focusEditorSurface();
    ed.drawSelection();
    ed.updateToolbar();
  }

  /** Records which page's band is open, on the host AND in the engine.
   *
   *  Running content is ONE body drawn on every page, so a caret in it has a
   *  placement per page and "where is this caret" is unanswerable without naming
   *  one. The engine holds the context so every geometry answer uses it; keeping
   *  it only here is what put the caret on page 1's header while the user was
   *  editing page 3's and scrolled the view there. */
  function setRunningContext(band: string, page: HeaderFooterContextPage) {
    ed.runningEditBand = band;
    ed.runningEditPage = page?.pageNumber ?? ed.runningEditPage ?? 1;
    ed.pagesEl.dataset.runningEdit = band;
    ed.doc?.setEditContext(band, ed.runningEditPage);
  }

  /** Marks the band being edited on every page: a dashed boundary at the edge of
   *  the running area plus a small label, the way Word and LibreOffice show it.
   *
   *  This replaced dimming the canvas. The header is painted INTO the page raster,
   *  so dimming the page washed out the content being edited and greyed the whole
   *  sheet — the cue has to sit beside the band, not over it. */
  function drawRunningBands(band: string) {
    const paints: RunningBandPaint[] = [];
    for (const page of ed.materializedPages()) {
      // Per PAGE, because the band belongs to the page's own section: a document
      // that turns landscape at page 5 has different margins there, and one
      // document-level band height drew the boundary in the wrong place on every
      // page of that section.
      const bands = runningBandsOf(page);
      if (!bands) continue;
      const { sy } = ed.scaleOf(page);
      if (page.pageNumber === ed.runningEditPage) placeBandBar(page, band, bands, sy);
      // The INACTIVE layer, dimmed (docs/174 OL-08): Word and ONLYOFFICE both
      // grey the body while a header or footer is open, so which layer the
      // keystrokes reach is visible at a glance. A veil between the two bands,
      // over the raster, never in it — dimming the whole sheet is what washed
      // out the band being edited before (see `.running-band`'s comment).
      paints.push({
        host: page.wrap!,
        footer: band === "footer",
        height: Math.round((band === "header" ? bands.top : bands.bottom) * sy),
        label: bandLabel(band, bands),
        veilTop: Math.round(bands.top * sy),
        veilBottom: Math.round(bands.bottom * sy),
      });
    }
    runningBandSlice.set(scope, { bands: paints });
  }

  /* The band's label NAMES THE SECTION once a document has more than one, the
     way Word's does ("Header -Section 2-"), and says when the band is inherited
     ("Same as Previous"). Without it two pages showing different headers looked
     identical, so a user editing one section's header and seeing another
     section's pages not change had nothing on screen to explain why. The words
     are `bandLabel`'s, in `header_footer_commands.mjs`. */

  function clearRunningBands() {
    // The band BAR is not removed here: every repaint redraws the bands, and
    // removing the bar would blur the control the keyboard is on. It moves, and
    // it hides when the band closes (`exitRunningEdit`).
    runningBandSlice.set(scope, { bands: [] });
  }

  /** Leaves header/footer editing. The caret stays where it is rather than
   *  jumping: Word and Docs both leave the insertion point alone and simply end
   *  the context, and a caret that teleports on Esc loses the user's place. */
  function exitRunningEdit() {
    if (!ed.runningEditBand) return false;
    ed.runningEditBand = null;
    ed.runningEditPage = null;
    ed.doc?.setEditContext(undefined, undefined);
    delete ed.pagesEl.dataset.runningEdit;
    setRootClass("body", "running-edit", false);
    clearRunningBands();
    hideBandBar();
    hideBandTab();
    ed.setStatus("");
    ed.drawSelection();
    ed.updateToolbar();
    return true;
  }

  /** The page the user is looking at: the one covering the middle of the viewport,
   *  or the nearest page when the midpoint is in a sheet gap. Entering a header
   *  from the ribbon or the palette must act on THAT page — `pages[0]` sent the
   *  caret to page one and scrolled the view off whatever the user was working on. */
  function pageInView(): HeaderFooterPage | null {
    if (!ed.pages.length) return null;
    const viewport = ed.viewportEl;
    if (!viewport) return ed.pages[0];
    const middle = viewport.getBoundingClientRect().top + viewport.clientHeight / 2;
    let nearest = ed.pages[0];
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const page of ed.materializedPages()) {
      const rect = page.wrap!.getBoundingClientRect();
      if (rect.top <= middle && rect.bottom >= middle) return page;
      const distance = rect.bottom < middle ? middle - rect.bottom : rect.top - middle;
      if (distance < nearestDistance) {
        nearest = page;
        nearestDistance = distance;
      }
    }
    return nearest;
  }

  /** Re-project a repeated running-content caret onto the page now in view.
   *
   * The selection's model node/offset and owning story do not change. Only the
   * page copy used for geometry changes, through the engine's edit-context API.
   * Throttling to one animation frame keeps wheel/touch scrolling bounded and
   * prevents overlay churn for every raw scroll event. */
  function syncRunningContextToViewport() {
    runningContextScrollFrame = 0;
    if (!ed.runningEditBand || !ed.selection) return;
    const visiblePage = pageInView();
    if (!visiblePage || visiblePage.pageNumber === ed.runningEditPage) return;
    // Different-first/even/odd sections can put a different running story on the
    // visible page. Ask the engine whether the current model focus is actually
    // placed there before changing projection; scrolling must never retarget the
    // selection into an unrelated header/footer body.
    let projected: ArrayLike<number> = [];
    try {
      ed.doc!.setEditContext(ed.runningEditBand, visiblePage.pageNumber);
      projected = ed.doc!.caretRect(ed.selection.focus.node, ed.selection.focus.offset);
    } catch {
      return;
    } finally {
      ed.doc!.setEditContext(ed.runningEditBand, ed.runningEditPage);
    }
    if (projected.length < 5 || projected[0] !== visiblePage.pageNumber) return;
    ed.breakTypingSession();
    setRunningContext(ed.runningEditBand, visiblePage);
    ed.drawSelection();
  }

  ed.viewportEl.addEventListener(
    "scroll",
    () => {
      if (!ed.runningEditBand || runningContextScrollFrame) return;
      runningContextScrollFrame = requestAnimationFrame(syncRunningContextToViewport);
    },
    { passive: true },
  );

  /** Puts the caret in a page's header or footer, entering the context. Used by
   *  the double-click in the band and by the Insert menu / palette commands —
   *  a double-click alone is invisible to anyone who has not been told about it,
   *  and an ABSENT header has nothing to double-click on (docs/85 §8d). */
  function editRunningContent(band: string, page: HeaderFooterPage | null = pageInView()) {
    if (!ed.doc || !page) return;
    const hit = probeRunningBand(page, band);
    if (hit) {
      enterRunningEdit(hit.band, hit.node, hit.offset, page);
      return;
    }
    // Geometry can miss an existing story when its content is outside the
    // narrow probe band. Resolve the model's existing body before considering
    // creation; creating here would relink the section and orphan the real
    // header/footer. Asked about THIS page, so the body is the one this page
    // shows — resolving it document-wide sent the edit into the first section's
    // header while the user was looking at a later, differently-oriented one.
    const existing = ed.doc.runningContentCaret?.(band, page.pageNumber);
    if (existing) {
      const position = { node: existing.node, offset: existing.offset };
      existing.free?.();
      enterRunningEdit(band, position.node, position.offset, page);
      return;
    }
    // Nothing placed in that band: make one. Word and Docs both create the
    // header the moment you ask to edit a document that has none, rather than
    // refusing — the ask IS the intent. One undoable action creates the body and
    // links the section to it, and the caret it returns is the new body's first
    // (empty) paragraph.
    void createRunningContent(band, page);
  }

  /** Changes a floating object's text-wrap mode (docs/85 §5.3), as one undoable op.
   *  Blocked fail-closed in Suggesting/Viewing mode by `runEdit`'s gate. */
  function setObjectWrap(mode: Parameters<typeof wrapPlan>[0]) {
    const state = ed.arrangeState();
    if (!state || !wrapAvailability(state.read).available) return;
    const plan = wrapPlan(mode, state.read, state.wrap);
    // An empty plan means the object is already in that mode: a chip that
    // re-asserts the current choice must not fill the undo stack.
    if (plan.length === 0) return;
    // ONE engine action (`docs/109` OL-04): as two calls only the second
    // result's pages were repainted and the text did not reflow.
    ed.runEdit(() => runWrapPlan(ed.doc!, state.root, plan), { gate: true });
  }

  /** Deletes the selected object as one undoable action (docs/85 §4). Mirrors the
   *  wrap op's apply path: `runEdit(..., { gate:true })` is the single fail-closed
   *  gate (read-only in Viewing, untracked-blocked in Suggesting). The object
   *  selection is dropped inside the thunk — which `runEdit` only runs once the gate
   *  passes — so `applyEditResult` repaints with the plain text caret the
   *  `EditResult` points at (the object's former surrounding-text anchor). */
  function deleteSelectedObject() {
    if (!ed.objectSelection || ed.objectSelection.mode !== "selected" || !ed.objectSelection.canDelete) return;
    const root = ed.objectSelection.ref.root;
    // A member of a group is deleted ALONE, as in Word; sending it to the root
    // deleted everything grouped with it (HF-214).
    const member = ed.insideGroupSelection() ? ed.objectSelection.node : null;
    ed.runEdit(
      () => {
        const res = member ? ed.doc!.deleteGroupMember(member) : ed.doc!.deleteObject(root);
        ed.objectSelection = null;
        ed.clearObjectStatus();
        return res;
      },
      { gate: true },
    );
  }


  // ---- The open band's own chrome, and the band commands (HF-192, RM-23) ------
  // Google Docs' shape: while a header or footer is open, the band carries a
  // small bar of its own — here Link to previous, Different first page, an
  // Options menu (odd/even pages, the page-number positions, the settings
  // dialog, Remove) and Close. ONLYOFFICE puts the same controls on a contextual
  // Header & Footer tab (`view/HeaderFooterTab.js` L63-87); this chrome has no
  // contextual tab to spend and the ribbon must fit 1280px, so the controls go
  // where the band is, which is also where Word's and Docs' users look.
  //
  // ONE element, moved to the open page's sheet on every redraw rather than
  // rebuilt: rebuilding it would blur a control the keyboard is on every time an
  // edit repaints the page. Every command it runs is also an Insert-menu row and
  // a palette row (`surfaceRows`), so none is reachable from the bar only.
  const bar = () => runningBandSlice.get(scope).bar;
  const setBar = (patch: Partial<RunningBandBarView>) => runningBandSlice.set(scope, (state) => ({ bar: { ...state.bar, ...patch } }));
  /** The band the bar was last drawn for. */
  let barBand: string | null = null;

  const linkRow = (band: string) => BAND_COMMANDS.find((row) => row.band === band && row.action === "link");
  const removeRow = (band: string) => BAND_COMMANDS.find((row) => row.band === band && row.action === "remove");

  /** One band's Link to Previous state on `page`, from the engine. O(sections). */
  function linkState(band: string, page: HeaderFooterPage | null = runningEditPageOrView()) {
    if (!ed.doc || !page || typeof ed.doc.runningLinkState !== "function") return null;
    try {
      return parseLinkState(ed.doc.runningLinkState(band, page.pageNumber));
    } catch {
      return null;
    }
  }

  /** The families a copy could not carry, as one sentence, or null. */
  const LOSS_KEYS: Record<string, string> = {
    bookmark: "paste.loss.bookmark",
    comment: "paste.loss.comment",
    note: "paste.loss.note",
    fieldRange: "paste.loss.fieldRange",
    trackedMove: "paste.loss.trackedMove",
  };
  function copyLossMessage(kinds: readonly string[] | null | undefined) {
    const known = (Array.isArray(kinds) ? kinds : []).filter((key: string) => LOSS_KEYS[key]);
    if (!known.length) return null;
    return t("headerFooter.copyLoss", { items: list(known.map((key: string) => t(LOSS_KEYS[key]))) });
  }

  /** Links one band of the page in view to the previous section's, or gives the
   *  section its own copy (`setRunningLinked`). The copy keeps the page number
   *  and the pictures (`docs/129` §2), and the caret, if it was in the band,
   *  follows into the copy. Says what it did, and refuses out loud on the first
   *  section, which has nothing to link to. */
  async function setLinked(band: string, linked: boolean, page: HeaderFooterPage | null = runningEditPageOrView()) {
    if (!ed.doc || !page) return false;
    const state = linkState(band, page);
    const reason = bandCommandReason(linkRow(band)!, state);
    if (reason) {
      ed.setStatus(reason, "error");
      return false;
    }
    if (state!.linked === linked) return true;
    const focus = ed.selection?.focus;
    let loss: string | null = null;
    const applied = await ed.runEdit(
      () => {
        const result = ed.doc!.setRunningLinked(band, page.pageNumber, linked, focus?.node ?? "", focus?.offset ?? 0);
        loss = copyLossMessage(result.pasteLoss);
        return result;
      },
      { gate: true, keepView: true },
    );
    if (!applied) return false;
    if (ed.runningEditBand) drawRunningBands(ed.runningEditBand);
    const done =
      band === "header"
        ? linked ? t("headerFooter.headerLinked") : t("headerFooter.headerUnlinked")
        : linked ? t("headerFooter.footerLinked") : t("headerFooter.footerUnlinked");
    ed.setStatus(loss ? `${done} ${loss}` : done);
    return true;
  }

  /** Flips one band's Link to Previous. */
  function toggleLinked(band: string, page: HeaderFooterPage | null = runningEditPageOrView()) {
    const state = linkState(band, page);
    return setLinked(band, state?.linked !== true, page);
  }

  /** Removes the band the page in view shows (`removeRunningContent`): from this
   *  section's pages and the sections linked to it, never from an earlier one.
   *  Leaves the band first, because the caret is about to point at nothing. */
  async function removeBand(band: string, page: HeaderFooterPage | null = runningEditPageOrView()) {
    if (!ed.doc || !page) return false;
    const reason = bandCommandReason(removeRow(band)!, linkState(band, page));
    if (reason) {
      ed.setStatus(reason, "error");
      return false;
    }
    if (ed.blockMutationInViewing()) return false;
    if (ed.runningEditBand) exitRunningEdit();
    const applied = await ed.runEdit(() => ed.doc!.removeRunningContent(band, page.pageNumber, "", 0), {
      gate: true,
      keepView: true,
    });
    if (applied) ed.setStatus(band === "header" ? t("headerFooter.headerRemoved") : t("headerFooter.footerRemoved"));
    return applied;
  }

  /** Puts a page number left, centre or right in one band of the page in view
   *  (`insertRunningPageNumber`), creating the band when the page has none and
   *  keeping what it holds, then opens the band with the caret after the number
   *  — Word opens the header too, so the person sees what was added and can
   *  type beside it. The context is set BEFORE the edit for the reason
   *  `createRunningContent` gives. */
  async function insertPageNumber(
    band: string,
    align: string,
    page: HeaderFooterPage | null = runningEditPageOrView(),
    ofTotal = false,
  ) {
    if (!ed.doc || !page) return false;
    if (ed.blockMutationInViewing()) return false;
    if (ed.reviewMode === "suggesting") {
      ed.setStatus(t("headerFooter.notTrackable"), "error");
      return false;
    }
    const previous = { band: ed.runningEditBand, page: ed.runningEditPage };
    setRunningContext(band, page);
    let result: EditResult;
    try {
      // "Page X of Y": the raw pattern, split around its two placeholders, so a
      // language that puts words after the count ("第 1 页，共 3 页") gets them.
      const words = ofTotal ? splitPageOfTotal(t("pageNumber.ofTotalPattern", { page: "{page}", pages: "{pages}" })) : null;
      result = words
        ? ed.doc.insertRunningPageNumber(band, page.pageNumber, align, words.before, words.between, words.after)
        : ed.doc.insertRunningPageNumber(band, page.pageNumber, align);
    } catch (err) {
      if (previous.band) setRunningContext(previous.band, { pageNumber: previous.page });
      else exitRunningEdit();
      const message = String((err as Error | null | undefined)?.message ?? err);
      ed.setStatus(
        /table/.test(message) ? t("headerFooter.pageNumberEdgeTable") : t("headerFooter.bandChangeFailed", { message }),
        "error",
      );
      return false;
    }
    const node = result.node;
    const offset = result.offset;
    await ed.applyEditResult(result);
    enterRunningEdit(band, node, offset, page);
    ed.setStatus(band === "header" ? t("headerFooter.pageNumberInHeader") : t("headerFooter.pageNumberInFooter"));
    return true;
  }

  /** Paints the bar's controls from the engine for `band` on `page`. */
  function reflectBandBar(band: string, page: HeaderFooterPage | null) {
    const state = linkState(band, page);
    const reason = bandCommandReason(linkRow(band)!, state);
    const variants: HeaderFooterVariants = ed.headerFooterSettings?.variantState?.(page) ?? {};
    const removeReason = bandCommandReason(removeRow(band)!, state);
    setBar({
      link: {
        checked: state?.linked === true,
        disabled: !!reason,
        // The reason is the title of the WHOLE control, so a pointer on the words
        // gets it as well as one on the box; `aria-describedby` would need a
        // second, visible element for the same sentence.
        title: reason || (band === "header" ? t("runningBand.linkHeaderTitle") : t("runningBand.linkFooterTitle")),
      },
      firstPage: variants.firstPage === true,
      oddEven: variants.evenOdd === true,
      // `aria-disabled`, not `disabled`: a menu row the keyboard cannot land on
      // cannot tell anyone why it is unavailable (SKILL §10).
      removeBand: band,
      removeReason,
    });
    reflectBandTab(band, state, reason, removeReason, variants);
  }

  /** Puts the bar on the open page's sheet, just inside the band boundary. */
  function placeBandBar(
    page: HeaderFooterPage,
    band: string,
    bands: { top: number; bottom: number },
    sy: number,
  ) {
    if (!page?.wrap) return;
    barBand = band;
    const edge = Math.round((band === "header" ? bands.top : bands.bottom) * sy);
    setBar({
      host: page.wrap,
      footer: band === "footer",
      top: band === "header" ? `${edge + 4}px` : "auto",
      bottom: band === "footer" ? `${edge + 4}px` : "auto",
    });
    reflectBandBar(band, page);
    setBar({ shown: true });
  }

  function hideBandBar() {
    setBar({ shown: false });
    barBand = null;
  }

  /** Runs `action` and gives the keyboard back to the band, which is where the
   *  person was typing. */
  async function fromBar(action: () => unknown) {
    await action();
    if (ed.runningEditBand) ed.focusEditorSurface();
  }

  const hooks = headerFooterHooks(scope);
  hooks.marker = pressRunningMarker;
  hooks.link = (checked) => {
    const band = barBand ?? ed.runningEditBand;
    if (band) void fromBar(() => setLinked(band, checked));
  };
  hooks.firstPage = () => {
    void fromBar(async () => {
      await ed.headerFooterSettings?.toggleVariant?.("firstPage");
      if (ed.runningEditBand) drawRunningBands(ed.runningEditBand);
    });
  };
  hooks.close = () => void exitRunningEdit();
  const popover = definePopover("runningBand", () => {
    if (barBand) reflectBandBar(barBand, runningEditPageOrView());
  }, {}, scope);
  const chooseActions: Record<string, (align?: string) => unknown> = {
    oddEven: async () => {
      await ed.headerFooterSettings?.toggleVariant?.("evenOdd");
      if (ed.runningEditBand) drawRunningBands(ed.runningEditBand);
    },
    align: (align) => insertPageNumber(barBand ?? ed.runningEditBand ?? "footer", align as string),
    pageOfTotal: () => insertPageNumber(barBand ?? ed.runningEditBand ?? "footer", "center", undefined, true),
    pageNumberHere: () => ed.insertFieldAtCaret("page"),
    settings: () => ed.headerFooterSettings?.open?.(true),
    removeHeader: () => removeBand("header"),
    removeFooter: () => removeBand("footer"),
  };
  hooks.choose = (item, align) => {
    const action = chooseActions[item];
    if (!action) return;
    if ((item === "removeHeader" || item === "removeFooter") && bar().removeReason) {
      ed.setStatus(bar().removeReason, "error");
      return;
    }
    closePopover(popover);
    void fromBar(() => action(align));
  };

  // ---- The contextual Header & Footer tab (docs/174 OL-08) --------------------
  // ONLYOFFICE's HeaderFooterTab and Word's Header & Footer tab: enabled, and
  // selected, only while a band is open; the tab that was showing comes back
  // when the band closes. Every control runs the SAME function as the band bar,
  // the Insert menu and the palette — this is a face, not a second path.
  const hfTab = () => ed.ribbonTabs.find((tab) => tab.dataset.tab === "headerFooter") ?? null;
  /** The tab showing when the band opened, restored when it closes. */
  let tabBeforeBand: string | null = null;

  function selectedRibbonTab() {
    return ed.ribbonTabs.find((tab) => tab.getAttribute("aria-selected") === "true")?.dataset.tab ?? "home";
  }

  function showBandTab() {
    const tab = hfTab();
    if (!tab) return;
    if (tab.disabled) {
      tabBeforeBand = selectedRibbonTab();
      reflectControl(tab, { disabled: false, title: null }, scope);
    }
    if (selectedRibbonTab() !== "headerFooter") ed.selectRibbonTab?.("headerFooter");
  }

  function hideBandTab() {
    const tab = hfTab();
    if (!tab || tab.disabled) return;
    reflectControl(tab, { disabled: true, title: t("documentChrome.headerFooter.title") }, scope);
    if (tab.getAttribute("aria-selected") === "true") ed.selectRibbonTab?.(tabBeforeBand ?? "home");
    tabBeforeBand = null;
  }

  /** Paints the tab's switches and its two band-specific controls. */
  function reflectBandTab(
    band: string,
    state: ReturnType<typeof linkState>,
    linkReason: string,
    removeReason: string,
    variants: HeaderFooterVariants,
  ) {
    runningBandSlice.set(scope, {
      tab: {
        band,
        linked: state?.linked === true,
        linkReason,
        removeReason,
        firstPage: variants.firstPage === true,
        evenOdd: variants.evenOdd === true,
      },
    });
  }

  /** Runs `action` from the tab and gives the keyboard back to the band. */
  const fromTab = (action: () => unknown) => () => void fromBar(action);
  const redraw = () => {
    if (ed.runningEditBand) drawRunningBands(ed.runningEditBand);
  };
  const tabActions: Record<string, () => void> = {
    header: fromTab(() => editRunningContent("header", runningEditPageOrView())),
    footer: fromTab(() => editRunningContent("footer", runningEditPageOrView())),
    remove: fromTab(() => removeBand(ed.runningEditBand ?? "header")),
    date: fromTab(() => ed.insertFieldAtCaret("date")),
    field: () => ed.openFieldDialog(),
    picture: () => ed.insertImageFromFile(),
    position: () => ed.headerFooterSettings?.open?.(true),
    oddEven: fromTab(async () => {
      await ed.headerFooterSettings?.toggleVariant?.("evenOdd");
      redraw();
    }),
    firstPage: fromTab(async () => {
      await ed.headerFooterSettings?.toggleVariant?.("firstPage");
      redraw();
    }),
    link: fromTab(() => toggleLinked(ed.runningEditBand ?? "header")),
    close: () => void exitRunningEdit(),
  };
  hooks.tab = (control) => tabActions[control]?.();
  const pageNumberRuns: (() => unknown)[] = [
    ...PAGE_NUMBER_POSITIONS.map((row) => () => insertPageNumber(row.band, row.align)),
    () => insertPageNumber(PAGE_OF_TOTAL.band, PAGE_OF_TOTAL.align, undefined, true),
    () => ed.insertFieldAtCaret("page"),
  ];
  const pageNumberMenu = definePopover("hfPageNumber", () => {}, {}, scope);
  hooks.pageNumber = (index) => {
    const run = pageNumberRuns[index];
    if (!run) return;
    pageNumberMenu.close();
    void fromBar(run);
  };

  /** The palette and Insert-menu rows of every band command, shaped for
   *  `LAYOUT_SURFACE` (no ribbon face: the bar above is the in-place one).
   *
   *  `label` is a GETTER, read only when the palette or a menu builds its rows
   *  (after the catalogue is installed): a link row is a switch with its state
   *  ("Header: linked to previous section"). A row that cannot run on this page
   *  — Link to Previous on the first section, Remove where there is no band —
   *  refuses with the reason; the in-place faces show it disabled. */
  function surfaceRows() {
    return [
      ...BAND_COMMANDS.map((row) => ({
        command: row.command,
        get label() {
          return bandCommandLabel(row, linkState(row.band));
        },
        kw:
          row.action === "link"
            ? `link to previous same as previous section ${row.band} unlink inherit`
            : `remove delete ${row.band} running section`,
        buttons: (): HTMLElement[] => [],
        // "doc", not a getter over the page's state: the toolbar sweep reads
        // `requires` on every keystroke, and asking the engine and measuring the
        // pages there would make typing O(sections + sheets). The band bar and
        // the dialog show the disabled state with its reason; from the palette
        // and the menu the command refuses OUT LOUD with the same sentence
        // (`setLinked`, `removeBand`).
        requires: "doc",
        run: () => void (row.action === "link" ? toggleLinked(row.band) : removeBand(row.band)),
      })),
      ...PAGE_NUMBER_POSITIONS.map((row) => ({
        command: row.command,
        get label() {
          return t(row.labelKey);
        },
        kw: `page number numbering ${row.band} ${row.align} position insert field`,
        buttons: (): HTMLElement[] => [],
        requires: "doc",
        run: () => void insertPageNumber(row.band, row.align),
      })),
      {
        command: PAGE_OF_TOTAL.command,
        get label() {
          return t(PAGE_OF_TOTAL.labelKey);
        },
        kw: "page x of y number count total numpages footer insert field",
        buttons: (): HTMLElement[] => [],
        requires: "doc",
        run: () => void insertPageNumber(PAGE_OF_TOTAL.band, PAGE_OF_TOTAL.align, undefined, true),
      },
    ];
  }

  // On the editor context, so the dialog and the surface tables reach the same
  // functions without a new line in `main.js`, which sits at its ratchet.
  const headerFooterBand = { insertPageNumber, linkState, removeBand, setLinked, surfaceRows, toggleLinked };
  ed.headerFooterBand = headerFooterBand;

  return {
    headerFooterBand,
    blockedFromPageSetup, deleteSelectedObject, drawRunningBands, editRunningContent,
    exitRunningEdit, hideRunningMarker, insertNote, pageInView, runningBandAt,
    runningEditPageOrView, setObjectWrap, setRunningContext, updateRunningMarker,
  };
}
