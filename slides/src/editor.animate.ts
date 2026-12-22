// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The Transitions and Animations tabs, and the Animation Pane (`VS-10`).
//
// Transitions (`VS-10`, `UX-004`): the gallery gives the current slide None, Fade,
// Push, Wipe, Split, Reveal, Cut, Uncover, Cover or Zoom at PowerPoint's default
// duration; Effect Options picks its direction (or Smoothly, Through Black); Duration
// changes it; On Mouse Click and After set how the slide advances; Apply To All gives
// every slide this slide's transition; Preview plays it on the slide. Animations: the Animation Styles gallery makes the
// selected shape's effect Appear, Fade or Fly In (None removes it); Add Animation adds
// any of the six this build writes (Appear, Fade, Fly In; Pulse; Disappear, Fade Out)
// after the others; Start sets when the chosen effect starts; Move Earlier and Move
// Later reorder it. The Animation Pane, a pane of the pane host (`UX-011`), lists the order
// and selects, reorders and deletes.
//
// Every verb is a registered command and one engine op with its inverse, so Undo and
// Redo are the shared `edit.undo`/`edit.redo`. Shape names are document text and reach
// the DOM through `textContent` only. The galleries show only what this build writes.

import { register } from "./commands";
import { state, request, changed, status } from "./editor.core";
import { showModal, closeModal, errorDialog } from "./editor.dialogs";
import { icon } from "./ribbon";
import * as slides from "./editor.slides";
import * as selection from "./editor.selection";
import * as host from "./editor.panehost";
import * as show from "./editor.show";
import type { AnimationEffect } from "./editor.show";
import { editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";

export interface EffectDescriptor {
  code: number;
  name: string;
  cls: "Entrance" | "Emphasis" | "Exit";
}

interface TransitionState {
  kind: number;
  ms: number;
  option: number;
  onClick: boolean;
  after: number | null;
}

interface TimingUpdate {
  option?: number;
  ms?: number;
  delay?: number;
}

interface PainterSource {
  node: number;
  index: number;
}

const has = (): boolean => !!state.deck && state.deck.count > 0;
const hasShape = (): boolean => has() && selection.selectedNode() != null;

/// Transition kinds, by the engine's numbers (`TransitionKind::from_code`).
const TRANSITIONS: Record<string, number> = { None: 0, Cut: 1, Fade: 2, Push: 3, Wipe: 4, Split: 5, Cover: 6, Uncover: 7, Zoom: 8, Reveal: 9 };
const TRANSITION_NAMES: Record<number, string> = Object.fromEntries(Object.entries(TRANSITIONS).map(([k, v]) => [v, k]));
const TRANSITION_MS: Record<number, number> = { 0: 0, 1: 0, 2: 700, 3: 1000, 4: 1000, 5: 1500, 6: 1000, 7: 1000, 8: 500, 9: 1000 };
/// Effect Options, by the engine's numbers (`TransitionOption::from_code`), in
/// PowerPoint's words; and which each kind offers, its default first, as the engine's
/// `TransitionKind::options`.
export const TRANSITION_OPTIONS: readonly string[] = ["Smoothly", "Through Black", "From Right", "From Bottom", "From Left", "From Top", "From Bottom-Right", "From Bottom-Left", "From Top-Right", "From Top-Left", "Horizontal Out", "Horizontal In", "Vertical Out", "Vertical In", "In", "Out", "Through Black From Right", "Through Black From Left"];
const SIDES: readonly number[] = [2, 3, 4, 5];
const KIND_OPTIONS: Record<number, readonly number[]> = { 0: [], 1: [0, 1], 2: [0, 1], 3: SIDES, 4: SIDES, 5: [10, 11, 12, 13], 6: [2, 3, 4, 5, 6, 7, 8, 9], 7: [2, 3, 4, 5, 6, 7, 8, 9], 8: [14, 15], 9: [2, 4, 16, 17] };

/// Effects, by the engine's numbers, with their class.
export const EFFECTS: readonly EffectDescriptor[] = [
  { code: 0, name: "Appear", cls: "Entrance" },
  { code: 1, name: "Fade", cls: "Entrance" },
  { code: 2, name: "Fly In", cls: "Entrance" },
  { code: 3, name: "Pulse", cls: "Emphasis" },
  { code: 4, name: "Disappear", cls: "Exit" },
  { code: 5, name: "Fade Out", cls: "Exit" },
  { code: 6, name: "Float In", cls: "Entrance" },
  { code: 7, name: "Wipe", cls: "Entrance" },
  { code: 8, name: "Split", cls: "Entrance" },
  { code: 9, name: "Zoom", cls: "Entrance" },
  { code: 10, name: "Grow/Shrink", cls: "Emphasis" },
  { code: 11, name: "Spin", cls: "Emphasis" },
];
/// Effect Options for an effect, by the engine's numbers (`EffectOption::from_code`),
/// and which each kind offers, its default first, as `EffectKind::options`.
export const EFFECT_OPTIONS: readonly string[] = ["From Bottom", "From Left", "From Right", "From Top", "Vertical Out", "Vertical In", "Horizontal Out", "Horizontal In"];
const EFFECT_KIND_OPTIONS: Record<number, readonly number[]> = { 2: [0, 1, 2, 3], 6: [0, 3], 7: [0, 1, 2, 3], 8: [4, 5, 6, 7] };
const STARTS: readonly string[] = ["On Click", "With Previous", "After Previous"];
const CLASS_NAMES: readonly string[] = ["Other", "Entrance", "Emphasis", "Exit"];

let transition: TransitionState = { kind: 0, ms: 0, option: -1, onClick: true, after: null };   // the current slide's, as read
let list: AnimationEffect[] = [];                          // the current slide's effects
let names = new Map<number, string>();                     // node → shape name
let chosen = -1;                                           // the pane's selected effect
let readFor = -1;                                          // the slide `transition` and `list` describe
let readError = "";

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

async function call(fn: string, args: unknown[] = []): Promise<unknown> {
  const r = await request({ op: "animate", fn, args }, { priority: 9 });
  if (r.undo) selection.noteUndoState(r.undo);
  return r.value;
}

async function guarded(what: string, f: () => Promise<void>): Promise<void> {
  if (!has()) return;
  try {
    await f();
  } catch (e) {
    errorDialog(`Misty Slides could not ${what}.`, errorMessage(e));
  }
}

/// Read the current slide's transition and effects again.
export async function read(): Promise<void> {
  if (!has()) { list = []; readFor = -1; return; }
  const index = state.current;
  readFor = index;
  try {
    const t = (await call("transition_choice", [index])) as ArrayLike<number>;
    transition = { kind: t[0], ms: t[1], option: t[2] === 99 ? -1 : t[2], onClick: t[3] !== 0, after: t[4] > 0 ? t[4] - 1 : null };
    readError = "";
    const v = (await call("slide_animations", [index])) as ArrayLike<number>;
    const next: AnimationEffect[] = [];
    for (let i = 0; i + 10 < v.length; i += 11) {
      next.push({ node: v[i], kind: v[i + 1], cls: v[i + 2], start: v[i + 3], ms: v[i + 4], box: [v[i + 5], v[i + 6], v[i + 7], v[i + 8]], option: v[i + 9], delay: v[i + 10] });
    }
    list = next;
    names = new Map();
    for (const e of list) {
      if (e.node >= 0 && !names.has(e.node)) names.set(e.node, String(await call("shape_name", [index, e.node]) || ""));
    }
  } catch (e) {
    list = [];
    readError = errorMessage(e);
  }
  if (chosen >= list.length) chosen = list.length - 1;
  renderPane();
  changed();
}

async function edited(redraw = true): Promise<void> {
  await read();
  if (redraw) await slides.redrawSlide(state.current);
}

/* ── Transitions ────────────────────────────────────────────────────────── */

function setTransition(kind: number, ms = TRANSITION_MS[kind], option = 99): Promise<void> {
  return guarded("set the transition", async () => {
    await call("set_slide_transition", [state.current, kind, option, ms]);
    await edited(false);
    const opt = transition.option >= 0 && (KIND_OPTIONS[kind] || []).length > 1 ? `, ${TRANSITION_OPTIONS[transition.option]}` : "";
    status(kind ? `Transition: ${TRANSITION_NAMES[kind]}${opt}` : "No transition");
  });
}

function pickTransition(name: string): void {
  if (!(name in TRANSITIONS)) return;
  void setTransition(TRANSITIONS[name]);
}

/// Effect Options: the same effect in another direction, at the same duration.
function setOption(code: number): Promise<void> | undefined {
  if (!(KIND_OPTIONS[transition.kind] || []).includes(code)) return;
  return setTransition(transition.kind, transition.ms || TRANSITION_MS[transition.kind], code);
}

function setAdvance(onClick: boolean, after: number | null): Promise<void> {
  return guarded("set how the slide advances", async () => {
    await call("set_transition_advance", [state.current, onClick, after == null ? 0xffffffff : after]);
    await edited(false);
  });
}

/// Advance Slide After: a time in seconds, or none.
function afterDialog(): void {
  showModal("Advance Slide", (body) => {
    const on = document.createElement("label");
    on.className = "fp-row";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = transition.after != null;
    on.append(box, document.createTextNode(" After"));
    const label = document.createElement("label");
    label.className = "fp-row";
    label.appendChild(document.createTextNode("Seconds"));
    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.max = "86399";
    input.step = "0.25";
    input.className = "fp-input";
    input.value = ((transition.after ?? 0) / 1000).toFixed(2);
    input.addEventListener("input", () => { box.checked = true; });
    label.appendChild(input);
    const ok = document.createElement("button");
    ok.type = "button";
    ok.className = "misty-slides-btn primary";
    ok.textContent = "OK";
    const go = (): void => {
      const sec = Number(input.value);
      if (box.checked && !(sec >= 0 && sec < 86400)) { input.focus(); return; }
      closeModal();
      void setAdvance(transition.onClick, box.checked ? Math.round(sec * 1000) : null);
    };
    ok.addEventListener("click", go);
    input.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") go(); });
    body.append(on, label, ok);
  });
}

/// Preview: the transition into this slide, played on the slide in the editor
/// from the slide before it (from black on the first), as the show plays it.
async function previewTransition(): Promise<void> {
  const index = state.current;
  const frame = elementOf(currentScope(), "slide-frame");
  const now = elementOf<HTMLImageElement>(currentScope(), "slide-img");
  if (!frame || !now?.src || frame.querySelector(".tr-preview")) return;
  let plan: Record<string, unknown>;
  try { plan = await request({ op: "plan" }, { priority: 9 }); } catch (e) { errorDialog("Misty Slides could not preview the transition.", errorMessage(e)); return; }
  const rawPlan = plan.plan as ArrayLike<number>;
  const flags = rawPlan[index * 2] | 0, ms = rawPlan[index * 2 + 1] | 0;
  if (!(flags & 2) || ms <= 0) { status("This slide has no transition to preview"); return; }
  const effects = plan.effects as string[] | undefined;
  const directions = plan.directions as string[] | undefined;
  const effect = effects?.[index] || "", dir = directions?.[index] || "";
  let before: string | null = null;
  if (index > 0) {
    try {
      const r = await request({ op: "png", index: index - 1, width: Math.max(1, Math.round(frame.clientWidth * Math.min(window.devicePixelRatio || 1, 2))) }, { priority: 8 });
      before = URL.createObjectURL(new Blob([r.png as BlobPart], { type: "image/png" }));
    } catch { before = null; }
  }
  if (state.current !== index) { if (before) URL.revokeObjectURL(before); return; }
  const layer = h("div", "tr-preview");
  const base = h("img", "tr-preview-img");
  base.alt = "";
  if (before) base.src = before; else base.hidden = true;
  const over = h("img", "tr-preview-img");
  over.alt = "";
  over.src = now.src;
  layer.append(base, over);
  frame.appendChild(layer);
  const frames = (flags & 4) ? show.transitionFrames(effect, dir) : null;
  const opts: KeyframeAnimationOptions = { duration: ms, easing: "ease-in-out", fill: "forwards" };
  if (frames?.baseOnTop) base.style.zIndex = "2";
  const a = over.animate(frames ? frames.over : [{ opacity: 0 }, { opacity: 1 }], opts);
  if (frames?.base && before) base.animate(frames.base, opts);
  const finish = (): void => { layer.remove(); if (before) URL.revokeObjectURL(before); };
  a.finished.then(finish, finish);
}

function chooser<T>(title: string, items: [string, T, string?][], pick: (value: T) => void): void {
  showModal(title, (body) => {
    const grid = document.createElement("div");
    grid.className = "misty-slides-layouts";
    for (const [label, value, hint] of items) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "misty-slides-btn misty-slides-layout";
      b.textContent = label;
      if (hint) b.title = hint;
      b.addEventListener("click", () => { closeModal(); pick(value); });
      grid.appendChild(b);
    }
    body.appendChild(grid);
  });
}

