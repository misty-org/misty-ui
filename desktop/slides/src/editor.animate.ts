// SPDX-License-Identifier: Apache-2.0

// Transitions, Animations, and Animation Pane state — dialogs & pane rendered in React via `slidesUiSlice`.

import { register } from "./commands";
import { state, request, changed, status } from "./editor.core";
import { openModal, closeModal, errorDialog } from "./editor.dialogs";
import * as slides from "./editor.slides";
import * as selection from "./editor.selection";
import * as host from "./editor.panehost";
import * as show from "./editor.show";
import type { AnimationEffect } from "./editor.show";
import { editorSignal } from "./domRoot";
import { surfaceOf } from "./scope";
import { setSlidesUi } from "./slidesUiStore";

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

const TRANSITIONS: Record<string, number> = { None: 0, Cut: 1, Fade: 2, Push: 3, Wipe: 4, Split: 5, Cover: 6, Uncover: 7, Zoom: 8, Reveal: 9 };
const TRANSITION_NAMES: Record<number, string> = Object.fromEntries(Object.entries(TRANSITIONS).map(([k, v]) => [v, k]));
const TRANSITION_MS: Record<number, number> = { 0: 0, 1: 0, 2: 700, 3: 1000, 4: 1000, 5: 1500, 6: 1000, 7: 1000, 8: 500, 9: 1000 };
export const TRANSITION_OPTIONS: readonly string[] = ["Smoothly", "Through Black", "From Right", "From Bottom", "From Left", "From Top", "From Bottom-Right", "From Bottom-Left", "From Top-Right", "From Top-Left", "Horizontal Out", "Horizontal In", "Vertical Out", "Vertical In", "In", "Out", "Through Black From Right", "Through Black From Left"];
const SIDES: readonly number[] = [2, 3, 4, 5];
const KIND_OPTIONS: Record<number, readonly number[]> = { 0: [], 1: [0, 1], 2: [0, 1], 3: SIDES, 4: SIDES, 5: [10, 11, 12, 13], 6: [2, 3, 4, 5, 6, 7, 8, 9], 7: [2, 3, 4, 5, 6, 7, 8, 9], 8: [14, 15], 9: [2, 4, 16, 17] };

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
export const EFFECT_OPTIONS: readonly string[] = ["From Bottom", "From Left", "From Right", "From Top", "Vertical Out", "Vertical In", "Horizontal Out", "Horizontal In"];
const EFFECT_KIND_OPTIONS: Record<number, readonly number[]> = { 2: [0, 1, 2, 3], 6: [0, 3], 7: [0, 1, 2, 3], 8: [4, 5, 6, 7] };
export const ANIMATION_STARTS: readonly string[] = ["On Click", "With Previous", "After Previous"];
export const ANIMATION_CLASS_NAMES: readonly string[] = ["Other", "Entrance", "Emphasis", "Exit"];

let transition: TransitionState = { kind: 0, ms: 0, option: -1, onClick: true, after: null };
let list: AnimationEffect[] = [];
let names = new Map<number, string>();
let chosen = -1;
let readFor = -1;
let readError = "";

const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

async function call(fn: string, args: unknown[] = []): Promise<unknown> {
  const r = await request({ op: "animate", fn, args }, { priority: 9 });
  if (r.undo) selection.noteUndoState(r.undo);
  return r.value;
}

async function guarded(what: string, f: () => Promise<void>): Promise<void> {
  if (!has()) return;
  try { await f(); } catch (e) { errorDialog(`Misty Slides could not ${what}.`, errorMessage(e)); }
}

function publishPane(): void {
  const namesObj: Record<number, string> = {};
  for (const [k, v] of names) namesObj[k] = v;
  setSlidesUi({
    animations: list.slice(),
    animationNames: namesObj,
    chosenAnimation: chosen,
    animationReadError: readError,
  });
}

export async function read(): Promise<void> {
  if (!has()) { list = []; readFor = -1; publishPane(); return; }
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
  publishPane();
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
  if (name in TRANSITIONS) void setTransition(TRANSITIONS[name]);
}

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

function afterDialog(): void {
  openModal({
    kind: "number",
    title: "Advance Slide",
    label: "Seconds",
    value: Number(((transition.after ?? 0) / 1000).toFixed(2)),
    min: 0,
    max: 86399,
    step: 0.25,
    checkboxLabel: "After",
    checked: transition.after != null,
    onSubmit: (sec, checked) => {
      closeModal();
      void setAdvance(transition.onClick, checked ? Math.round(sec * 1000) : null);
    },
  });
}

async function previewTransition(): Promise<void> {
  const index = state.current;
  const frame = surfaceOf().slideFrame;
  const now = surfaceOf().slideImg;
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
  const layer = document.createElement("div");
  layer.className = "tr-preview";
  const base = document.createElement("img");
  base.className = "tr-preview-img";
  base.alt = "";
  if (before) base.src = before; else base.hidden = true;
  const over = document.createElement("img");
  over.className = "tr-preview-img";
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
  openModal({
    kind: "choices",
    title,
    items: items.map(([label, value, hint]) => ({
      label,
      hint,
      onPick: () => { closeModal(); pick(value); },
    })),
  });
}

function transitionGallery(): void {
  chooser("Transition to This Slide", Object.entries(TRANSITIONS).map(([n, k]): [string, number] => [n, k]), (k) => { void setTransition(k); });
}

