// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The horizontal ruler: the page's margin zones, the caret paragraph's indent
// markers, and its tab stops.
//
// Extracted from `main.js` whole, rather than a piece at a time, because it is
// one cohesive interaction: every part of it is keyed to the same scale, and the
// scale is the thing that was wrong. `109` HF-085 asks for main.js to stop being
// the webapp; this is 244 lines of it, and extracting it is also how the fix
// below is paid for, since main.js was exactly at its line ratchet.
//
// THE DEFECT THIS EXTRACTION CARRIES A FIX FOR — the owner's report, "rules
// doesnt work for landscape pages":
//
// The ruler took its geometry from `pageGeometry()`, which answered with the
// DOCUMENT'S OPENING SECTION for every page, and its pixel width from the band
// model's `widths[0]` — page 1's. On a document whose later section turns
// landscape, pages in that section were drawn with the first section's portrait
// width and the first section's margins. The scale is `pageWidthPx / widthTwip`,
// so a wrong width moves every tick and every number, and the shaded margin
// zones stop lining up with the paper underneath them.
//
// Both halves are now keyed to ONE page index — the caret's — so the strip always
// describes the page the user is typing on. That matches Word and Docs, where the
// ruler tracks the insertion point rather than whatever is scrolled into view;
// it is also the only choice consistent with the markers already drawn here,
// which have always been the CARET paragraph's indents and tab stops. A ruler
// whose zones described one page while its markers described another would be
// worse than either.
//
// Pure DOM plus an injected engine handle: no module-level state, so a second
// instance (a second editor on a page) does not share a scale with the first.

