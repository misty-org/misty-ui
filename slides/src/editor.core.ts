// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The editor core: its state, the engine client, and the commands it registers.
//
// Shaped after Misty Sheets's `webapp/editor.core.js` at `b23c67c` (webapp/README.md):
// one module owns the document state and registers every verb in the command
// registry at boot, and the topic modules (`editor.files.js`, `editor.slides.js`,
// `editor.dialogs.js`) do one job each. Unlike Misty Sheets's, the engine runs in a
// worker (`render.worker.js`), because drawing a slide is the heavy part here and
// a 500-slide deck must not freeze the window while its thumbnails draw.
//
// This is the first vertical slice (owner instruction 44): open a deck and view
// its slides; slice 4 (`VS-04`) adds Save, Export to PDF and the slide as PNG;
// slice 6 (`VS-06`) adds selecting, moving, resizing, rotating and deleting shapes,
// with undo (`editor.selection.js`); slice 5 (`VS-05`) adds editing text
// (`editor.text.js`) over the same undo history; slice 12 (`VS-12`) the Design tab
// (`editor.design.js`).
// Every other PowerPoint command the ribbon names is registered
// disabled, saying so, and arrives working with its own slice.

import { register, run, all as allCommands, registeredIds } from "./commands";
import { start as startRibbon, queueSync, openBackstage, closeBackstage, icon, setContextual } from "./ribbon";
import { TABS, FILE_RAIL, LABELS, TEMPLATES, modelCommandIds, type RibbonItem, type RibbonRowItem } from "./ribbon.model";
import * as menus from "./editor.menus";
import * as panes from "./editor.panes";
import * as comments from "./editor.comments";
import * as selpane from "./editor.selpane";
import * as alttext from "./editor.alttext";
import * as notes from "./editor.notes";
import { initFiles, openFilePicker, download } from "./editor.files";
import * as slides from "./editor.slides";
import * as selection from "./editor.selection";
import * as text from "./editor.text";
import { registerDesignCommands } from "./editor.design";
import * as build from "./editor.build";
import * as shapes from "./editor.shapes";
import * as animate from "./editor.animate";
import * as objects from "./editor.objects";
import * as picture from "./editor.picture";
import * as home from "./editor.home";
import * as clipboard from "./editor.clipboard";
import * as keys from "./editor.keys";
import { initDialogs, aboutDialog, reportDialog, shortcutsDialog, errorDialog, showModal, closeModal } from "./editor.dialogs";
import * as presence from "./editor.presence";
import { registerFileCommands, initFile } from "./editor.file";
import { initDrafts } from "./editor.drafts";
import { initRecent, remember } from "./editor.recent";
import * as views from "./editor.views";
import * as arrange from "./editor.arrange";
import * as find from "./editor.find";
import * as insert from "./editor.insert";
import * as sections from "./editor.sections";
import { htmlEl, editorSignal, hasSlidesRoot, type SlidesRoot } from "./dom_root";
import { chromeSlice, currentScope, elementOf, maybeCurrentScope } from "./scope";
import { setRootClass, setRootData } from "./root_state";
import { slidesHost, type SlidesHost } from "./slides_host";

export interface DeckInfo {
  name: string;
  count: number;
  width: number;
  height: number;
}

export interface EditorState {
  deck: DeckInfo | null;
  current: number;
  zoom: "fit" | number;
  notes: boolean;
  reading: boolean;
  engineVersion: string;
}

export interface EngineRequest {
  op?: string;
  [key: string]: unknown;
}

export interface EngineRequestOptions {
  transfer?: Transferable[];
  priority?: number;
}

export interface EngineResponse {
  id: number;
  ok: boolean;
  error?: string;
  editsNow?: number;
  count?: number;
  width?: number;
  height?: number;
  version?: string;
  png?: ArrayBuffer;
  bytes?: ArrayBuffer;
  lines?: string[];
  notes?: string;
  value?: unknown;
  undo?: number[];
  size?: [number, number];
  shapes?: number[];
  slide?: number;
  edits?: number;
  plan?: number[];
  effects?: Record<number, string>;
  directions?: Record<number, string>;
  advance?: number[];
  themes?: unknown;
  names?: string[];
  icons?: string[];
  list?: unknown[];
  stacks?: string[];
  faces?: Record<string, ArrayBuffer>;
  [key: string]: unknown;
}