function secondsDialog(title: string, seconds: number, min: number, apply: (ms: number) => void): void {
  openModal({
    kind: "number",
    title,
    label: "Duration (seconds)",
    value: Number(seconds.toFixed(2)),
    min,
    max: 59,
    step: 0.25,
    onSubmit: (v) => { closeModal(); apply(Math.round(v * 1000)); },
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
  if (name in GALLERY_EFFECTS) void replaceEffect(GALLERY_EFFECTS[name]);
}

function addEffect(kind: number, start = 0): Promise<void> | undefined {
  const node = selection.selectedNode();
  if (node == null) return;
  return guarded("add the animation", async () => {
    await call("add_animation", [state.current, node, kind, start]);
    await edited();
    chosen = list.length - 1;
    publishPane();
  });
}

function addAnimationDialog(): void {
  chooser("Add Animation", EFFECTS.map((e): [string, number] => [`${e.name} (${e.cls})`, e.code]), (k) => { void addEffect(k); });
}

function target(): number {
  if (chosen >= 0 && chosen < list.length) return chosen;
  const node = selection.selectedNode();
  return node == null ? -1 : list.findIndex((e) => e.node === node);
}

export function selectAnimationIndex(i: number): void {
  chosen = i;
  const e = list[i];
  if (e && e.node >= 0) selection.selectNode(e.node);
  void selection.refresh?.();
  publishPane();
  changed();
}

export function setAnimationStartAt(at: number, start: number): void {
  if (at < 0) return;
  void guarded("set when the animation starts", async () => {
    await call("set_animation_start", [state.current, at, start]);
    await edited(false);
  });
}

export function moveAnimationBy(from: number, to: number): void {
  if (from < 0 || to < 0 || to >= list.length || from === to) return;
  void guarded("reorder the animations", async () => {
    await call("move_animation", [state.current, from, to]);
    chosen = to;
    await edited(false);
  });
}

export function removeAnimationAt(at: number): void {
  if (at < 0) return;
  void guarded("remove the animation", async () => {
    await call("remove_animation", [state.current, at]);
    await edited();
  });
}

function setTiming(at: number, { option = 99, ms, delay }: TimingUpdate): Promise<void> | undefined {
  const e = list[at];
  if (!e || e.kind < 0) return;
  return guarded("change the animation", async () => {
    await call("set_animation", [state.current, at, option, ms ?? e.ms, delay ?? e.delay]);
    await edited(false);
  });
}

const targetEffect = (): AnimationEffect | null => { const t = target(); return t >= 0 && list[t].kind >= 0 ? list[t] : null; };

let previewing = false;
async function previewAnimations(): Promise<void> {
  const index = state.current;
  const frame = surfaceOf().slideFrame;
  const now = surfaceOf().slideImg;
  const shown = list.filter((e) => e.node >= 0);
  if (!frame || !now?.src || !state.deck || previewing || !shown.length) return;
  previewing = true;
  const layer = document.createElement("div");
  layer.className = "tr-preview";
  layer.style.background = "transparent";
  frame.appendChild(layer);
  try {
    for (const e of shown) {
      if (state.current !== index || !state.deck) break;
      const r = await request({ op: "png-hiding", index, width: Math.max(1, Math.round(frame.clientWidth)), nodes: [e.node] }, { priority: 8 });
      const under = URL.createObjectURL(new Blob([r.png as BlobPart], { type: "image/png" }));
      const base = document.createElement("img");
      base.className = "tr-preview-img";
      base.alt = "";
      base.src = under;
      const part = document.createElement("img");
      part.className = "tr-preview-img";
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

const paneOpen = (): boolean => host.isOpen("animation");

export function init(): void {
  host.registerPane("animation", {
    title: "Animation Pane",
    open: () => { void read(); },
    refresh: () => { publishPane(); },
  });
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
    run: () => secondsDialog("Transition Duration", transition.ms / 1000 || 1, 0.01, (ms) => { void setTransition(transition.kind, ms); }),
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
  register("animations.pane", { label: "Animation Pane", enabled: has, checked: paneOpen, run: () => (paneOpen() ? host.close("animation") : host.open("animation")) });
  register("animations.start", {
    label: "Start", enabled: () => has() && target() >= 0,
    value: () => { const t = target(); return t >= 0 ? ANIMATION_STARTS[list[t].start] : ""; },
    run: () => chooser("Start", ANIMATION_STARTS.map((s, k): [string, number] => [s, k]), (k) => { setAnimationStartAt(target(), k); }),
  });
  register("animations.earlier", { label: "Move Earlier", enabled: () => target() > 0, run: () => { moveAnimationBy(target(), target() - 1); } });
  register("animations.later", { label: "Move Later", enabled: () => { const t = target(); return t >= 0 && t < list.length - 1; }, run: () => { moveAnimationBy(target(), target() + 1); } });
  register("animations.remove", { label: "Remove Animation", enabled: () => target() >= 0, run: () => { removeAnimationAt(target()); } });
  document.addEventListener("misty-slides-slides-built", () => { void read(); }, { signal });
  document.addEventListener("misty-slides-changed", () => {
    if (state.deck && readFor !== state.current) { chosen = -1; void read(); }
    else if (!state.deck) readFor = -1;
  }, { signal });
  signal.addEventListener("abort", () => {
    painterFrom = null;
    list = [];
    names.clear();
    readFor = -1;
  }, { once: true });
}