import type { EditResult, RulerGeometry, WasmDocument } from "../pkg/casual_doc_wasm";
import { currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

/** The tab-stop types, in Word's cycle order, as the engine codes them:
 *  0 left, 1 centre, 2 right, 3 decimal, 4 bar.
 *
 *  **Bar was added here when tab stops gained a second surface.** Until then no
 *  control in the product could produce a code-4 stop, so a bar could only
 *  arrive from an imported document, and this array's `?? "L"` fallback drew it
 *  as a LEFT stop — a ruler saying something false about the paragraph, quietly.
 *  `layout.tabStops`' dialog can place one (`flow.rs`/`tabs.rs` have drawn them
 *  all along), so the ruler has to be able to say so, and the corner's cycle
 *  has to be able to reach it: `% TAB_LETTER.length` is what makes both true
 *  from one edit. Word's own bar marker is a vertical rule, which is what "|"
 *  is standing in for. */
const TAB_LETTER = ["L", "C", "R", ".", "|"];

export interface RulerSelection {
  focus: { node: string; offset: number };
}

export interface RulerBandModel {
  widths: ArrayLike<number>;
}

export type RulerEditCall = (startNode: string, startOffset: number, endNode: string, endOffset: number) => EditResult;

export interface RulerLabels {
  tabCorner: string;
  tabGlyph: string;
  firstLine: string;
  left: string;
  right: string;
}

export interface RulerDeps {
  getDoc: () => WasmDocument | null | undefined;
  getSelection: () => RulerSelection | null | undefined;
  getPages: () => ArrayLike<unknown>;
  getBandModel: () => RulerBandModel | null | undefined;
  withheldReason?: () => string;
  runToolbarEdit: (call: RulerEditCall, opts?: { paragraphLevel?: boolean }) => unknown;
  twipsPerInch: number;
  labels: RulerLabels;
}

export type RulerMarkerKey = "firstLine" | "left" | "right";

export interface RulerNumber {
  left: number;
  text: string;
}

export interface RulerTabGlyph {
  pos: number;
  code: number;
  left: number;
  letter: string;
}

/** What the strip renders (`ui/Ruler.tsx`): its width, whether it shows and why not, the content span, the ticks
 *  and numbers, the corner's letter, the three indent markers and the caret paragraph's tab stops, in pixels. */
export const rulerSlice = defineSlice("ruler", () => ({
  hidden: true,
  withheld: null as string | null,
  width: null as number | null,
  content: null as { left: number; width: number } | null,
  minor: [] as readonly number[],
  major: [] as readonly number[],
  numbers: [] as readonly RulerNumber[],
  corner: "",
  markers: null as Readonly<Record<RulerMarkerKey, number>> | null,
  dragging: null as RulerMarkerKey | null,
  tabs: [] as readonly RulerTabGlyph[],
  labels: null as RulerLabels | null,
}));

/** The strip's presses, for `ui/Ruler.tsx`. */
export interface RulerHooks {
  contentDown(event: PointerEvent): void;
  cycleCorner(): void;
  markerDown(key: RulerMarkerKey, event: PointerEvent): void;
  tabDown(index: number, event: PointerEvent): void;
}

export const rulerHooks = defineLocal("rulerHooks", () => ({ hooks: null as RulerHooks | null }));

interface RulerGeom {
  width: number;
  marginStart: number;
  marginEnd: number;
}

export interface Ruler {
  element: HTMLDivElement;
  build: (pageIndex?: number) => void;
  syncToCaret: () => void;
  updateMarkers: () => void;
  builtForPage: () => number;
}

/**
 * Builds a ruler bound to one document view.
 *
 * `getDoc`, `getSelection`, `getPages` and `getBandModel` are read on every call
 * rather than captured, because all four are replaced wholesale when a document
 * is opened or re-paginated.
 *
 * Complexity: `build()` is O(page width in ticks) — a few hundred nodes, bounded
 * by the paper and not by the document. `syncToCaret()` is O(1) unless the caret
 * changed page, which is the only case that rebuilds.
 */
export function createRuler({
  getDoc,
  getSelection,
  getPages,
  getBandModel,
  // "" when the ruler may be drawn, the reason when it may not. Reflow is the
  // one caller today (`docs/151` §6.4): a tile has no page margins to drag, so a
  // ruler over one would be a scale for a page that is not there. It is a
  // REASON rather than a boolean because the withholding has to be sayable —
  // the toggle that caused it carries this sentence, so the reader is told what
  // reflow costs rather than watching a strip vanish.
  withheldReason = () => "",
  runToolbarEdit,
  twipsPerInch,
  labels,
}: RulerDeps, scope: DocsScope = currentScope()): Ruler {
  const signal = scope.signal;
  rulerSlice.set(scope, { labels });

  function strip(patch: Partial<ReturnType<typeof rulerSlice.get>>): void {
    rulerSlice.set(scope, patch);
    const element = elementOf<HTMLDivElement>(scope, "ruler");
    if (!element) return;
    if (patch.hidden !== undefined) element.hidden = patch.hidden;
    if (patch.withheld !== undefined) {
      if (patch.withheld === null) delete element.dataset.withheld;
      else element.dataset.withheld = patch.withheld;
    }
    if (patch.width !== undefined && patch.width !== null) element.style.width = `${patch.width}px`;
  }

  let geom: RulerGeom | null = null; // { width, marginStart, marginEnd } in twips, for `builtFor`
  let scale = 0; // px per twip at the current zoom
  let builtFor = -1; // the page index `geom` and `scale` describe
  // ...and the document that index is a page OF (`docs/109` HF-400). A page index
  // is only meaningful against the layout it was computed for: after an open it
  // still said "page 13" of a document that was gone, and the fit-zoom asked the
  // new four-page document for page 13, which failed the whole open.
  let builtForDoc: WasmDocument | null = null;
  /** `builtFor` when it describes the document now open, -1 otherwise. */
  const currentBuiltFor = () => (builtForDoc !== null && builtForDoc === getDoc() ? builtFor : -1);
  let markersBuilt = false;
  let tabInsertCode = 0; // the type a new tab stop gets

  const px = (t: number) => t * scale;

  /** The page the ruler should describe: the caret's, or the first page when
   *  there is no caret yet. 1-based from the engine, 0-based here. */
  function caretPageIndex(): number {
    const doc = getDoc();
    const selection = getSelection();
    if (!doc || !selection) return 0;
    const flat = doc.caretRect(selection.focus.node, selection.focus.offset);
    if (!flat?.length) return 0;
    return Math.max(0, flat[0] - 1);
  }

  /** This page's own section geometry. `null` when the engine will not answer —
   *  a page index it does not have — which hides the ruler rather than drawing a
   *  scale from the wrong page, the failure this whole change is about. */
  function geometryOf(index: number): RulerGeom | null {
    const doc = getDoc() as WasmDocument;
    let g: RulerGeometry | null = null;
    try {
      g = doc.pageRulerGeometry(index);
    } catch {
      return null;
    }
    const out = {
      width: g.widthTwip,
      marginStart: g.marginStartTwip,
      marginEnd: g.marginEndTwip,
    };
    // The old `pageGeometry()` call site never freed its handle. A ruler rebuilds
    // on every zoom step, so that leaked one wasm object per step for the life of
    // the tab.
    g.free?.();
    return out.width > 0 ? out : null;
  }

  /** Rebuilds the scale, margin zones and ticks for one page. */
  function build(pageIndex: number = caretPageIndex()): void {
    const doc = getDoc();
    const pages = getPages();
    const band = getBandModel();
    const withheld = withheldReason();
    if (!doc || !pages.length || !band || withheld) {
      // Recorded on the element so the withholding is assertable rather than
      // indistinguishable from "no document yet", which is the same strip in
      // the same state for a completely different reason.
      strip({ hidden: true, withheld: withheld || null });
      builtFor = -1;
      return;
    }
    strip({ withheld: null });
    const index = Math.min(Math.max(pageIndex, 0), pages.length - 1);
    const next = geometryOf(index);
    // The band model is the source for the RENDERED width: page 1 has no sheet at
    // all once the reader has scrolled away from it, and the ruler still has to be
    // the width of the paper. Per page, not `widths[0]` — that was half the defect.
    const pageWidthPx = band.widths[index];
    if (!next || !pageWidthPx) {
      strip({ hidden: true });
      builtFor = -1;
      return;
    }
    geom = next;
    builtFor = index;
    builtForDoc = doc;
    scale = pageWidthPx / geom.width;
    const contentStart = geom.marginStart;

    // The unshaded content span between the page margins. Clicking it adds a tab
    // stop at that position, in the current tab type, on the caret paragraph.
    const content = { left: px(geom.marginStart), width: px(geom.width - geom.marginStart - geom.marginEnd) };

    // Minor ticks every 1/8", plus a numbered major tick at each inch measured
    // from the left margin (0 at the content edge).
    const minor: number[] = [];
    for (let t = 0; t <= geom.width; t += twipsPerInch / 8) minor.push(px(t));
    const major: number[] = [];
    const numbers: RulerNumber[] = [];
    for (let i = 0, t = contentStart; t <= geom.width + 1; i++, t = contentStart + i * twipsPerInch) {
      major.push(px(t));
      if (i > 0) numbers.push({ left: px(t), text: String(i) });
    }

    // Indent markers (recreated each build; positioned by the selection). Only
    // the markers are pointer-interactive; the rest of the strip is click-through,
    // so a marker drag can never steal a page click.
    markersBuilt = true;
    strip({ width: pageWidthPx, content, minor, major, numbers, corner: TAB_LETTER[tabInsertCode], tabs: [], dragging: null, hidden: false });
    updateMarkers();
  }

  /** Follows the caret. Rebuilds only when it has moved to a page the current
   *  scale does not describe — crossing a section break is the case that matters,
   *  and it is the case that used to go unnoticed. */
  function syncToCaret(): void {
    if (!getDoc() || !getPages().length) return;
    const index = Math.min(caretPageIndex(), getPages().length - 1);
    if (index !== currentBuiltFor()) build(index);
    else updateMarkers();
  }

  /** Positions the three indent markers from the caret paragraph's indentation. */
  function updateMarkers(): void {
    if (!geom || !markersBuilt) return;
    const doc = getDoc();
    const selection = getSelection();
    let start = 0;
    let end = 0;
    let firstLine = 0;
    if (doc && selection) {
      const ind = doc.paragraphIndent(selection.focus.node);
      start = ind.startTwip;
      end = ind.endTwip;
      firstLine = ind.firstLineTwip - ind.hangingTwip;
      ind.free();
    }
    const contentStart = geom.marginStart;
    const contentEnd = geom.width - geom.marginEnd;
    rulerSlice.set(scope, {
      markers: {
        left: px(contentStart + start),
        firstLine: px(contentStart + start + firstLine),
        right: px(contentEnd - end),
      },
    });
    renderTabStops();
  }

  /** Draws the caret paragraph's tab stops as glyphs (recreated each update).
   *  Each glyph: click cycles its type, drag moves it, drag off removes it. */
  function renderTabStops(): void {
    const doc = getDoc();
    const selection = getSelection();
    if (!doc || !selection || !geom) {
      rulerSlice.set(scope, { tabs: [] });
      return;
    }
    const tabs = doc.paragraphTabs(selection.focus.node); // flat [pos, code, …]
    const glyphs: RulerTabGlyph[] = [];
    for (let k = 0; k < tabs.length; k += 2) {
      const pos = tabs[k];
      const code = tabs[k + 1];
      glyphs.push({ pos, code, left: px(geom.marginStart + pos), letter: TAB_LETTER[code] ?? "L" });
    }
    rulerSlice.set(scope, { tabs: glyphs });
  }

  function trackRectOf(): DOMRect {
    return (elementOf(scope, "rulerTrack") as HTMLElement).getBoundingClientRect();
  }

  /** A tab-glyph pointer interaction: no move → cycle type; horizontal move →
   *  reposition; released off the strip → delete (Word's drag-off-to-remove). */
  function startTabDrag(pos: number, code: number, glyph: number, ev: PointerEvent): void {
    const doc = getDoc();
    if (!doc || !getSelection() || ev.button !== 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    const trackRect = trackRectOf();
    let moved = false;
    let curPos = pos;
    const onMove = (e: PointerEvent) => {
      if (Math.abs(e.clientX - ev.clientX) > 3 || Math.abs(e.clientY - ev.clientY) > 3) moved = true;
      curPos = Math.max(0, Math.round((e.clientX - trackRect.left) / scale - geom!.marginStart));
      const left = px(geom!.marginStart + curPos);
      rulerSlice.set(scope, (state) => ({ tabs: state.tabs.map((tab, at) => (at === glyph ? { ...tab, left } : tab)) })); // live
    };
    const onUp = (e: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const offRuler = e.clientY > trackRect.bottom + 14 || e.clientY < trackRect.top - 14;
      if (offRuler) {
        runToolbarEdit((a, b, c, d) => (getDoc() as WasmDocument).removeTabStop(a, b, c, d, pos), {
          paragraphLevel: true,
        });
      } else if (moved && curPos !== pos) {
        runToolbarEdit((a, b, c, d) => (getDoc() as WasmDocument).moveTabStop(a, b, c, d, pos, curPos), {
          paragraphLevel: true,
        });
      } else {
        runToolbarEdit(
          (a, b, c, d) =>
            (getDoc() as WasmDocument).setTabStop(a, b, c, d, pos, (code + 1) % TAB_LETTER.length),
          { paragraphLevel: true },
        );
      }
      updateMarkers();
    };
    window.addEventListener("pointermove", onMove, { signal });
    window.addEventListener("pointerup", onUp, { signal });
  }

  /** Drag an indent marker. Uses window-level move/up listeners (never
   *  `setPointerCapture`, which once froze the page when a click did not release
   *  the capture) so the pointer is always released. The ruler acts on the caret
   *  paragraph, so a selection is required. */
  function startMarkerDrag(key: RulerMarkerKey, ev: PointerEvent): void {
    const doc = getDoc();
    const selection = getSelection();
    if (!doc || !selection || !geom) return;
    ev.preventDefault();
    ev.stopPropagation(); // don't let the pointerdown fall through to the page

    const trackRect = trackRectOf();
    const contentStart = geom.marginStart;
    const contentEnd = geom.width - geom.marginEnd;

    // The left marker carries the first-line marker with it (Word/Docs
    // behaviour); capture the current first-line offset to preserve it.
    const ind = doc.paragraphIndent(selection.focus.node);
    const startTwip = ind.startTwip;
    const firstLineOff = ind.firstLineTwip - ind.hangingTwip;
    ind.free();

    const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
    const xTwipAt = (clientX: number) => clamp((clientX - trackRect.left) / scale, 0, geom!.width);

    // Live visual feedback while dragging (the model is committed on pointerup).
    const preview = (x: number) => {
      rulerSlice.set(scope, (state) => {
        if (!state.markers) return {};
        if (key === "left") return { markers: { ...state.markers, left: px(x), firstLine: px(x + firstLineOff) } };
        return { markers: { ...state.markers, [key]: px(x) } };
      });
    };

    // Resolve the marker's x to an absolute indent for the engine setter.
    const commit = async (x: number) => {
      let call: RulerEditCall;
      if (key === "left") {
        const twips = Math.round(x - contentStart);
        call = (sn, so, en, eo) => (getDoc() as WasmDocument).setLeftIndent(sn, so, en, eo, twips);
      } else if (key === "firstLine") {
        const twips = Math.round(x - contentStart - startTwip);
        call = (sn, so, en, eo) => (getDoc() as WasmDocument).setFirstLineIndent(sn, so, en, eo, twips);
      } else {
        const twips = Math.round(contentEnd - x);
        call = (sn, so, en, eo) => (getDoc() as WasmDocument).setRightIndent(sn, so, en, eo, twips);
      }
      await runToolbarEdit(call);
      updateMarkers(); // snap to the model's clamped truth
    };

    rulerSlice.set(scope, { dragging: key });
    const onMove = (e: PointerEvent) => preview(xTwipAt(e.clientX));
    const onUp = (e: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      rulerSlice.set(scope, (state) => (state.dragging === key ? { dragging: null } : {}));
      commit(xTwipAt(e.clientX));
    };
    window.addEventListener("pointermove", onMove, { signal });
    window.addEventListener("pointerup", onUp, { signal });
  }

  rulerHooks(scope).hooks = {
    contentDown(e) {
      if (!getDoc() || !getSelection() || e.button !== 0) return;
      const pos = Math.max(0, Math.round(e.offsetX / scale));
      e.preventDefault();
      e.stopPropagation();
      runToolbarEdit((a, b, c, d) => (getDoc() as WasmDocument).setTabStop(a, b, c, d, pos, tabInsertCode), {
        paragraphLevel: true,
      });
      updateMarkers();
    },
    // Word-style tab-type selector at the left edge; click to cycle L/C/R/dot.
    cycleCorner() {
      tabInsertCode = (tabInsertCode + 1) % TAB_LETTER.length;
      rulerSlice.set(scope, { corner: TAB_LETTER[tabInsertCode] });
    },
    markerDown: (key, e) => startMarkerDrag(key, e),
    tabDown(index, e) {
      const tab = rulerSlice.get(scope).tabs[index];
      if (tab) startTabDrag(tab.pos, tab.code, index, e);
    },
  };

  return {
    get element() {
      return elementOf<HTMLDivElement>(scope, "ruler")!;
    },
    build,
    syncToCaret,
    updateMarkers,
    /** The page index the current scale describes; -1 when hidden, or when it
     *  was built for a document that is no longer the open one — a stale index
     *  is discarded rather than handed to a layout it was never a page of. */
    builtForPage: currentBuiltFor,
  };
}
