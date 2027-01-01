// SPDX-License-Identifier: Apache-2.0

import type { EditResult, RulerGeometry, WasmDocument } from "../pkg/misty_docs_wasm";
import { currentScope, defineLocal, defineSlice, surfaceOf, type DocsScope } from "./scope";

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

export function createRuler({
  getDoc,
  getSelection,
  getPages,
  getBandModel,
  withheldReason = () => "",
  runToolbarEdit,
  twipsPerInch,
  labels,
}: RulerDeps, scope: DocsScope = currentScope()): Ruler {
  const signal = scope.signal;
  rulerSlice.set(scope, { labels });

  function strip(patch: Partial<ReturnType<typeof rulerSlice.get>>): void {
    rulerSlice.set(scope, patch);
    const element = surfaceOf(scope).ruler;
    if (!element) return;
    if (patch.hidden !== undefined) element.hidden = patch.hidden;
    if (patch.withheld !== undefined) {
      if (patch.withheld === null) delete element.dataset.withheld;
      else element.dataset.withheld = patch.withheld;
    }
    if (patch.width !== undefined && patch.width !== null) element.style.width = `${patch.width}px`;
  }

  let geom: RulerGeom | null = null;
  let scale = 0;
  let builtFor = -1;
  let builtForDoc: WasmDocument | null = null;
  const currentBuiltFor = () => (builtForDoc !== null && builtForDoc === getDoc() ? builtFor : -1);
  let markersBuilt = false;
  let tabInsertCode = 0;

  const px = (t: number) => t * scale;

  function caretPageIndex(): number {
    const doc = getDoc();
    const selection = getSelection();
    if (!doc || !selection) return 0;
    const flat = doc.caretRect(selection.focus.node, selection.focus.offset);
    if (!flat?.length) return 0;
    return Math.max(0, flat[0] - 1);
  }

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
    g.free?.();
    return out.width > 0 ? out : null;
  }

  function build(pageIndex: number = caretPageIndex()): void {
    const doc = getDoc();
    const pages = getPages();
    const band = getBandModel();
    const withheld = withheldReason();
    if (!doc || !pages.length || !band || withheld) {
      strip({ hidden: true, withheld: withheld || null });
      builtFor = -1;
      return;
    }
    strip({ withheld: null });
    const index = Math.min(Math.max(pageIndex, 0), pages.length - 1);
    const next = geometryOf(index);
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

    const content = { left: px(geom.marginStart), width: px(geom.width - geom.marginStart - geom.marginEnd) };

    const minor: number[] = [];
    for (let t = 0; t <= geom.width; t += twipsPerInch / 8) minor.push(px(t));
    const major: number[] = [];
    const numbers: RulerNumber[] = [];
    for (let i = 0, t = contentStart; t <= geom.width + 1; i++, t = contentStart + i * twipsPerInch) {
      major.push(px(t));
      if (i > 0) numbers.push({ left: px(t), text: String(i) });
    }

    markersBuilt = true;
    strip({ width: pageWidthPx, content, minor, major, numbers, corner: TAB_LETTER[tabInsertCode], tabs: [], dragging: null, hidden: false });
    updateMarkers();
  }

  function syncToCaret(): void {
    if (!getDoc() || !getPages().length) return;
    const index = Math.min(caretPageIndex(), getPages().length - 1);
    if (index !== currentBuiltFor()) build(index);
    else updateMarkers();
  }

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

  function renderTabStops(): void {
    const doc = getDoc();
    const selection = getSelection();
    if (!doc || !selection || !geom) {
      rulerSlice.set(scope, { tabs: [] });
      return;
    }
    const tabs = doc.paragraphTabs(selection.focus.node);
    const glyphs: RulerTabGlyph[] = [];
    for (let k = 0; k < tabs.length; k += 2) {
      const pos = tabs[k];
      const code = tabs[k + 1];
      glyphs.push({ pos, code, left: px(geom.marginStart + pos), letter: TAB_LETTER[code] ?? "L" });
    }
    rulerSlice.set(scope, { tabs: glyphs });
  }

  function trackRectOf(): DOMRect {
    return (surfaceOf(scope).rulerTrack as HTMLElement).getBoundingClientRect();
  }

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
      rulerSlice.set(scope, (state) => ({ tabs: state.tabs.map((tab, at) => (at === glyph ? { ...tab, left } : tab)) }));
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

  function startMarkerDrag(key: RulerMarkerKey, ev: PointerEvent): void {
    const doc = getDoc();
    const selection = getSelection();
    if (!doc || !selection || !geom) return;
    ev.preventDefault();
    ev.stopPropagation();

    const trackRect = trackRectOf();
    const contentStart = geom.marginStart;
    const contentEnd = geom.width - geom.marginEnd;

    const ind = doc.paragraphIndent(selection.focus.node);
    const startTwip = ind.startTwip;
    const firstLineOff = ind.firstLineTwip - ind.hangingTwip;
    ind.free();

    const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
    const xTwipAt = (clientX: number) => clamp((clientX - trackRect.left) / scale, 0, geom!.width);

    const preview = (x: number) => {
      rulerSlice.set(scope, (state) => {
        if (!state.markers) return {};
        if (key === "left") return { markers: { ...state.markers, left: px(x), firstLine: px(x + firstLineOff) } };
        return { markers: { ...state.markers, [key]: px(x) } };
      });
    };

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
      updateMarkers();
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
      return surfaceOf(scope).ruler!;
    },
    build,
    syncToCaret,
    updateMarkers,
    builtForPage: currentBuiltFor,
  };
}