function transitionGallery(): void {
  chooser("Transition to This Slide", Object.entries(TRANSITIONS).map(([n, k]): [string, number] => [n, k]), (k) => { void setTransition(k); });
}

function durationDialog(title: string, seconds: number, apply: (ms: number) => void): void {
  showModal(title, (body) => {
    const label = document.createElement("label");
    label.className = "fp-row";
    label.appendChild(document.createTextNode("Duration (seconds)"));
    const input = document.createElement("input");
    input.type = "number";
    input.min = "0.01";
    input.max = "59";
    input.step = "0.25";
    input.className = "fp-input";
    input.value = seconds.toFixed(2);
    label.appendChild(input);
    const ok = document.createElement("button");
    ok.type = "button";
    ok.className = "misty-slides-btn primary";
    ok.textContent = "OK";
    const go = (): void => {
      const s = Number(input.value);
      if (!(s > 0 && s < 60)) { input.focus(); return; }
      closeModal();
      apply(Math.round(s * 1000));
    };
    ok.addEventListener("click", go);
    input.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") go(); });
    body.append(label, ok);
  });
}

/* ── Animations ─────────────────────────────────────────────────────────── */

const GALLERY_EFFECTS: Record<string, number> = Object.fromEntries(EFFECTS.filter((e) => e.cls !== "Exit").map((e) => [e.name, e.code]));

