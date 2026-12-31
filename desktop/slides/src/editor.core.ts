// SPDX-License-Identifier: Apache-2.0

// The editor core: its state, the engine client, and the commands it registers.

import { register, run, all as allCommands } from "./commands";
import { queueSync, openBackstage, setContextual } from "./chromeBridge";
import { TEMPLATES } from "./slidesMenus";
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
import { initDialogs, aboutDialog, reportDialog, shortcutsDialog, errorDialog, openModal, closeModal } from "./editor.dialogs";
import { registerFileCommands, initFile } from "./editor.file";
import * as views from "./editor.views";
import * as arrange from "./editor.arrange";
import * as find from "./editor.find";
import * as insert from "./editor.insert";
import * as sections from "./editor.sections";
import { editorSignal, hasSlidesRoot, type SlidesRoot } from "./domRoot";
import { chromeSlice, currentScope, maybeCurrentScope, surfaceOf } from "./scope";
import { setRootClass, setRootData } from "./rootState";
import { slidesHost, type SlidesHost } from "./slidesHost";
import { isModalOpen, setSlidesUi } from "./slidesUiStore";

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

export const state: EditorState = {
  deck: null,
  current: 0,
  zoom: "fit",
  notes: true,
  reading: false,
  engineVersion: "",
};

let worker: Worker | null = null;
let seq = 0;
let inFlight: QueueJob | null = null;
const queue: QueueJob[] = [];
let resizeObserver: ResizeObserver | null = null;

function pump(): void {
  if (!worker || inFlight || !queue.length) return;
  queue.sort((a, b) => b.priority - a.priority || a.id - b.id);
  inFlight = queue.shift() || null;
  if (!inFlight) return;
  worker.postMessage({ id: inFlight.id, ...inFlight.msg }, inFlight.transfer || []);
}

let lastEditsNow = Number.NaN;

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

export function dropQueued(pred: (msg: EngineRequest) => boolean): void {
  for (let i = queue.length - 1; i >= 0; i--) {
    if (pred(queue[i].msg)) queue.splice(i, 1)[0].reject(new Error("superseded"));
  }
}

export function status(text: string): void {
  const scope = maybeCurrentScope();
  if (scope) chromeSlice.set(scope, { statusText: text });
}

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
  setRootClass("html", "misty-slides-reading", state.reading, scope);
  setRootClass("html", "misty-slides-has-deck", !!d, scope);
  document.dispatchEvent(new CustomEvent("misty-slides-changed"));
  queueSync();
}

const EMU_PER_PX = 9525;
function zoomPercent(): number {
  const d = state.deck;
  if (!d) return 100;
  if (state.zoom !== "fit") return state.zoom;
  const w = surfaceOf().slideFrame?.clientWidth || 0;
  return w ? Math.round((w / (d.width / EMU_PER_PX)) * 100) : 100;
}

function showZoom(): void {
  const scope = maybeCurrentScope();
  if (!scope) return;
  chromeSlice.set(scope, { zoomPct: zoomPercent() });
}

let opening = false;

export function openDeck(name: string, bytes: ArrayBuffer | Uint8Array): Promise<void> {
  const buf = bytes instanceof Uint8Array ? bytes.slice().buffer : bytes;
  return load(name, { op: "open", bytes: buf }, [buf], `Misty Slides can't read ${name}. It was read in this browser only, and nothing was uploaded.`);
}

let untitled = 0;
export function newDeck(template?: number): Promise<void> {
  untitled++;
  const msg: EngineRequest = Number.isInteger(template) ? { op: "blank", template } : { op: "blank" };
  return load(`Presentation${untitled}.pptx`, msg, [], "Misty Slides could not start a new presentation.");
}

let openingBlank = false;

