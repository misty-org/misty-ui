// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The slides: the thumbnail pane, the slide on the stage, zoom, and the notes
// pane; the slide show is `editor.show.js`. This module is to a deck what Misty Sheets's `editor.sheets.js` is to a
// workbook's sheets: it draws what the engine reports and keeps no model.
//
// Every picture is drawn by the engine (`misty-slides-render` through the
// worker) as PNG and shown as an `<img>` from a `blob:` URL. No document string
// reaches the DOM except the deck's file name, through `textContent`.

import * as notes from "./editor.notes";
import { state, request, dropQueued, changed, status } from "./editor.core";
import { reportDialog } from "./editor.dialogs";
import * as selection from "./editor.selection";
import * as text from "./editor.text";
import * as show from "./editor.show";
import { editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";

export interface DrawStageOptions {
  quiet?: boolean;
}

export interface StartShowOptions {
  presenterView?: boolean;
}

const EMU_PER_INCH = 914400;
/// The engine's widest picture (`MAX_WIDTH_PX` in `misty-slides-wasm`).
const MAX_WIDTH = 4096;
const THUMB_CSS_WIDTH = 168;

let generation = 0;         // moves on each deck, so late answers for an old one are dropped
let observer: IntersectionObserver | null = null;
const thumbUrls: string[] = [];       // object URLs, revoked when a new deck opens
let stageUrl: string | null = null;
let stageToken = 0;
let relayoutTimer = 0;

const dpr = (): number => Math.min(window.devicePixelRatio || 1, 3);
const aspect = (): number => (state.deck ? state.deck.height / state.deck.width : 9 / 16);

/// Ask the engine for slide `index` drawn `width` device pixels wide; resolves
/// to a `blob:` URL, or `null` if it failed or the deck changed meanwhile.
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

/* ── Thumbnails ─────────────────────────────────────────────────────────── */

function buildThumbs(): void {
  const list = elementOf(currentScope(), "thumbs");
  const deck = state.deck;
  if (!list || !deck) return;
  list.textContent = "";
  observer?.disconnect();
  // Drawn as they scroll into view, so a 500-slide deck costs only what is seen.
  observer = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const li = en.target as HTMLElement;
      observer?.unobserve(li);
      const i = Number(li.dataset.index);
      void draw(i, THUMB_CSS_WIDTH * dpr(), 1).then((url) => {
        if (!url) return;
        thumbUrls.push(url);
        const img = li.querySelector<HTMLImageElement>("img");
        if (!img) return;
        img.src = url;
        img.classList.add("is-drawn");
      });
    }
  }, { root: elementOf(currentScope(), "slide-pane"), rootMargin: "400px 0px" });
  const ratio = `${deck.width} / ${deck.height}`;
  for (let i = 0; i < deck.count; i++) {
    const li = document.createElement("li");
    li.className = "thumb";
    li.dataset.index = String(i);
    li.setAttribute("role", "option");
    li.setAttribute("aria-label", `Slide ${i + 1}`);
    li.setAttribute("aria-selected", "false");
    const num = document.createElement("span");
    num.className = "thumb-num";
    num.textContent = String(i + 1);
    const frame = document.createElement("span");
    frame.className = "thumb-frame";
    frame.style.aspectRatio = ratio;   // CSSOM, which the CSP allows
    const img = document.createElement("img");
    img.alt = "";
    img.draggable = false;
    frame.appendChild(img);
    li.append(num, frame);
    li.addEventListener("click", () => go(i));
    list.appendChild(li);
    observer.observe(li);
  }
  // `editor.build.js` marks hidden slides on each rebuilt pane (`VS-08`).
  document.dispatchEvent(new CustomEvent("misty-slides-slides-built"));
}

function markThumb(): void {
  const list = elementOf(currentScope(), "thumbs");
  if (!list) return;
  for (const li of list.querySelectorAll(".thumb[aria-selected='true']")) li.setAttribute("aria-selected", "false");
  const li = list.children[state.current];
  if (!li) return;
  li.setAttribute("aria-selected", "true");
  li.scrollIntoView({ block: "nearest" });
}

/* ── The stage ──────────────────────────────────────────────────────────── */