function replaceEffect(kind: number): Promise<void> | undefined {
  const node = selection.selectedNode();
  if (node == null) { status("Select a shape on the slide to animate it"); return; }
  return guarded("animate the shape", async () => {
    await call("replace_animation", [state.current, node, kind]);
    await edited();
    if (!host.isOpen("format") && kind >= 0) status(`Animation: ${EFFECTS[kind].name}`);
  });
}

function pickAnimation(name: string): void {
  if (name === "None") { void replaceEffect(-1); return; }
  if (!(name in GALLERY_EFFECTS)) return;
  void replaceEffect(GALLERY_EFFECTS[name]);
}

function addEffect(kind: number, start = 0): Promise<void> | undefined {
  const node = selection.selectedNode();
  if (node == null) return;
  return guarded("add the animation", async () => {
    await call("add_animation", [state.current, node, kind, start]);
    await edited();
    chosen = list.length - 1;
    renderPane();
  });
}

function addAnimationDialog(): void {
  chooser("Add Animation", EFFECTS.map((e): [string, number] => [`${e.name} (${e.cls})`, e.code]), (k) => { void addEffect(k); });
}

/// The effect the Start and Move commands act on: the pane's choice, else the
/// selected shape's first.
function target(): number {
  if (chosen >= 0 && chosen < list.length) return chosen;
  const node = selection.selectedNode();
  return node == null ? -1 : list.findIndex((e) => e.node === node);
}