interface QueueJob {
  id: number;
  msg: EngineRequest;
  transfer?: Transferable[];
  priority: number;
  resolve: (r: EngineResponse) => void;
  reject: (err: Error) => void;
}

/// The document state. `deck` is `null` until one opens: `{ name, count, width,
/// height }`, the size in EMU.
export const state: EditorState = {
  deck: null,
  current: 0,
  zoom: "fit",          // "fit" or a percentage
  notes: true,
  reading: false,
  engineVersion: "",
};

/* ── The engine client ────────────────────────────────────────────────────
 *
 * One request in the worker at a time, from a queue the page orders: the slide
 * the user is looking at goes before thumbnails, so a click is answered at once
 * even while a long deck's strip is still drawing. */

let worker: Worker | null = null;
let seq = 0;
let inFlight: QueueJob | null = null;
const queue: QueueJob[] = [];          // { id, msg, transfer, priority, resolve, reject }
let resizeObserver: ResizeObserver | null = null;

function pump(): void {
  if (!worker || inFlight || !queue.length) return;
  queue.sort((a, b) => b.priority - a.priority || a.id - b.id);
  inFlight = queue.shift() || null;
  if (!inFlight) return;
  worker.postMessage({ id: inFlight.id, ...inFlight.msg }, inFlight.transfer || []);
}

/// The engine's edit counter in its latest answer (`PAR-01`); `NaN` before any.
let lastEditsNow = Number.NaN;
export function editsNow(): number { return lastEditsNow; }

function startWorker(): void {
  if (worker) return;
  const w = new Worker(new URL("./render.worker.ts", import.meta.url), { type: "module" });
  w.onmessage = (e: MessageEvent<EngineResponse>) => {
    const r = e.data || ({} as EngineResponse);
    if (r.ok && Number.isFinite(r.editsNow)) {
      const nextEdits = r.editsNow as number;
      const prevEdits = lastEditsNow;
      lastEditsNow = nextEdits;
      if (Number.isFinite(prevEdits) && nextEdits > prevEdits) {
        slidesHost()?.changed?.();
      }
    }
    const job = inFlight;
    inFlight = null;
    if (job && job.id === r.id) {
      if (r.ok) job.resolve(r); else job.reject(new Error(r.error || "the engine failed"));
    }
    pump();
  };
  w.onerror = (e: ErrorEvent) => {
    e.preventDefault?.();
    const job = inFlight;
    inFlight = null;
    if (worker === w) {
      w.terminate();
      worker = null;
    }
    const err = new Error("The engine could not start in this browser.");
    if (job) job.reject(err);
    for (const j of queue.splice(0)) j.reject(err);
    if (hasSlidesRoot()) status("The engine could not start in this browser.");
  };
  worker = w;
}

/** Spawns the Slides render worker early so the WebAssembly engine compiles off the main thread. */
export function warmSlidesEngine(): void {
  startWorker();
}

/// Ask the engine for something. `priority`: higher runs first.
export function request<T extends EngineResponse = EngineResponse>(
  msg: EngineRequest,
  { transfer, priority = 0 }: EngineRequestOptions = {},
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    if (!worker) {
      reject(new Error("The engine is not running."));
      return;
    }
    queue.push({
      id: ++seq,
      msg,
      transfer,
      priority,
      resolve: (r) => resolve(r as T),
      reject,
    });
    pump();
  });
}

/// Drop queued requests a newer view has made pointless (thumbnails of a deck
/// that is no longer open). The one in the worker finishes.
export function dropQueued(pred: (msg: EngineRequest) => boolean): void {
  for (let i = queue.length - 1; i >= 0; i--) {
    if (pred(queue[i].msg)) queue.splice(i, 1)[0].reject(new Error("superseded"));
  }
}

/* ── Status ─────────────────────────────────────────────────────────────── */

export function status(text: string): void {
  const scope = maybeCurrentScope();
  if (scope) chromeSlice.set(scope, { statusText: text });
}

