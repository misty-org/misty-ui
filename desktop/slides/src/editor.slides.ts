// SPDX-License-Identifier: Apache-2.0

// The slides: thumbnail rendering state, the slide on the stage, zoom, and speaker notes.

import * as notes from "./editor.notes";
import { state, request, dropQueued, changed, status } from "./editor.core";
import * as selection from "./editor.selection";
import * as text from "./editor.text";
import * as show from "./editor.show";
import { editorSignal } from "./domRoot";
import { surfaceOf } from "./scope";
import { setSlidesUi } from "./slidesUiStore";

export interface DrawStageOptions {
  quiet?: boolean;
}

export interface StartShowOptions {
  presenterView?: boolean;
}

const EMU_PER_INCH = 914400;
const MAX_WIDTH = 4096;
const THUMB_CSS_WIDTH = 168;

let generation = 0;
const thumbUrls: string[] = [];
const requestedThumbs = new Set<number>();
let stageUrl: string | null = null;
let stageToken = 0;
let relayoutTimer = 0;

const dpr = (): number => Math.min(window.devicePixelRatio || 1, 3);
const aspect = (): number => (state.deck ? state.deck.height / state.deck.width : 9 / 16);

async function draw(index: number, width: number, priority: number): Promise<string | null> {
  const gen = generation;
  try {
    const r = await request({ op: "png", index, width: Math.max(1, Math.min(MAX_WIDTH, Math.round(width))) }, { priority });
    if (gen !== generation) return null;
    if (!r.png) return null;
    return URL.createObjectURL(new Blob([r.png], { type: "image/png" }));
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (gen === generation && msg !== "superseded") status(`Slide ${index + 1} could not be drawn: ${msg}`);
    return null;
  }
}

/* ── Thumbnails (state pushed to slidesUiSlice for React rendering) ─────── */

function resetThumbsState(): void {
  const deck = state.deck;
  requestedThumbs.clear();
  if (!deck) {
    setSlidesUi({ thumbCount: 0, currentSlide: 0, thumbUrls: {}, hiddenSlides: [] });
    return;
  }
  setSlidesUi({
    thumbCount: deck.count,
    currentSlide: state.current,
    thumbAspectRatio: `${deck.width} / ${deck.height}`,
    thumbUrls: {},
  });
  document.dispatchEvent(new CustomEvent("misty-slides-slides-built"));
}

/** Lazily called by React's IntersectionObserver when thumbnail `i` scrolls into view. */
export function requestThumb(i: number): void {
  if (!state.deck || i < 0 || i >= state.deck.count || requestedThumbs.has(i)) return;
  requestedThumbs.add(i);
  const gen = generation;
  void draw(i, THUMB_CSS_WIDTH * dpr(), 1).then((url) => {
    if (!url || gen !== generation) {
      if (url) URL.revokeObjectURL(url);
      return;
    }
    thumbUrls.push(url);
    setSlidesUi((s) => ({ thumbUrls: { ...s.thumbUrls, [i]: url } }));
  });
}

function markThumb(): void {
  setSlidesUi({ currentSlide: state.current });
  const list = surfaceOf().thumbs;
  const li = list?.children[state.current];
  if (li instanceof HTMLElement) li.scrollIntoView({ block: "nearest" });
}

/* ── The stage ──────────────────────────────────────────────────────────── */

function stageCssWidth(): number {
  const stage = surfaceOf().stage;
  const deck = state.deck;
  if (!stage || !deck) return 40;
  if (state.zoom === "fit") {
    const pad = 48;
    const w = Math.max(40, stage.clientWidth - pad);
    const h = Math.max(30, stage.clientHeight - pad);
    return Math.max(40, Math.min(w, h / aspect()));
  }
  return (deck.width / EMU_PER_INCH) * 96 * (state.zoom / 100);
}

async function drawStage({ quiet = false }: DrawStageOptions = {}): Promise<void> {
  if (!state.deck || !state.deck.count) return;
  const token = ++stageToken;
  const index = state.current;
  const css = stageCssWidth();
  const frame = surfaceOf().slideFrame;
  if (!frame) return;
  frame.style.width = `${css}px`;
  frame.style.height = `${css * aspect()}px`;
  if (state.zoom === "fit") {
    const stage = surfaceOf().stage;
    if (stage) { stage.scrollTop = 0; stage.scrollLeft = 0; }
  }
  const url = await draw(index, css * dpr(), quiet ? 9 : 5);
  if (!url) return;
  const next = new Image();
  next.src = url;
  try { await next.decode(); } catch { /* shown as it is */ }
  if (token !== stageToken) { URL.revokeObjectURL(url); return; }
  const img = surfaceOf().slideImg;
  if (!img) { URL.revokeObjectURL(url); return; }
  img.src = url;
  img.alt = `Slide ${index + 1}`;
  if (stageUrl) URL.revokeObjectURL(stageUrl);
  stageUrl = url;
  if (quiet) return;
  void showReport(index);
  selection.refresh();
  text.refresh();
}

export function redrawAll(size?: number[] | null): void {
  if (!state.deck) return;
  if (Array.isArray(size) && size[0] > 0 && size[1] > 0) {
    state.deck.width = size[0];
    state.deck.height = size[1];
  }
  generation++;
  dropQueued((m) => m.op === "png" || m.op === "report");
  for (const u of thumbUrls.splice(0)) URL.revokeObjectURL(u);
  resetThumbsState();
  markThumb();
  changed();
  void drawStage();
}