function setStart(start: number, at = target()): Promise<void> | undefined {
  if (at < 0) return;
  return guarded("set when the animation starts", async () => {
    await call("set_animation_start", [state.current, at, start]);
    await edited(false);
  });
}

function moveEffect(from: number, to: number): Promise<void> | undefined {
  if (from < 0 || to < 0 || to >= list.length || from === to) return;
  return guarded("reorder the animations", async () => {
    await call("move_animation", [state.current, from, to]);
    chosen = to;
    await edited(false);
  });
}

function removeEffect(at: number): Promise<void> | undefined {
  if (at < 0) return;
  return guarded("remove the animation", async () => {
    await call("remove_animation", [state.current, at]);
    await edited();
  });
}

/// Effect Options, Duration and Delay of effect `at` (`UX-006`): built again in its
/// place, one undo step.
function setTiming(at: number, { option = 99, ms, delay }: TimingUpdate): Promise<void> | undefined {
  const e = list[at];
  if (!e || e.kind < 0) return;
  return guarded("change the animation", async () => {
    await call("set_animation", [state.current, at, option, ms ?? e.ms, delay ?? e.delay]);
    await edited(false);
  });
}

const targetEffect = (): AnimationEffect | null => { const t = target(); return t >= 0 && list[t].kind >= 0 ? list[t] : null; };