/// Repaint everything that reads the state: the registry's controls, the slide
/// indicator, the status bar's buttons.
export function changed(): void {
  const scope = maybeCurrentScope();
  if (!scope) return;
  const d = state.deck;
  chromeSlice.set(scope, {
    slideIndicator: d ? `Slide ${state.current + 1} of ${d.count}` : "",
    notesOpen: state.notes && !state.reading,
    hasDeck: !!d,
  });
  showZoom();
  const cm = allCommands().find((x) => x.id === "review.show-comments");
  const commentsToggle = elementOf<HTMLButtonElement>(scope, "comments-toggle");
  if (commentsToggle) commentsToggle.disabled = !cm || !cm.enabled();
  setRootClass("html", "misty-slides-reading", state.reading, scope);
  setRootClass("html", "misty-slides-has-deck", !!d, scope);
  const viewSwitch = elementOf(scope, "view-switch");
  if (viewSwitch) {
    for (const b of viewSwitch.querySelectorAll<HTMLButtonElement>("button")) {
      const c = allCommands().find((x) => x.id === b.dataset.cmd);
      b.disabled = !c || !c.enabled();
      if (c?.checked) b.setAttribute("aria-pressed", c.checked() ? "true" : "false");
    }
  }
  document.dispatchEvent(new CustomEvent("misty-slides-changed"));
  queueSync();
}

/// The zoom as PowerPoint shows it: a percentage even when fitted, where 100%
/// is the slide at its real size on a 96 dpi screen. On the slider and beside it.
const EMU_PER_PX = 9525;
function zoomPercent(): number {
  const d = state.deck;
  if (!d) return 100;
  if (state.zoom !== "fit") return state.zoom;
  const w = elementOf(currentScope(), "slide-frame")?.clientWidth || 0;
  return w ? Math.round((w / (d.width / EMU_PER_PX)) * 100) : 100;
}
function syncSliderFill(s: HTMLInputElement, val: number): void {
  const min = Number(s.min) || 10;
  const max = Number(s.max) || 400;
  const fill = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
  s.style.setProperty("--zoom-pct", `${fill}%`);
}
function showZoom(): void {
  const scope = maybeCurrentScope();
  if (!scope) return;
  const z = zoomPercent();
  chromeSlice.set(scope, { zoomPct: z });
  const s = elementOf<HTMLInputElement>(scope, "zoom-slider");
  if (!s) return;
  if (document.activeElement !== s) s.value = String(z);
  syncSliderFill(s, Number(s.value));
  s.setAttribute("aria-valuetext", `${z}%${state.zoom === "fit" ? ", fitted to the window" : ""}`);
}

/* ── Opening ────────────────────────────────────────────────────────────── */

let opening = false;

/// Open a deck from its bytes. A deck the engine refuses leaves the one open
/// before in place, as the engine itself does.
export function openDeck(name: string, bytes: ArrayBuffer | Uint8Array): Promise<void> {
  const buf = bytes instanceof Uint8Array ? bytes.slice().buffer : bytes;
  return load(name, { op: "open", bytes: buf }, [buf], `Misty Slides can't read ${name}. It was read in this browser only, and nothing was uploaded.`);
}

/// File > New, and what the editor starts with (`VS-08`): the built-in blank
/// presentation, one title slide, ready to edit, as PowerPoint opens.
let untitled = 0;
export function newDeck(template?: number): Promise<void> {
  untitled++;
  const msg: EngineRequest = Number.isInteger(template) ? { op: "blank", template } : { op: "blank" };
  return load(`Presentation${untitled}.pptx`, msg, [], "Misty Slides could not start a new presentation.");
}

let openingBlank = false;

async function load(name: string, msg: EngineRequest, transfer: Transferable[], failure: string): Promise<void> {
  // A file opened while the starting blank deck loads goes ahead: it lands after it.
  if (opening && !(openingBlank && msg.op === "open")) return;
  opening = true;
  openingBlank = msg.op === "blank";
  status(`Opening ${name}…`);
  const initialScope = maybeCurrentScope();
  if (initialScope) chromeSlice.set(initialScope, { docState: "Opening…" });
  try {
    const r = await request(msg, { transfer, priority: 10 });
    const scope = maybeCurrentScope();
    if (!scope) return;
    state.deck = { name, count: r.count ?? 0, width: r.width ?? 0, height: r.height ?? 0 };
    state.engineVersion = r.version || "";
    state.current = 0;
    chromeSlice.set(scope, { docName: name, docState: "" });
    document.title = `${name} - Misty Slides`;
    status(state.deck.count === 1 ? "1 slide" : `${state.deck.count} slides`);
    slides.load();
  } catch (e: unknown) {
    const scope = maybeCurrentScope();
    if (!scope) return;
    chromeSlice.set(scope, { docState: "" });
    status(state.deck ? `${state.deck.count} slides` : "Ready");
    errorDialog(failure, e instanceof Error ? e.message : String(e));
  } finally {
    opening = false;
    openingBlank = false;
    if (hasSlidesRoot()) changed();
  }
}