export async function redrawSlide(index: number): Promise<void> {
  if (!state.deck) return;
  if (index === state.current) void drawStage();
  const gen = generation;
  const url = await draw(index, THUMB_CSS_WIDTH * dpr(), 3);
  if (!url || gen !== generation) {
    if (url) URL.revokeObjectURL(url);
    return;
  }
  thumbUrls.push(url);
  setSlidesUi((s) => ({ thumbUrls: { ...s.thumbUrls, [index]: url } }));
}

async function showReport(index: number): Promise<void> {
  try {
    const r = await request({ op: "report", index }, { priority: 4 });
    if (index !== state.current) return;
    setSlidesUi({ reportCount: (r.lines || []).length });
  } catch {
    setSlidesUi({ reportCount: 0 });
  }
}

export function redraw(opts?: DrawStageOptions): Promise<void> {
  return drawStage(opts);
}

export async function refreshThumb(i: number): Promise<void> {
  const gen = generation;
  const url = await draw(i, THUMB_CSS_WIDTH * dpr(), 1);
  if (!url || gen !== generation) {
    if (url) URL.revokeObjectURL(url);
    return;
  }
  thumbUrls.push(url);
  setSlidesUi((s) => ({ thumbUrls: { ...s.thumbUrls, [i]: url } }));
}

export function relayout(): void {
  window.clearTimeout(relayoutTimer);
  relayoutTimer = window.setTimeout(() => { void drawStage(); }, 120);
}

/* ── Navigation ─────────────────────────────────────────────────────────── */

export function go(i: number): void {
  if (!state.deck) return;
  const next = Math.max(0, Math.min(state.deck.count - 1, i));
  const slideImg = surfaceOf().slideImg;
  if (next === state.current && slideImg?.src) return;
  state.current = next;
  selection.reset(false);
  text.reset();
  markThumb();
  changed();
  void drawStage();
  notes.draw();
}

export function setZoom(z: "fit" | number): void {
  if (!state.deck) return;
  state.zoom = z;
  setSlidesUi({ zoomed: z !== "fit" });
  changed();
  void drawStage();
}

const ZOOMS = [25, 50, 75, 100, 150, 200, 300] as const;
export function stepZoom(dir: number): void {
  if (!state.deck) return;
  const current = state.zoom === "fit" ? (stageCssWidth() / ((state.deck.width / EMU_PER_INCH) * 96)) * 100 : state.zoom;
  const next = dir > 0 ? ZOOMS.find((z) => z > current + 0.5) : [...ZOOMS].reverse().find((z) => z < current - 0.5);
  if (next) setZoom(next);
}

export function load(): void {
  generation++;
  dropQueued((m) => m.op === "png" || m.op === "report");
  for (const u of thumbUrls.splice(0)) URL.revokeObjectURL(u);
  if (stageUrl) { URL.revokeObjectURL(stageUrl); stageUrl = null; }
  surfaceOf().slideImg?.removeAttribute("src");
  setSlidesUi({ reportCount: 0, emptyState: false, slideFrameVisible: true });
  state.current = 0;
  selection.reset(true);
  text.reset();
  resetThumbsState();
  markThumb();
  changed();
  void drawStage();
  notes.draw();
  surfaceOf().stage?.focus({ preventScroll: true });
}

export function reloadList(count: number, index: number): void {
  if (!state.deck) return;
  generation++;
  dropQueued((m) => m.op === "png" || m.op === "report");
  for (const u of thumbUrls.splice(0)) URL.revokeObjectURL(u);
  state.deck.count = count;
  state.current = Math.max(0, Math.min(count - 1, index));
  selection.reset(false);
  text.reset();
  resetThumbsState();
  if (!count) {
    if (stageUrl) { URL.revokeObjectURL(stageUrl); stageUrl = null; }
    surfaceOf().slideImg?.removeAttribute("src");
    setSlidesUi({ slideFrameVisible: false, reportCount: 0 });
    changed();
    return;
  }
  setSlidesUi({ slideFrameVisible: true });
  markThumb();
  changed();
  void drawStage();
}

export function showing(): boolean { return show.showing(); }

export function startShow(from: number, opts?: StartShowOptions): ReturnType<typeof show.start> {
  return show.start(from, opts);
}

export function init(): void {
  const stage = surfaceOf().stage;
  const ro = new ResizeObserver(() => { if (state.deck) relayout(); });
  if (stage) ro.observe(stage);
  editorSignal().addEventListener("abort", () => {
    ro.disconnect();
    window.clearTimeout(relayoutTimer);
    for (const u of thumbUrls.splice(0)) URL.revokeObjectURL(u);
    if (stageUrl) { URL.revokeObjectURL(stageUrl); stageUrl = null; }
  }, { once: true });

  stage?.addEventListener("click", (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!state.deck || !state.reading || state.zoom !== "fit" || !target?.closest("#slide-frame")) return;
    const frame = surfaceOf().slideFrame;
    if (!frame) return;
    const r = frame.getBoundingClientRect();
    go(state.current + (e.clientX < r.left + r.width / 3 ? -1 : 1));
  });
  stage?.addEventListener("wheel", (e) => {
    if (!state.deck || state.zoom !== "fit" || e.ctrlKey || Math.abs(e.deltaY) < 30) return;
    e.preventDefault();
    go(state.current + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  show.init((last: number) => {
    go(last);
    surfaceOf().stage?.focus({ preventScroll: true });
  });
}