function secondsDialog(title: string, seconds: number, min: number, apply: (ms: number) => void): void {
  showModal(title, (body) => {
    const label = document.createElement("label");
    label.className = "fp-row";
    label.appendChild(document.createTextNode("Seconds"));
    const input = document.createElement("input");
    input.type = "number";
    input.min = String(min);
    input.max = "59";
    input.step = "0.25";
    input.className = "fp-input";
    input.value = seconds.toFixed(2);
    label.appendChild(input);
    const ok = document.createElement("button");
    ok.type = "button";
    ok.className = "misty-slides-btn primary";
    ok.textContent = "OK";
    const go = (): void => {
      const v = Number(input.value);
      if (!(v >= min && v < 60)) { input.focus(); return; }
      closeModal();
      apply(Math.round(v * 1000));
    };
    ok.addEventListener("click", go);
    input.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") go(); });
    body.append(label, ok);
  });
}

/// Animations > Preview: the slide's effects played on the slide in the editor, in
/// order, each its shape cut from the slide's picture and moved as the show moves it.
let previewing = false;
async function previewAnimations(): Promise<void> {
  const index = state.current;
  const frame = elementOf(currentScope(), "slide-frame");
  const now = elementOf<HTMLImageElement>(currentScope(), "slide-img");
  const shown = list.filter((e) => e.node >= 0);
  if (!frame || !now?.src || !state.deck || previewing || !shown.length) return;
  previewing = true;
  const layer = h("div", "tr-preview");
  layer.style.background = "transparent";
  frame.appendChild(layer);
  try {
    for (const e of shown) {
      if (state.current !== index || !state.deck) break;
      const r = await request({ op: "png-hiding", index, width: Math.max(1, Math.round(frame.clientWidth)), nodes: [e.node] }, { priority: 8 });
      const under = URL.createObjectURL(new Blob([r.png as BlobPart], { type: "image/png" }));
      const base = h("img", "tr-preview-img");
      base.alt = "";
      base.src = under;
      const part = h("img", "tr-preview-img");
      part.alt = "";
      part.src = now.src;
      const [x, y, cx, cy] = e.box;
      const W = state.deck.width, H = state.deck.height;
      const pct = (v: number, of: number): string => `${Math.max(0, Math.min(100, (v / of) * 100))}%`;
      part.style.clipPath = `inset(${pct(y, H)} ${pct(W - x - cx, W)} ${pct(H - y - cy, H)} ${pct(x, W)})`;
      part.style.transformOrigin = `${((x + cx / 2) / W) * 100}% ${((y + cy / 2) / H) * 100}%`;
      layer.textContent = "";
      layer.append(base, part);
      await Promise.all([base.decode().catch(() => {}), part.decode().catch(() => {})]);
      const frames = show.effectFrames(e, W, H);
      if (frames) await part.animate(frames, { duration: Math.max(1, e.ms), delay: e.delay || 0, easing: "ease-out", fill: "both" }).finished.catch(() => {});
      URL.revokeObjectURL(under);
    }
  } catch (err) {
    errorDialog("Misty Slides could not preview the animations.", errorMessage(err));
  } finally {
    layer.remove();
    previewing = false;
  }
}