/// Open the bytes a shared room started from (`COL-04`): the room's own reading,
/// shown as a new deck. The name stays.
export async function reopen(bytes: Uint8Array): Promise<void> {
  const buf = bytes.slice().buffer;
  const r = await request({ op: "open", bytes: buf }, { transfer: [buf], priority: 10 });
  state.deck = { name: state.deck?.name || "Shared presentation.pptx", count: r.count ?? 0, width: r.width ?? 0, height: r.height ?? 0 };
  state.current = 0;
  slides.load();
  changed();
}

/// The deck's bytes as they stand, through the one writer.
export async function deckBytes(): Promise<Uint8Array> {
  const r = await request({ op: "save" }, { priority: 10 });
  if (!r.bytes) throw new Error("no bytes returned");
  return new Uint8Array(r.bytes);
}

/* ── Commands ───────────────────────────────────────────────────────────── */

const hasDeck = (): boolean => !!state.deck;

/* ── Save and export (`VS-04`) ──────────────────────────────────────────────
 *
 * Each asks the engine for the bytes and hands them to `download`, which the
 * desktop shell intercepts. Save goes through the one writer: unedited, the file
 * comes back byte for byte as it was opened; edited, only the changed nodes differ. */

/// The width a slide is exported at, in pixels: PowerPoint's default, 1920.
const EXPORT_WIDTH_PX = 1920;

const baseName = (): string => (state.deck?.name || "Presentation").replace(/\.[^.]+$/, "");
let busy = false;

async function produce(
  what: string,
  msg: EngineRequest,
  name: string,
  type: string,
  onDone?: () => void,
): Promise<void> {
  if (busy || !state.deck) return;
  busy = true;
  changed();
  status(`${what}…`);
  try {
    const r = await request(msg, { priority: 5 });
    const raw = r.bytes || r.png;
    if (!raw) throw new Error("no bytes returned");
    const written = await download(new Uint8Array(raw), name, type);
    status(written === null ? `${what} cancelled` : `${what}: ${written}`);
    if (written !== null) onDone?.();
  } catch (e: unknown) {
    status(`${what} failed`);
    errorDialog(`Misty Slides could not finish: ${what.toLowerCase()}.`, e instanceof Error ? e.message : String(e));
  } finally {
    busy = false;
    changed();
  }
}