async function load(name: string, msg: EngineRequest, transfer: Transferable[], failure: string): Promise<void> {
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

async function deckBytes(): Promise<Uint8Array> {
  const r = await request({ op: "save" }, { priority: 10 });
  if (!r.bytes) throw new Error("no bytes returned");
  return new Uint8Array(r.bytes);
}

const hasDeck = (): boolean => !!state.deck;
const EXPORT_WIDTH_PX = 1920;
const baseName = (): string => (state.deck?.name || "Presentation").replace(/\.[^.]+$/, "");
let busy = false;

async function produce(what: string, msg: EngineRequest, name: string, type: string): Promise<void> {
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
    } catch (e: unknown) {
      status("Saving failed");
      errorDialog("Misty Slides could not finish: saving.", e instanceof Error ? e.message : String(e));
    } finally {
      busy = false;
      changed();
    }
  }
}

export function exportPdf(): Promise<void> {
  return produce("Exporting PDF", { op: "pdf" }, `${baseName()}.pdf`, "application/pdf");
}

export function exportPng(): Promise<void> {
  const index = state.current;
  return produce("Exporting PNG", { op: "png", index, width: EXPORT_WIDTH_PX }, `${baseName()}-slide-${index + 1}.png`, "image/png");
}

function setTheme(v: string): void {
  setRootData("html", "theme", v === "auto" ? null : v);
  try { localStorage.setItem("misty.slides.theme", v); } catch { /* private mode */ }
}

function registerCommands(): void {
  text.registerTextCommands();
  registerDesignCommands();
  register("file.new", { label: "New", run: () => { void newDeck(); } });
  TEMPLATES.forEach((name, i) => register(`file.new.template.${i}`, { label: `New: ${name}`, run: () => { void newDeck(i); } }));
  register("file.open", { label: "Open", shortcut: "Ctrl+O", run: openFilePicker });
  const canProduce = () => hasDeck() && !busy;
  register("file.save", { label: "Save", shortcut: "Ctrl+S", enabled: canProduce, run: () => { void saveDeck(); } });
  register("file.export-pdf", { label: "Create PDF", enabled: canProduce, run: () => { void exportPdf(); } });
  register("file.export-png", { label: "Export Slide as PNG", enabled: canProduce, run: () => { void exportPng(); } });
  register("file.render-report", { label: "What this slide leaves out", enabled: hasDeck, run: () => { void reportDialog(state.current); } });

  register("slide.next", { label: "Next Slide", shortcut: "Page Down", enabled: () => !!state.deck && state.current < state.deck.count - 1, run: () => slides.go(state.current + 1) });
  register("slide.previous", { label: "Previous Slide", shortcut: "Page Up", enabled: () => hasDeck() && state.current > 0, run: () => slides.go(state.current - 1) });
  register("slide.first", { label: "First Slide", shortcut: "Home", enabled: hasDeck, run: () => slides.go(0) });
  register("slide.last", { label: "Last Slide", shortcut: "End", enabled: hasDeck, run: () => { if (state.deck) slides.go(state.deck.count - 1); } });

  const canPresent = () => hasDeck() && !slides.showing();
  register("slideshow.from-beginning", { label: "From Beginning", shortcut: "F5", enabled: canPresent, run: () => { void slides.startShow(0); } });
  register("slideshow.from-current", { label: "From Current Slide", shortcut: "Shift+F5", enabled: canPresent, run: () => { void slides.startShow(state.current); } });
  register("slideshow.presenter-view", { label: "Presenter View", shortcut: "Alt+F5", enabled: canPresent, run: () => { void slides.startShow(0, { presenterView: true }); } });

  register("view.reading", {
    label: "Reading View",
    enabled: hasDeck,
    checked: () => state.reading,
    run: () => {
      const on = !state.reading;
      views.setView("normal");
      state.reading = on;
      changed();
      slides.relayout();
    },
  });
  register("view.notes", { label: "Notes", checked: () => state.notes, run: () => { state.notes = !state.notes; changed(); slides.relayout(); } });
  register("view.zoom", {
    label: "Zoom",
    enabled: hasDeck,
    run: () => {
      const ids = ["view.zoom.fit", "view.zoom.50", "view.zoom.75", "view.zoom.100", "view.zoom.150", "view.zoom.200"];
      const all = allCommands();
      openModal({
        kind: "choices",
        title: "Zoom",
        items: ids.map((id) => ({
          label: all.find((c) => c.id === id)?.label || id,
          active: all.find((c) => c.id === id)?.checked?.() ?? false,
          onPick: () => { closeModal(); run(id); },
        })),
      });
    },
  });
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
  registerFileCommands();

  panes.registerPaneCommands();
  menus.registerMenuCommands();
  register("view.mode.editing", { label: "Editing", checked: () => true, run: () => {} });
}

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
    const mod = e.ctrlKey || e.metaKey;
    if ((mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k" && !selection.selectedNode()) || (e.altKey && !mod && e.key.toLowerCase() === "q")) {
      if (!slides.showing()) {
        e.preventDefault();
        setSlidesUi((s) => ({ commandPaletteOpen: !s.commandPaletteOpen, contextMenu: null, popover: null }));
        return;
      }
    }
    const target = e.target instanceof Element ? e.target : null;
    const idleInput = target?.classList?.contains("text-input") && !text.editing();
    if ((typing(e.target) && !idleInput) || slides.showing()) return;
    if (isModalOpen()) return;
    if (state.deck && arrange.onKey(e)) return;
    if (state.deck && find.onKey(e)) return;
    if (state.deck && insert.onKey(e)) return;
    if (state.deck && selection.onKey(e)) return;
    if (state.deck && build.onKey(e)) return;
    if (state.deck && keys.handle(e)) return;
    if (mod && !e.altKey && (e.key === "o" || e.key === "O")) { e.preventDefault(); openFilePicker(); return; }
    if (mod && !e.altKey && (e.key === "s" || e.key === "S")) { e.preventDefault(); run("file.save"); return; }
    if (e.key === "F5" && !mod) {
      e.preventDefault();
      run(e.altKey ? "slideshow.presenter-view" : e.shiftKey ? "slideshow.from-current" : "slideshow.from-beginning");
      return;
    }
    if (mod || e.altKey || !state.deck) return;
    if (target?.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
    const step = KEY_STEPS[e.key];
    if (step) { e.preventDefault(); slides.go(state.current + step); return; }
    if (e.key === "Home") { e.preventDefault(); slides.go(0); }
    else if (e.key === "End") { e.preventDefault(); slides.go(state.deck.count - 1); }
    else if (e.key === "Escape" && state.reading) { state.reading = false; changed(); slides.relayout(); }
  }, { signal: editorSignal() });
}