/// Animation Painter: pick up the selected shape's effects; the next shape selected
/// gets them in place of its own (`UX-006`). Esc or a second click puts it down.
let painterFrom: PainterSource | null = null;
function armPainter(): void {
  if (painterFrom != null) { painterFrom = null; status(""); changed(); return; }
  const node = selection.selectedNode();
  if (node == null || !list.some((e) => e.node === node && e.kind >= 0)) { status("Select an animated shape first"); return; }
  painterFrom = { node, index: state.current };
  status("Animation Painter: click the shape to give these animations to");
  changed();
}
function paintTo(s: { index: number; node: number } | null): void {
  if (!painterFrom || !s || s.index !== painterFrom.index || s.node === painterFrom.node) return;
  const from = painterFrom.node;
  painterFrom = null;
  void guarded("copy the animations", async () => {
    await call("paint_animation", [state.current, from, s.node]);
    await edited(false);
    status("Animations copied");
  });
}

/* ── The Animation Pane ─────────────────────────────────────────────────── */

let pane: HTMLDivElement | null = null;

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string | null,
  text?: string | null,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function smallButton(ic: string, label: string, onClick: () => void): HTMLButtonElement {
  const b = h("button", "fp-close");
  b.type = "button";
  b.title = label;
  b.setAttribute("aria-label", label);
  b.appendChild(icon(ic, 16));
  b.addEventListener("click", onClick);
  return b;
}

function buildPane(body: HTMLElement): void {
  pane = h("div", "anim-pane");
  const tools = h("div", "ap-tools");
  tools.append(
    smallButton("chevron_up", "Move Earlier", () => { void moveEffect(chosen, chosen - 1); }),
    smallButton("chevron_down", "Move Later", () => { void moveEffect(chosen, chosen + 1); }),
    smallButton("eraser", "Remove", () => { void removeEffect(chosen); }),
  );
  const ol = h("ol", "ap-list");
  ol.setAttribute("role", "listbox");
  ol.setAttribute("aria-label", "Animations on this slide");
  ol.tabIndex = 0;
  ol.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" && chosen < list.length - 1) { chosen++; renderPane(); e.preventDefault(); }
    else if (e.key === "ArrowUp" && chosen > 0) { chosen--; renderPane(); e.preventDefault(); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); e.stopPropagation(); void removeEffect(chosen); }
  });
  const none = h("p", "fp-none");
  pane.append(tools, ol, none);
  body.appendChild(pane);
  void read();
}