export async function saveDeck(): Promise<void> {
  const name = state.deck?.name || "Presentation.pptx";
  const hostSave = slidesHost()?.save;
  if (hostSave) {
    if (busy || !state.deck) return;
    busy = true;
    changed();
    status("Saving…");
    try {
      const bytes = await deckBytes();
      await hostSave({
        bytes,
        name,
        mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        format: "pptx",
      });
      status(`Saving: ${name}`);
      document.dispatchEvent(new CustomEvent("misty-slides-saved"));
    } catch (e: unknown) {
      status("Saving failed");
      errorDialog("Misty Slides could not finish: saving.", e instanceof Error ? e.message : String(e));
    } finally {
      busy = false;
      changed();
    }
    return;
  }
  // A completed save tells autosave its draft is spent (`SAVE-01`).
  return produce("Saving", { op: "save" }, name, "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    () => document.dispatchEvent(new CustomEvent("misty-slides-saved")));
}

export function exportPdf(): Promise<void> {
  return produce("Exporting PDF", { op: "pdf" }, `${baseName()}.pdf`, "application/pdf");
}

export function exportPng(): Promise<void> {
  const index = state.current;
  return produce("Exporting PNG", { op: "png", index, width: EXPORT_WIDTH_PX }, `${baseName()}-slide-${index + 1}.png`, "image/png");
}
const NOT_YET = "not available yet. This build opens and shows presentations";

function setTheme(v: string): void {
  setRootData("html", "theme", v === "auto" ? null : v);
  try { localStorage.setItem("misty.slides.theme", v); } catch { /* private mode */ }
}

const FALLBACK_LABELS: Record<string, string> = {
  "edit.undo": "Undo",
  "edit.redo": "Redo",
  "home.duplicate-slide": "Duplicate Slide",
  "home.reuse-slides": "Reuse Slides",
  "view.mode.reviewing": "Reviewing",
  "view.mode.viewing": "Viewing",
};

function registerCommands(): void {
  text.registerTextCommands();
  registerDesignCommands();
  register("file.new", { label: "New", run: () => newDeck() });
  // File > New's templates (`PAR-18`): the blank deck in each built-in theme.
  TEMPLATES.forEach((name, i) => register(`file.new.template.${i}`, { label: `New: ${name}`, run: () => newDeck(i) }));
  register("file.open", { label: "Open", shortcut: "Ctrl+O", run: openFilePicker });
  const canProduce = () => hasDeck() && !busy;
  register("file.save", { label: "Save", shortcut: "Ctrl+S", enabled: canProduce, run: saveDeck });
  register("file.export-pdf", { label: "Create PDF", enabled: canProduce, run: exportPdf });
  register("file.export-png", { label: "Export Slide as PNG", enabled: canProduce, run: exportPng });
  register("file.render-report", { label: "What this slide leaves out", enabled: hasDeck, run: () => reportDialog(state.current) });

  register("slide.next", { label: "Next Slide", shortcut: "Page Down", enabled: () => !!state.deck && state.current < state.deck.count - 1, run: () => slides.go(state.current + 1) });
  register("slide.previous", { label: "Previous Slide", shortcut: "Page Up", enabled: () => hasDeck() && state.current > 0, run: () => slides.go(state.current - 1) });
  register("slide.first", { label: "First Slide", shortcut: "Home", enabled: hasDeck, run: () => slides.go(0) });
  register("slide.last", { label: "Last Slide", shortcut: "End", enabled: hasDeck, run: () => { if (state.deck) slides.go(state.deck.count - 1); } });

  // Presenting (`VS-07`, `editor.show.js`).
  const canPresent = () => hasDeck() && !slides.showing();
  register("slideshow.from-beginning", { label: "From Beginning", shortcut: "F5", enabled: canPresent, run: () => slides.startShow(0) });
  register("slideshow.from-current", { label: "From Current Slide", shortcut: "Shift+F5", enabled: canPresent, run: () => slides.startShow(state.current) });
  register("slideshow.presenter-view", { label: "Presenter View", shortcut: "Alt+F5", enabled: canPresent, run: () => slides.startShow(0, { presenterView: true }) });

  // Normal, Outline View, Slide Sorter and Notes Page are `editor.views.js`'s (`UX-006`).
  register("view.reading", { label: "Reading View", enabled: hasDeck, checked: () => state.reading, run: () => { const on = !state.reading; views.setView("normal"); state.reading = on; changed(); slides.relayout(); } });
  register("view.notes", { label: "Notes", checked: () => state.notes, run: () => { state.notes = !state.notes; changed(); slides.relayout(); } });
  // The button drops the menu; run from search, it opens the same choices as a dialog
  // (`UX-006`: no command runs nothing).
  register("view.zoom", { label: "Zoom", enabled: hasDeck, run: () => showModal("Zoom", (body) => {
    const grid = document.createElement("div");
    grid.className = "misty-slides-layouts";
    for (const id of ["view.zoom.fit", "view.zoom.50", "view.zoom.75", "view.zoom.100", "view.zoom.150", "view.zoom.200"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "misty-slides-btn misty-slides-layout";
      b.textContent = allCommands().find((c) => c.id === id)?.label || id;
      b.addEventListener("click", () => { closeModal(); run(id); });
      grid.appendChild(b);
    }
    body.appendChild(grid);
  }) });
  register("view.zoom.fit", { label: "Fit to Window", enabled: hasDeck, checked: () => state.zoom === "fit", run: () => slides.setZoom("fit") });
  for (const z of [50, 75, 100, 150, 200]) {
    register(`view.zoom.${z}`, { label: `${z}%`, enabled: hasDeck, checked: () => state.zoom === z, run: () => slides.setZoom(z) });
  }
  for (const [v, label] of [["auto", "Automatic"], ["light", "Light"], ["dark", "Dark"]] as const) {
    register(`view.theme.${v}`, { label: `Theme: ${label}`, run: () => setTheme(v) });
  }

  register("help.keyboard-shortcuts", { label: "Keyboard Shortcuts", run: shortcutsDialog });
  register("help.about", { label: "About Misty Slides", run: () => aboutDialog(state.engineVersion) });
  register("file.info", { label: "Info", run: () => openBackstage("Info") });
  // Rename, Save As, Download a Copy, Advanced Properties and Print (`FILE-01`).
  registerFileCommands();

  // The shell's own verbs (`UX-003`, docs/53): the Format Shape pane, the
  // editing mode, and the context menu.
  panes.registerPaneCommands();
  menus.registerMenuCommands();
  register("view.mode.editing", { label: "Editing", checked: () => true, run: () => {} });

  // Every other command PowerPoint has and this build does not: present, and
  // disabled with the reason, never faked (owner, 2026-11-08).
  const labels = new Map<string, string>(Object.entries(LABELS));
  const walk = (it: RibbonItem | RibbonRowItem): void => {
    if (it.kind === "rows") { it.rows.forEach((r) => r.forEach(walk)); return; }
    if (!labels.has(it.id)) labels.set(it.id, it.label.replace(/\s*\(.*\)\s*$/, ""));
  };
  for (const t of TABS) for (const g of t.groups) g.items.forEach(walk);
  for (const r of FILE_RAIL) for (const s of r.sections || []) for (const it of s.items) if (!labels.has(it.id)) labels.set(it.id, it.label);
  // Every registered id, hidden ones too: a verb hidden for now (an Effect Options
  // choice the slide's effect lacks) is still built.
  const built = new Set<string>([...registeredIds(), ...allCommands().map((c) => c.id)]);
  for (const id of [...modelCommandIds(), "edit.undo", "edit.redo", "home.duplicate-slide", "home.reuse-slides", "view.mode.reviewing", "view.mode.viewing"]) {
    if (built.has(id)) continue;
    const label = labels.get(id) || FALLBACK_LABELS[id] || id;
    register(id, { label, enabled: () => false, reason: NOT_YET, run: () => {} });
  }
}

/* ── Keys ───────────────────────────────────────────────────────────────── */

function typing(t: EventTarget | null): boolean {
  return t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
}

const KEY_STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  PageDown: 1,
  " ": 1,
  ArrowLeft: -1,
  ArrowUp: -1,
  PageUp: -1,
};

function bindKeys(): void {
  document.addEventListener("keydown", (e) => {
    const target = e.target instanceof Element ? e.target : null;
    // The text box's hidden input keeps focus a moment after the box closes; its keys
    // are the stage's then (`UX-003`).
    const idleInput = target?.classList?.contains("text-input") && !text.editing();
    if ((typing(e.target) && !idleInput) || slides.showing()) return;
    const modal = elementOf(currentScope(), "misty-slides-modal");
    if ((modal && !modal.hidden) || htmlEl().classList.contains("misty-slides-backstage-open")) return;
    // Undo and redo anywhere; with a shape selected, its keys come first (`VS-06`).
    if (state.deck && !target?.closest(".misty-slides-ribbon, .rb-pop") && arrange.onKey(e)) return;
    if (state.deck && find.onKey(e)) return;
    if (state.deck && insert.onKey(e)) return;
    if (state.deck && !target?.closest(".misty-slides-ribbon, .rb-pop") && selection.onKey(e)) return;
    const mod = e.ctrlKey || e.metaKey;
    if (state.deck && !target?.closest(".misty-slides-ribbon, .rb-pop") && build.onKey(e)) return;
    // PowerPoint's shortcuts, over the browser's own (`PAR-13`, `editor.keys.js`).
    if (state.deck && !target?.closest(".rb-pop") && keys.handle(e)) return;
    if (mod && !e.altKey && (e.key === "o" || e.key === "O")) { e.preventDefault(); openFilePicker(); return; }
    if (mod && !e.altKey && (e.key === "s" || e.key === "S")) { e.preventDefault(); run("file.save"); return; }
    if (e.key === "F5" && !mod) {
      e.preventDefault();
      run(e.altKey ? "slideshow.presenter-view" : e.shiftKey ? "slideshow.from-current" : "slideshow.from-beginning");
      return;
    }
    if (mod || e.altKey || !state.deck) return;
    // Over the ribbon's own controls the arrows are theirs.
    if (target?.closest(".misty-slides-ribbon, .rb-pop")) return;
    // Space and Enter on a focused button press it; they are not "next slide".
    if (target?.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
    const step = KEY_STEPS[e.key];
    if (step) { e.preventDefault(); slides.go(state.current + step); return; }
    if (e.key === "Home") { e.preventDefault(); slides.go(0); }
    else if (e.key === "End") { e.preventDefault(); slides.go(state.deck.count - 1); }
    else if (e.key === "Escape" && state.reading) { state.reading = false; changed(); slides.relayout(); }
  }, { signal: editorSignal() });
}

/* ── Status bar ─────────────────────────────────────────────────────────── */

/// PowerPoint's view buttons at the right of the status bar, each a command.
function buildStatusBar(): void {
  const scope = currentScope();
  const viewSwitch = elementOf(scope, "view-switch");
  if (viewSwitch) {
    for (const [id, ic, label] of [
      ["view.normal", "tab_desktop_multiple", "Normal"],
      ["view.slide-sorter", "grid", "Slide Sorter"],
      ["view.reading", "book_open", "Reading View"],
      ["slideshow.from-current", "play", "Slide Show (Shift+F5)"],
    ] as const) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bar-btn";
      b.dataset.cmd = id;
      b.title = label;
      b.setAttribute("aria-label", label.replace(/\s*\(.*\)$/, ""));
      b.appendChild(icon(ic, 16));
      b.addEventListener("click", () => { run(id); changed(); });
      viewSwitch.appendChild(b);
    }
  }
  elementOf(scope, "zoom-fit")?.appendChild(icon("zoom_fit", 16));
  const notesToggle = elementOf(scope, "notes-toggle");
  if (notesToggle) {
    notesToggle.prepend(icon("document", 14));
    notesToggle.addEventListener("click", () => run("view.notes"));
  }
  const commentsToggle = elementOf(scope, "comments-toggle");
  if (commentsToggle) {
    commentsToggle.prepend(icon("comment", 14));
    commentsToggle.addEventListener("click", () => run("review.show-comments"));
  }
  // The zoom slider: drag to any percentage, as PowerPoint's. It applies on
  // release and on keys, so a drag does not redraw the slide at every step.
  const slider = elementOf<HTMLInputElement>(scope, "zoom-slider");
  if (slider) {
    slider.addEventListener("change", () => { slides.setZoom(Number(slider.value)); });
    slider.addEventListener("input", () => {
      chromeSlice.set(scope, { zoomPct: Number(slider.value) });
      syncSliderFill(slider, Number(slider.value));
    });
  }
  const slideFrame = elementOf(scope, "slide-frame");
  if (slideFrame) {
    resizeObserver = new ResizeObserver(() => showZoom());
    resizeObserver.observe(slideFrame);
  }
}

/* ── Boot and teardown ──────────────────────────────────────────────────── */

export function stopCoreEditor(): void {
  const err = new Error("editor stopped");
  if (inFlight) {
    inFlight.reject(err);
    inFlight = null;
  }
  for (const j of queue.splice(0)) j.reject(err);
  // Keep the worker warm across editor mounts so the 17 MB WASM engine doesn't
  // re-download and re-compile on every presentation open. Stale responses from
  // rejected jobs are ignored by `r.id === job.id` in `onmessage`.
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  state.deck = null;
  state.current = 0;
  state.zoom = "fit";
  state.notes = true;
  state.reading = false;
  state.engineVersion = "";
  lastEditsNow = Number.NaN;
  opening = false;
  openingBlank = false;
  busy = false;
}

export async function bootCoreEditor(root: SlidesRoot, host: SlidesHost): Promise<void> {
  startWorker();
  /// What the desktop app's bridge calls (`desktop/src/main.rs`, `VS-03`): a file
  /// the operating system handed over opens through the same `openDeck`.
  (globalThis as unknown as {
    mistySlidesEditor?: { openDeck: typeof openDeck; newDeck: typeof newDeck; runCommand: typeof run };
  }).mistySlidesEditor = { openDeck, newDeck, runCommand: run };

  try {
    const t = (localStorage.getItem("misty.slides.theme") ?? localStorage.getItem("op.theme"));
    if (t && t !== "auto") setRootData("html", "theme", t);
  } catch { /* private mode */ }
  selection.init();
  build.init();
  shapes.init();   // Insert > Shapes, adjust handles, Shape Format (`SHAPE-01`)
  animate.init();
  objects.init();
  picture.init();  // Picture Format: Crop, Reset Picture, Picture Styles (`UX-003`)
  home.init();       // the Home tab's Font and Paragraph groups (`UX-003`)
  clipboard.init();  // Cut, Copy, Paste and Duplicate (`UX-003`)
  comments.init();   // the Comments pane and markers (`UX-011`)
  selpane.init();    // the Selection Pane (`UX-011`)
  alttext.init();    // the Alt Text pane (`PAR-44`)
  views.init();      // Outline View, Slide Sorter, Notes Page (`UX-006`)
  arrange.init();    // Arrange: order, rotate, flip (`UX-006`)
  find.init();       // Find, Replace, Reset Slide (`UX-006`)
  insert.init();     // Insert > Symbol, WordArt, Link (`UX-006`)
  sections.init();   // Home > Section (`UX-006`)
  registerCommands();
  presence.init();
  initDialogs(request);
  slides.init();
  notes.init();      // the notes pane, editable (`UX-011`)
  text.init();
  // A deck opened from this device is kept for File > Open's Recent list (`PAR-19`):
  // copied first, as opening hands the bytes to the engine.
  initFiles({ onOpen: async (name, bytes) => {
    const kept = new Uint8Array(bytes.slice(0));
    await openDeck(name, bytes);
    if (!slidesHost() && state.deck?.name === name) void remember(name, kept);
  } });
  if (!slidesHost()) initRecent(closeBackstage);
  initFile();
  buildStatusBar();
  bindKeys();
  menus.init();
  setContextual((kind: string) => {
    if (kind === "table") return objects.tableSelected();
    if (kind === "chart") return objects.chartSelected();
    if (kind === "picture") return picture.pictureSelected();
    return kind === "shape" && !!state.deck && selection.hasSelection() && !objects.tableSelected() && !objects.chartSelected() && !picture.pictureSelected();
  });
  const workspace = elementOf(currentScope(), "workspace");
  if (workspace) await startRibbon(workspace);
  if (root.signal.aborted) return;
  changed();
  status("Ready");

  const doc = host.document;
  if (doc && doc.bytes.byteLength > 0) {
    await openDeck(doc.name || "Presentation.pptx", doc.bytes);
  } else if (doc && doc.name) {
    await newDeck();
    if (!root.signal.aborted && state.deck) {
      state.deck.name = doc.name;
      chromeSlice.set(currentScope(), { docName: doc.name });
      changed();
    }
  } else if (!state.deck && !opening) {
    // As PowerPoint: start on a new blank presentation, unless a file is already
    // arriving (the desktop shell's, or one dropped while the engine started).
    await newDeck();
  }
  if (root.signal.aborted) return;

  host.bindSave?.(() => {
    if (!state.deck || !host.save) return;
    const name = state.deck.name || "Presentation.pptx";
    void deckBytes()
      .then((bytes) => host.save?.({
        bytes,
        name,
        mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        format: "pptx",
      }))
      .then(() => {
        document.dispatchEvent(new CustomEvent("misty-slides-saved"));
      })
      .catch((err: unknown) => {
        console.error("[slides] host save failed", err);
      });
  });

  host.bindRemoteBytes?.(async (bytes: Uint8Array) => {
    if (!bytes.byteLength) return;
    const name = state.deck?.name || host.document?.name || "Presentation.pptx";
    await openDeck(name, bytes);
  });

  if (!slidesHost()) {
    presence.joinFromLink();
    // Autosave and the recovery bar (`SAVE-01`): after the first deck, so a draft from an
    // earlier session is offered beside it, never applied by itself.
    void initDrafts();
  }
}