export function stopCoreEditor(): void {
  const err = new Error("editor stopped");
  if (inFlight) {
    inFlight.reject(err);
    inFlight = null;
  }
  for (const j of queue.splice(0)) j.reject(err);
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
  try {
    const t = localStorage.getItem("misty.slides.theme");
    if (t && t !== "auto") setRootData("html", "theme", t);
  } catch { /* private mode */ }
  selection.init();
  build.init();
  shapes.init();
  animate.init();
  objects.init();
  picture.init();
  home.init();
  clipboard.init();
  comments.init();
  selpane.init();
  alttext.init();
  views.init();
  arrange.init();
  find.init();
  insert.init();
  sections.init();
  registerCommands();
  initDialogs(request);
  slides.init();
  notes.init();
  text.init();
  initFiles({ onOpen: openDeck });
  initFile();
  const slideFrame = surfaceOf().slideFrame;
  if (slideFrame) {
    resizeObserver = new ResizeObserver(() => showZoom());
    resizeObserver.observe(slideFrame);
  }
  bindKeys();
  menus.init();
  setContextual((kind: string) => {
    if (kind === "table") return objects.tableSelected();
    if (kind === "chart") return objects.chartSelected();
    if (kind === "picture") return picture.pictureSelected();
    return kind === "shape" && !!state.deck && selection.hasSelection() && !objects.tableSelected() && !objects.chartSelected() && !picture.pictureSelected();
  });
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
      .catch((err: unknown) => {
        console.error("[slides] host save failed", err);
      });
  });

  host.bindRemoteBytes?.(async (bytes: Uint8Array) => {
    if (!bytes.byteLength) return;
    const name = state.deck?.name || host.document?.name || "Presentation.pptx";
    await openDeck(name, bytes);
  });
}