function renderPane(): void {
  if (!pane) return;
  const ol = pane.querySelector<HTMLOListElement>(".ap-list");
  const none = pane.querySelector<HTMLElement>(".fp-none");
  if (!ol || !none) return;
  ol.textContent = "";
  none.hidden = list.length > 0 && !readError;
  none.textContent = readError ? `This slide's animations cannot be edited here yet. ${readError}` : "Select a shape on the slide, then choose an effect from Animation Styles or Add Animation.";
  let click = 0;
  list.forEach((e, i) => {
    if (e.start === 0) click++;
    const li = h("li", "ap-item");
    li.setAttribute("role", "option");
    li.setAttribute("aria-selected", i === chosen ? "true" : "false");
    li.dataset.cls = CLASS_NAMES[e.cls] || "Other";
    li.appendChild(h("span", "ap-click", e.start === 0 ? String(click) : ""));
    const kind = e.kind >= 0 ? EFFECTS[e.kind].name : "Other effect";
    const who = e.node >= 0 ? (names.get(e.node) || "Shape") : "No shape";
    const label = h("span", "ap-label");
    label.append(h("span", "ap-kind", kind), h("span", "ap-name", who));
    li.appendChild(label);
    const sel = h("select", "ap-start");
    sel.setAttribute("aria-label", "Start");
    STARTS.forEach((s, k) => { const o = h("option", null, s); o.value = String(k); sel.appendChild(o); });
    sel.value = String(e.start);
    sel.addEventListener("change", () => { void setStart(Number(sel.value), i); });
    sel.addEventListener("click", (ev: MouseEvent) => ev.stopPropagation());
    li.appendChild(sel);
    li.title = `${kind}: ${who}, ${STARTS[e.start]}, ${(e.ms / 1000).toFixed(2)} s`;
    li.addEventListener("click", () => {
      chosen = i;
      if (e.node >= 0) selection.selectNode(e.node);
      selection.refresh?.();
      renderPane();
      changed();
    });
    ol.appendChild(li);
  });
}

function openPane(): void { host.open("animation"); }

function closePane(): void { host.close("animation"); }

const paneOpen = (): boolean => host.isOpen("animation");

/* ── Commands ───────────────────────────────────────────────────────────── */