/// The slide's size on screen, in CSS pixels, for the zoom in force.
function stageCssWidth(): number {
  const stage = elementOf(currentScope(), "stage");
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

/// Draw the stage. `quiet`, while typing: only the picture, without reading the
/// shapes, the caret or the report again, which the typing path does itself.
async function drawStage({ quiet = false }: DrawStageOptions = {}): Promise<void> {
  if (!state.deck || !state.deck.count) return;
  const token = ++stageToken;
  const index = state.current;
  const css = stageCssWidth();
  const frame = elementOf(currentScope(), "slide-frame");
  if (!frame) return;
  frame.style.width = `${css}px`;
  frame.style.height = `${css * aspect()}px`;
  // At Fit the stage does not scroll, but keeps a scroll offset from a zoom or from
  // focusing the text input, which pushes the slide off the top (`UX-013`).
  if (state.zoom === "fit") {
    const stage = elementOf(currentScope(), "stage");
    if (stage) { stage.scrollTop = 0; stage.scrollLeft = 0; }
  }
  const url = await draw(index, css * dpr(), quiet ? 9 : 5);
  if (!url) return;
  // Decoded before it is shown, so the picture and the caret drawn with it change
  // in the same frame, and the old picture stays until then.
  const next = new Image();
  next.src = url;
  try { await next.decode(); } catch { /* shown as it is */ }
  if (token !== stageToken) { URL.revokeObjectURL(url); return; }
  const img = elementOf<HTMLImageElement>(currentScope(), "slide-img");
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

/// Every slide changed (`VS-12`): a theme, the slide size, or several backgrounds.
/// The size is taken again, and the stage and every thumbnail are drawn again.
export function redrawAll(size?: number[] | null): void {
  if (!state.deck) return;
  if (Array.isArray(size) && size[0] > 0 && size[1] > 0) {
    state.deck.width = size[0];
    state.deck.height = size[1];
  }
  generation++;
  dropQueued((m) => m.op === "png" || m.op === "report");
  for (const u of thumbUrls.splice(0)) URL.revokeObjectURL(u);
  buildThumbs();
  markThumb();
  changed();
  void drawStage();
}

/// Slide `index` was edited (`VS-06`): draw it again on the stage, if it is there,
/// and in its thumbnail.
export async function redrawSlide(index: number): Promise<void> {
  if (!state.deck) return;
  if (index === state.current) void drawStage();
  const li = elementOf(currentScope(), "thumbs")?.children[index];
  if (!li) return;
  const url = await draw(index, THUMB_CSS_WIDTH * dpr(), 3);
  if (!url) return;
  thumbUrls.push(url);
  const img = li.querySelector<HTMLImageElement>("img");
  if (!img) return;
  img.src = url;
  img.classList.add("is-drawn");
}

/// The status bar's count of what this slide leaves out, which opens the list.
async function showReport(index: number): Promise<void> {
  const btn = elementOf(currentScope(), "report-btn");
  if (!btn) return;
  try {
    const r = await request({ op: "report", index }, { priority: 4 });
    if (index !== state.current) return;
    const n = (r.lines || []).length;
    btn.hidden = n === 0;
    btn.textContent = n === 1 ? "1 feature not drawn" : `${n} features not drawn`;
  } catch {
    btn.hidden = true;
  }
}

/// Redraw the stage now, after a text edit (`VS-05`). Resolves once it is shown.
export function redraw(opts?: DrawStageOptions): Promise<void> {
  return drawStage(opts);
}

/// Draw slide `i`'s thumbnail again, after an edit changed it.
export async function refreshThumb(i: number): Promise<void> {
  const li = elementOf(currentScope(), "thumbs")?.children[i];
  const img = li?.querySelector<HTMLImageElement>("img");
  if (!img) return;
  const url = await draw(i, THUMB_CSS_WIDTH * dpr(), 1);
  if (!url) return;
  thumbUrls.push(url);
  img.src = url;
  img.classList.add("is-drawn");
}

/// Redraw the stage after its size changed, once the change settles.
export function relayout(): void {
  window.clearTimeout(relayoutTimer);
  relayoutTimer = window.setTimeout(() => { void drawStage(); }, 120);
}

/* ── Navigation ─────────────────────────────────────────────────────────── */

/// Show slide `i`, clamped to the deck.
export function go(i: number): void {
  if (!state.deck) return;
  const next = Math.max(0, Math.min(state.deck.count - 1, i));
  const slideImg = elementOf<HTMLImageElement>(currentScope(), "slide-img");
  if (next === state.current && slideImg?.src) return;
  state.current = next;
  selection.reset(false);
  text.reset();
  markThumb();
  changed();
  void drawStage();
  drawNotes();
}

export function setZoom(z: "fit" | number): void {
  if (!state.deck) return;
  state.zoom = z;
  elementOf(currentScope(), "stage")?.classList.toggle("is-zoomed", z !== "fit");
  changed();
  void drawStage();
}

const ZOOMS = [25, 50, 75, 100, 150, 200, 300] as const;
function stepZoom(dir: number): void {
  if (!state.deck) return;
  const current = state.zoom === "fit" ? (stageCssWidth() / ((state.deck.width / EMU_PER_INCH) * 96)) * 100 : state.zoom;
  const next = dir > 0 ? ZOOMS.find((z) => z > current + 0.5) : [...ZOOMS].reverse().find((z) => z < current - 0.5);
  if (next) setZoom(next);
}

/// A new deck is open: rebuild the pane and show its first slide.
export function load(): void {
  generation++;
  dropQueued((m) => m.op === "png" || m.op === "report");
  for (const u of thumbUrls.splice(0)) URL.revokeObjectURL(u);
  if (stageUrl) { URL.revokeObjectURL(stageUrl); stageUrl = null; }
  elementOf(currentScope(), "slide-img")?.removeAttribute("src");
  const reportBtn = elementOf(currentScope(), "report-btn");
  if (reportBtn) reportBtn.hidden = true;
  const emptyState = elementOf(currentScope(), "empty-state");
  if (emptyState) emptyState.hidden = true;
  const slideFrame = elementOf(currentScope(), "slide-frame");
  if (slideFrame) slideFrame.hidden = false;
  state.current = 0;
  selection.reset(true);
  text.reset();
  buildThumbs();
  markThumb();
  changed();
  void drawStage();
  drawNotes();
  elementOf(currentScope(), "stage")?.focus({ preventScroll: true });
}

/// The slide list changed (`VS-08`: a slide added, deleted or moved, or an undo of
/// one): rebuild the pane for `count` slides and show slide `index`. A deck may be
/// left with no slide, as PowerPoint's: the stage is then empty.
export function reloadList(count: number, index: number): void {
  if (!state.deck) return;
  generation++;
  dropQueued((m) => m.op === "png" || m.op === "report");
  for (const u of thumbUrls.splice(0)) URL.revokeObjectURL(u);
  state.deck.count = count;
  state.current = Math.max(0, Math.min(count - 1, index));
  selection.reset(false);
  text.reset();
  buildThumbs();
  if (!count) {
    if (stageUrl) { URL.revokeObjectURL(stageUrl); stageUrl = null; }
    elementOf(currentScope(), "slide-img")?.removeAttribute("src");
    const slideFrame = elementOf(currentScope(), "slide-frame");
    if (slideFrame) slideFrame.hidden = true;
    const reportBtn = elementOf(currentScope(), "report-btn");
    if (reportBtn) reportBtn.hidden = true;
    changed();
    return;
  }
  const slideFrame = elementOf(currentScope(), "slide-frame");
  if (slideFrame) slideFrame.hidden = false;
  markThumb();
  changed();
  void drawStage();
}

/* ── Slide show ─────────────────────────────────────────────────────────── */

/* ── Slide show (`editor.show.js`, `VS-07`) ───────────────────────────── */

export function showing(): boolean { return show.showing(); }

/// Start the slide show at slide `from`; with `presenterView`, Presenter View too.
export function startShow(from: number, opts?: StartShowOptions): ReturnType<typeof show.start> {
  return show.start(from, opts);
}

/* ── Notes (`VS-07`) ────────────────────────────────────────────────────── */

/// The notes pane under the stage: the current slide's notes, editable
/// (`editor.notes.js`, `UX-011`).
function drawNotes(): void { notes.draw(); }

/* ── Wiring ─────────────────────────────────────────────────────────────── */

const THUMB_KEY_STEPS: Record<string, number> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

export function init(): void {
  const stage = elementOf(currentScope(), "stage");
  const ro = new ResizeObserver(() => { if (state.deck) relayout(); });
  if (stage) ro.observe(stage);
  editorSignal().addEventListener("abort", () => {
    ro.disconnect();
    observer?.disconnect();
    observer = null;
    window.clearTimeout(relayoutTimer);
    for (const u of thumbUrls.splice(0)) URL.revokeObjectURL(u);
    if (stageUrl) { URL.revokeObjectURL(stageUrl); stageUrl = null; }
  }, { once: true });

  elementOf(currentScope(), "zoom-in")?.addEventListener("click", () => stepZoom(1));
  elementOf(currentScope(), "zoom-out")?.addEventListener("click", () => stepZoom(-1));
  elementOf(currentScope(), "zoom-level")?.addEventListener("click", () => setZoom("fit"));
  elementOf(currentScope(), "zoom-fit")?.addEventListener("click", () => setZoom("fit"));
  elementOf(currentScope(), "report-btn")?.addEventListener("click", () => { void reportDialog(state.current); });
  elementOf(currentScope(), "thumbs")?.addEventListener("keydown", (e) => {
    const step = THUMB_KEY_STEPS[e.key];
    if (!step || !state.deck) return;
    e.preventDefault();
    e.stopPropagation();
    go(state.current + step);
  });
  // The stage: a click on the slide's left or right part moves, as a reading view.
  stage?.addEventListener("click", (e) => {
    // In Normal view a click selects a shape (`editor.selection.js`); only the
    // reading view pages by clicking.
    const target = e.target instanceof Element ? e.target : null;
    if (!state.deck || !state.reading || state.zoom !== "fit" || !target?.closest("#slide-frame")) return;
    const frame = elementOf(currentScope(), "slide-frame");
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
    elementOf(currentScope(), "stage")?.focus({ preventScroll: true });
  });
}