export function init(): void {
  host.registerPane("animation", { title: "Animation Pane", build: buildPane, refresh: () => renderPane(), closed: () => { pane = null; } });
  register("transitions.gallery", { label: "Transitions", enabled: has, pick: pickTransition, selected: () => TRANSITION_NAMES[transition.kind] ?? "", run: transitionGallery });
  const offers = (): readonly number[] => KIND_OPTIONS[transition.kind] || [];
  TRANSITION_OPTIONS.forEach((label, code) => {
    register(`transitions.option.${code}`, {
      label, enabled: () => has() && offers().includes(code), hidden: () => !offers().includes(code),
      checked: () => transition.option === code, run: () => { void setOption(code); },
    });
  });
  register("transitions.effect-options", {
    label: "Effect Options", enabled: () => has() && offers().length > 1,
    run: () => chooser("Effect Options", offers().map((c): [string, number] => [TRANSITION_OPTIONS[c], c]), (c) => { void setOption(c); }),
  });
  register("transitions.preview", { label: "Preview", enabled: () => has() && transition.kind > 1, run: () => { void previewTransition(); } });
  register("transitions.on-click", {
    label: "On Mouse Click", enabled: has, checked: () => transition.onClick,
    run: () => { void setAdvance(!transition.onClick, transition.after); },
  });
  register("transitions.after", {
    label: "After", enabled: has, checked: () => transition.after != null,
    value: () => (transition.after != null ? `${(transition.after / 1000).toFixed(2)}` : ""),
    run: afterDialog,
  });
  register("transitions.timing", {
    label: "Duration", enabled: () => has() && transition.kind > 1,
    value: () => (transition.kind > 1 ? `${(transition.ms / 1000).toFixed(2)}` : ""),
    run: () => durationDialog("Transition Duration", transition.ms / 1000 || 1, (ms) => { void setTransition(transition.kind, ms); }),
  });
  register("transitions.apply-to-all", {
    label: "Apply To All", enabled: () => has() && (state.deck?.count ?? 0) > 1,
    run: () => {
      void guarded("apply the transition to all slides", async () => {
        await call("transition_to_all", [state.current]);
        await edited(false);
        status("Every slide has this slide's transition");
      });
    },
  });
  register("animations.gallery", {
    label: "Animation Styles", enabled: hasShape, pick: pickAnimation, run: addAnimationDialog,
    selected: () => { const n = selection.selectedNode(); const e = list.find((x) => x.node === n); return e && e.kind >= 0 ? EFFECTS[e.kind].name : n == null ? "" : "None"; },
  });
  const effectOffers = (): readonly number[] => { const e = targetEffect(); return e ? EFFECT_KIND_OPTIONS[e.kind] || [] : []; };
  EFFECT_OPTIONS.forEach((label, code) => {
    register(`animations.option.${code}`, {
      label, enabled: () => has() && effectOffers().includes(code), hidden: () => !effectOffers().includes(code),
      checked: () => targetEffect()?.option === code, run: () => { void setTiming(target(), { option: code }); },
    });
  });
  register("animations.effect-options", {
    label: "Effect Options", enabled: () => has() && effectOffers().length > 1,
    run: () => chooser("Effect Options", effectOffers().map((c): [string, number] => [EFFECT_OPTIONS[c], c]), (c) => { void setTiming(target(), { option: c }); }),
  });
  register("animations.timing", {
    label: "Duration", enabled: () => { const e = targetEffect(); return has() && !!e && e.kind !== 0 && e.kind !== 4; },
    value: () => { const e = targetEffect(); return e ? (e.ms / 1000).toFixed(2) : ""; },
    run: () => secondsDialog("Animation Duration", (targetEffect()?.ms || 500) / 1000, 0.01, (ms) => { void setTiming(target(), { ms }); }),
  });
  register("animations.delay", {
    label: "Delay", enabled: () => has() && !!targetEffect(),
    value: () => { const e = targetEffect(); return e ? (e.delay / 1000).toFixed(2) : ""; },
    run: () => secondsDialog("Animation Delay", (targetEffect()?.delay || 0) / 1000, 0, (delay) => { void setTiming(target(), { delay }); }),
  });
  register("animations.preview", { label: "Preview", enabled: () => has() && list.some((e) => e.node >= 0), run: () => { void previewAnimations(); } });
  register("animations.painter", { label: "Animation Painter", enabled: () => has() && (painterFrom != null || !!targetEffect()), checked: () => painterFrom != null, run: armPainter });
  selection.onPaint((s) => paintTo(s));
  const signal = editorSignal();
  document.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Escape" && painterFrom) { painterFrom = null; status(""); changed(); } }, { capture: true, signal });
  register("animations.add", { label: "Add Animation", enabled: hasShape, run: addAnimationDialog });
  register("animations.pane", { label: "Animation Pane", enabled: has, checked: paneOpen, run: () => (paneOpen() ? closePane() : openPane()) });
  register("animations.start", {
    label: "Start", enabled: () => has() && target() >= 0,
    value: () => { const t = target(); return t >= 0 ? STARTS[list[t].start] : ""; },
    run: () => chooser("Start", STARTS.map((s, k): [string, number] => [s, k]), (k) => { void setStart(k); }),
  });
  register("animations.earlier", { label: "Move Earlier", enabled: () => target() > 0, run: () => { void moveEffect(target(), target() - 1); } });
  register("animations.later", { label: "Move Later", enabled: () => { const t = target(); return t >= 0 && t < list.length - 1; }, run: () => { void moveEffect(target(), target() + 1); } });
  register("animations.remove", { label: "Remove Animation", enabled: () => target() >= 0, run: () => { void removeEffect(target()); } });
  // Undo and redo, another slide, another deck: read again.
  document.addEventListener("misty-slides-slides-built", () => { void read(); }, { signal });
  document.addEventListener("misty-slides-changed", () => {
    if (state.deck && readFor !== state.current) { chosen = -1; void read(); }
    else if (!state.deck) readFor = -1;
  }, { signal });
  signal.addEventListener("abort", () => {
    pane = null;
    painterFrom = null;
    list = [];
    names.clear();
    readFor = -1;
  }, { once: true });
}
