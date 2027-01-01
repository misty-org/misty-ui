// SPDX-License-Identifier: Apache-2.0

import { state, request, status, changed } from "./editor.core";
import { register, run } from "./commands";
import * as slides from "./editor.slides";
import { errorDialog } from "./editor.dialogs";
import * as text from "./editor.text";
import { editorSignal } from "./domRoot";
import { chromeSlice, currentScope, surfaceOf } from "./scope";

export type Point = [number, number];

export interface ShapeBox {
  node: number;
  x: number;
  y: number;
  cx: number;
  cy: number;
  rot: number;
  flags: number;
  part?: number;
  empty?: boolean;
  kids?: ShapeBox[];
}

export interface PaintedShape extends ShapeBox {
  index: number;
}

export interface SnapGuide {
  v: boolean;
  at: number;
  from: number;
  to: number;
}

export interface SnapResult {
  dx: number;
  dy: number;
  guides: SnapGuide[];
}

type Matrix6 = [number, number, number, number, number, number];

interface GhostState {
  el: HTMLDivElement;
  from: Matrix6 | null;
}

interface GroupLevel {
  group: number;
  kids: ShapeBox[];
}

type DragState =
  | { kind: "text" }
  | { kind: "marquee"; start: Point; at: Point; add: boolean; moved?: boolean; guides?: SnapGuide[] }
  | { kind: "group"; start: Point; origins: ShapeBox[]; boxes?: Map<number, ShapeBox>; moved?: boolean; guides?: SnapGuide[] }
  | { kind: "move"; start: Point; origin: ShapeBox; box: ShapeBox; moved?: boolean; guides?: SnapGuide[] }
  | { kind: "resize"; start: Point; origin: ShapeBox; box: ShapeBox; handle: [number, number]; moved?: boolean; guides?: SnapGuide[] }
  | { kind: "rotate"; start: Point; origin: ShapeBox; box: ShapeBox; moved?: boolean; guides?: SnapGuide[] };

const NO_MOVE = 4, NO_RESIZE = 8, NO_ROTATE = 16, KEEP_ASPECT = 32, GROUP = 64, TABLE = 256;
const PLACEHOLDER = 128;
const ROT_UNIT = 60000;
const NUDGE = 76200;
const NUDGE_FINE = 12700;
const MIN_EXTENT = 12700;
const HANDLES: readonly [number, number][] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
const BORDER_PX = 6;
const SNAP_PX = 6;

let shapes: ShapeBox[] = [];
let selected: number | null = null;
let others: number[] = [];
let drag: DragState | null = null;
let undoState: [boolean, boolean] = [false, false];
let shapesToken = 0;
let shapesFor: number | null = null;
let pendingPress: { p: Point; shift: boolean } | null = null;
let levels: GroupLevel[] = [];

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function known(node: number): ShapeBox | null {
  const top = shapes.find((s) => s.node === node);
  if (top) return top;
  for (const l of levels) {
    const k = l.kids.find((s) => s.node === node);
    if (k) return k;
  }
  return null;
}
const shape = (): ShapeBox | null => (selected == null ? null : known(selected));
const chosen = (): ShapeBox[] => {
  const p = shape();
  const rest = others
    .map((n) => shapes.find((s) => s.node === n))
    .filter((s): s is ShapeBox => !!s && s !== p);
  return p ? [...rest, p] : rest;
};
const scale = (): number => {
  const frame = surfaceOf().slideFrame;
  return frame && state.deck ? frame.clientWidth / state.deck.width : 1;
};

function rotateVec(x: number, y: number, deg: number): Point {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r), s = Math.sin(r);
  return [x * c - y * s, x * s + y * c];
}

function pointer(e: { clientX: number; clientY: number }): Point {
  const r = surfaceOf().slideFrame!.getBoundingClientRect();
  const k = scale();
  return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
}

function local(s: ShapeBox, [px, py]: Point): Point {
  return rotateVec(px - (s.x + s.cx / 2), py - (s.y + s.cy / 2), -s.rot);
}

function interior(s: ShapeBox, p: Point): boolean {
  const [lx, ly] = local(s, p);
  const b = BORDER_PX / scale();
  return Math.abs(lx) <= s.cx / 2 - b && Math.abs(ly) <= s.cy / 2 - b;
}

function hit([px, py]: Point, list: ShapeBox[] = shapes): ShapeBox | null {
  const slop = 4 / scale();
  for (let i = list.length - 1; i >= 0; i--) {
    const s = list[i];
    if (covers(s, [px, py], slop)) return s;
  }
  return null;
}

function covers(s: ShapeBox, p: Point, slop: number, depth = 0): boolean {
  const [lx, ly] = local(s, p);
  if (Math.abs(lx) > s.cx / 2 + slop || Math.abs(ly) > s.cy / 2 + slop) return false;
  if (!(s.flags & GROUP) || !s.kids?.length || depth > 16) return true;
  return s.kids.some((k) => covers(k, p, slop, depth + 1));
}

function deepHit(top: ShapeBox | null, p: Point): { found: ShapeBox | null; depth: number } {
  let found = top, depth = 0;
  while (found && depth < levels.length && levels[depth].group === found.node) {
    const kid = hit(p, levels[depth].kids);
    if (!kid) break;
    found = kid;
    depth++;
  }
  return { found, depth };
}

function resized(b: ShapeBox, [hx, hy]: [number, number], p: Point, keepAspect: boolean): ShapeBox {
  const [lx, ly] = local(b, p);
  const ax = (-hx * b.cx) / 2, ay = (-hy * b.cy) / 2;
  let w = hx ? Math.max(MIN_EXTENT, (lx - ax) * hx) : b.cx;
  let h = hy ? Math.max(MIN_EXTENT, (ly - ay) * hy) : b.cy;
  if (keepAspect && hx && hy && b.cx > 0 && b.cy > 0) {
    const k = Math.max(w / b.cx, h / b.cy);
    w = b.cx * k;
    h = b.cy * k;
  }
  const lcx = hx ? ax + (hx * w) / 2 : 0;
  const lcy = hy ? ay + (hy * h) / 2 : 0;
  const [dx, dy] = rotateVec(lcx, lcy, b.rot);
  const cx = b.x + b.cx / 2 + dx, cy = b.y + b.cy / 2 + dy;
  return { ...b, x: cx - w / 2, y: cy - h / 2, cx: w, cy: h };
}

function layer(): HTMLDivElement {
  const s = surfaceOf();
  let l = s.selLayer;
  if (!l || !l.isConnected) {
    l = document.createElement("div");
    l.id = "sel-layer";
    l.className = "sel-layer";
    s.slideFrame!.appendChild(l);
    l.addEventListener("pointerdown", onDown);
    s.selLayer = l;
    l.addEventListener("pointermove", onMove);
    l.addEventListener("pointerup", onUp);
    l.addEventListener("pointercancel", () => { drag = null; dropGhost(); paint(); });
  }
  return l;
}

let frameQueued = false;
function paintSoon(): void {
  if (frameQueued) return;
  frameQueued = true;
  requestAnimationFrame(() => { frameQueued = false; paint(); });
}

function bounds(s: Pick<ShapeBox, "x" | "y" | "cx" | "cy" | "rot">): [number, number, number, number] {
  if (!s.rot) return [s.x, s.y, s.x + s.cx, s.y + s.cy];
  const r = (s.rot * Math.PI) / 180;
  const w = Math.abs(s.cx * Math.cos(r)) + Math.abs(s.cy * Math.sin(r));
  const h = Math.abs(s.cx * Math.sin(r)) + Math.abs(s.cy * Math.cos(r));
  const mx = s.x + s.cx / 2, my = s.y + s.cy / 2;
  return [mx - w / 2, my - h / 2, mx + w / 2, my + h / 2];
}

export function snapMove(
  moving: Pick<ShapeBox, "x" | "y" | "cx" | "cy" | "rot">[],
  others: Pick<ShapeBox, "x" | "y" | "cx" | "cy" | "rot">[],
  [dx, dy]: Point,
  [width, height]: Point,
  tolerance: number,
): SnapResult {
  if (!moving.length) return { dx, dy, guides: [] };
  const all = moving.map(bounds);
  const box: [number, number, number, number] = [
    Math.min(...all.map((b) => b[0])) + dx, Math.min(...all.map((b) => b[1])) + dy,
    Math.max(...all.map((b) => b[2])) + dx, Math.max(...all.map((b) => b[3])) + dy,
  ];
  const xs: [number, number, number][] = [[0, 0, height], [width / 2, 0, height], [width, 0, height]];
  const ys: [number, number, number][] = [[0, 0, width], [height / 2, 0, width], [height, 0, width]];
  for (const o of others) {
    const [l, t, r, b] = bounds(o);
    for (const x of [l, (l + r) / 2, r]) xs.push([x, t, b]);
    for (const y of [t, (t + b) / 2, b]) ys.push([y, l, r]);
  }
  const best = (edges: number[], lines: [number, number, number][]): number | null => {
    let pull: number | null = null;
    for (const e of edges) for (const [at] of lines) {
      const d = at - e;
      if (Math.abs(d) <= tolerance && (pull === null || Math.abs(d) < Math.abs(pull))) pull = d;
    }
    return pull;
  };
  const sx = best([box[0], (box[0] + box[2]) / 2, box[2]], xs);
  const sy = best([box[1], (box[1] + box[3]) / 2, box[3]], ys);
  if (sx !== null) { dx += sx; box[0] += sx; box[2] += sx; }
  if (sy !== null) { dy += sy; box[1] += sy; box[3] += sy; }
  const guides: SnapGuide[] = [];
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.5;
  if (sx !== null) {
    for (const e of [box[0], (box[0] + box[2]) / 2, box[2]]) for (const [at, from, to] of xs) {
      if (near(at, e)) guides.push({ v: true, at, from: Math.min(from, box[1]), to: Math.max(to, box[3]) });
    }
  }
  if (sy !== null) {
    for (const e of [box[1], (box[1] + box[3]) / 2, box[3]]) for (const [at, from, to] of ys) {
      if (near(at, e)) guides.push({ v: false, at, from: Math.min(from, box[0]), to: Math.max(to, box[2]) });
    }
  }
  return { dx, dy, guides };
}

function snapped(origins: ShapeBox[], dx: number, dy: number, e: PointerEvent): SnapResult {
  if (e.altKey || !state.deck) return { dx, dy, guides: [] };
  const moving = new Set(origins.map((o) => o.node));
  const rest = shapes.filter((s) => !moving.has(s.node));
  return snapMove(origins, rest, [dx, dy], [state.deck.width, state.deck.height], SNAP_PX / scale());
}

function paintGuides(l: HTMLElement, guides: SnapGuide[] | undefined, k: number): void {
  for (const g of guides || []) {
    const d = document.createElement("div");
    d.className = g.v ? "sel-guide is-v" : "sel-guide is-h";
    if (g.v) {
      d.style.left = `${g.at * k}px`;
      d.style.top = `${g.from * k}px`;
      d.style.height = `${(g.to - g.from) * k}px`;
    } else {
      d.style.top = `${g.at * k}px`;
      d.style.left = `${g.from * k}px`;
      d.style.width = `${(g.to - g.from) * k}px`;
    }
    l.appendChild(d);
  }
}

let ghost: GhostState | null = null;

function boxMatrix(b: ShapeBox, k: number): Matrix6 {
  const r = (b.rot * Math.PI) / 180;
  const cos = Math.cos(r), sin = Math.sin(r);
  const w = b.cx * k, h = b.cy * k;
  return [cos * w, sin * w, -sin * h, cos * h, (b.x + b.cx / 2) * k, (b.y + b.cy / 2) * k];
}

function invert([a, b, c, d, e, f]: Matrix6): Matrix6 | null {
  const det = a * d - b * c;
  if (!det) return null;
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
}

function multiply([a1, b1, c1, d1, e1, f1]: Matrix6, [a2, b2, c2, d2, e2, f2]: Matrix6): Matrix6 {
  return [a1 * a2 + c1 * b2, b1 * a2 + d1 * b2, a1 * c2 + c1 * d2, b1 * c2 + d1 * d2, a1 * e2 + c1 * f2 + e1, b1 * e2 + d1 * f2 + f1];
}

function makeGhost(origin: ShapeBox): void {
  dropGhost();
  const slideImg = surfaceOf().slideImg;
  const src = slideImg?.currentSrc || slideImg?.src;
  if (!src) return;
  const k = scale();
  const g = document.createElement("div");
  g.className = "sel-ghost";
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  img.draggable = false;
  g.appendChild(img);
  const m = boxMatrix(origin, k);
  const corners: readonly Point[] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const pts = corners.map(([u, v]) => `${m[0] * u + m[2] * v + m[4]}px ${m[1] * u + m[3] * v + m[5]}px`);
  img.style.clipPath = `polygon(${pts.join(", ")})`;
  ghost = { el: g, from: invert(m) };
  layer().prepend(g);
}

function moveGhost(b: ShapeBox): void {
  if (!ghost || !ghost.from) return;
  const t = multiply(boxMatrix(b, scale()), ghost.from);
  ghost.el.style.transform = `matrix(${t.map((v) => v.toFixed(4)).join(",")})`;
}

function dropGhost(): void {
  ghost?.el.remove();
  ghost = null;
}

function dropGhostWhenDrawn(): void {
  const g = ghost;
  if (!g) return;
  ghost = null;
  const img = surfaceOf().slideImg;
  if (!img) { g.el.remove(); return; }
  const done = (): void => { g.el.remove(); img.removeEventListener("load", done); };
  img.addEventListener("load", done);
  setTimeout(done, 3000);
}

let tablePress: ((s: ShapeBox, p: Point) => void) | null = null;
export function onTablePress(f: (s: ShapeBox, p: Point) => void): void { tablePress = f; }

const painters: ((s: PaintedShape | null) => void)[] = [];
export function onPaint(f: (s: PaintedShape | null) => void): void { painters.push(f); }

function paint(): void {
  paintSelection();
  const s = drag || text.editing() || others.length ? null : shape();
  for (const f of painters) f(s ? { ...s, index: state.current } : null);
}

function paintSelection(): void {
  const l = layer();
  for (const el of [...l.children]) if (!el.classList.contains("sel-ghost")) el.remove();
  if (state.reading || !state.deck) return;
  const k = scale();
  for (const s of shapes) {
    if (!s.empty || !(s.flags & PLACEHOLDER) || (text.editing() && s.node === selected)) continue;
    const p = document.createElement("div");
    p.className = "sel-prompt";
    p.style.left = `${s.x * k}px`;
    p.style.top = `${s.y * k}px`;
    p.style.width = `${s.cx * k}px`;
    p.style.height = `${s.cy * k}px`;
    p.style.transform = `rotate(${s.rot}deg)`;
    const label = document.createElement("span");
    label.textContent = "Click to add text";
    p.appendChild(label);
    l.appendChild(p);
  }
  if (drag?.kind === "marquee" && drag.moved) {
    const m = document.createElement("div");
    m.className = "sel-marquee";
    const [x0, y0] = drag.start, [x1, y1] = drag.at;
    m.style.left = `${Math.min(x0, x1) * k}px`;
    m.style.top = `${Math.min(y0, y1) * k}px`;
    m.style.width = `${Math.abs(x1 - x0) * k}px`;
    m.style.height = `${Math.abs(y1 - y0) * k}px`;
    l.appendChild(m);
  }
  if (drag && "moved" in drag && drag.moved && drag.guides) paintGuides(l, drag.guides, k);
  const all = chosen();
  if (all.length > 1) {
    const moved = drag?.kind === "group" && drag.moved ? drag.boxes : null;
    for (const s of all) {
      const b = moved?.get(s.node) || s;
      const box = document.createElement("div");
      box.className = s.node === selected ? "sel-box is-multi is-primary" : "sel-box is-multi";
      box.style.left = `${b.x * k}px`;
      box.style.top = `${b.y * k}px`;
      box.style.width = `${b.cx * k}px`;
      box.style.height = `${b.cy * k}px`;
      box.style.transform = `rotate(${b.rot}deg)`;
      l.appendChild(box);
    }
    return;
  }
  const b = (drag && "box" in drag ? drag.box : null) || shape();
  if (!b) return;
  for (const g of levels) {
    const o = known(g.group);
    if (!o || o.node === b.node) continue;
    const d = document.createElement("div");
    d.className = "sel-box is-group";
    d.style.left = `${o.x * k}px`;
    d.style.top = `${o.y * k}px`;
    d.style.width = `${o.cx * k}px`;
    d.style.height = `${o.cy * k}px`;
    d.style.transform = `rotate(${o.rot}deg)`;
    l.appendChild(d);
  }
  if (ghost && drag) moveGhost(b);
  const box = document.createElement("div");
  box.className = text.editing() ? "sel-box is-editing" : "sel-box";
  box.style.left = `${b.x * k}px`;
  box.style.top = `${b.y * k}px`;
  box.style.width = `${b.cx * k}px`;
  box.style.height = `${b.cy * k}px`;
  box.style.transform = `rotate(${b.rot}deg)`;
  if (!(b.flags & NO_RESIZE)) {
    for (const [hx, hy] of HANDLES) {
      const h = document.createElement("div");
      h.className = "sel-handle";
      h.dataset.handle = `${hx},${hy}`;
      h.style.left = `${((hx + 1) / 2) * 100}%`;
      h.style.top = `${((hy + 1) / 2) * 100}%`;
      h.style.cursor = cursorFor(hx, hy, b.rot);
      box.appendChild(h);
    }
  }
  if (!(b.flags & NO_ROTATE)) {
    const r = document.createElement("div");
    r.className = "sel-rotate";
    r.dataset.handle = "rotate";
    box.appendChild(r);
  }
  l.appendChild(box);
}

function cursorFor(hx: number, hy: number, rot: number): string {
  const names = ["ns-resize", "nesw-resize", "ew-resize", "nwse-resize"];
  const angle = (Math.atan2(hy, hx) * 180) / Math.PI + rot + 90;
  const step = Math.round((((angle % 180) + 180) % 180) / 45) % 4;
  return names[step];
}

function onDown(e: PointerEvent): void {
  if (!state.deck || state.reading || e.button !== 0) return;
  const p = pointer(e);
  const handle = e.target instanceof HTMLElement ? e.target.dataset.handle : undefined;
  const s = chosen().length === 1 ? shape() : null;
  e.preventDefault();
  if (e.currentTarget instanceof HTMLElement) e.currentTarget.setPointerCapture(e.pointerId);
  if (s && handle) {
    text.stop();
    if (handle === "rotate") {
      drag = { kind: "rotate", start: p, origin: s, box: { ...s } };
    } else {
      const [hx, hy] = handle.split(",").map(Number);
      drag = { kind: "resize", start: p, origin: s, box: { ...s }, handle: [hx ?? 0, hy ?? 0] };
    }
    return;
  }
  if (shapesFor !== state.current) {
    pendingPress = { p, shift: e.shiftKey };
    text.hold();
    return;
  }
  press(p, e.shiftKey, e.shiftKey || e.ctrlKey || e.metaKey);
}

function press(p: Point, shift: boolean, add = false): boolean {
  const top = hit(p);
  if (add && !text.editing()) {
    const found = top;
    text.stop();
    if (found) toggleInSelection(found.node);
    else drag = { kind: "marquee", start: p, at: p, add: true };
    surfaceOf().stage?.focus({ preventScroll: true });
    return false;
  }
  if (top && chosen().length > 1 && chosen().some((s) => s.node === top.node)) {
    const found = top;
    text.stop();
    const all = chosen().map((s) => ({ ...s }));
    selected = found.node;
    others = all.map((s) => s.node).filter((n) => n !== found.node);
    drag = { kind: "group", start: p, origins: all };
    surfaceOf().stage?.focus({ preventScroll: true });
    paintSoon();
    return false;
  }
  const { found, depth } = deepHit(top, p);
  levels = levels.slice(0, depth);
  if (found && found.part != null && interior(found, p)) {
    others = [];
    selected = found.node;
    drag = { kind: "text" };
    text.pointerDown(found.part, found.node, p, shift);
    paint();
    changed();
    return true;
  }
  text.stop();
  select(found ? found.node : null);
  if (found && found.flags & GROUP) enterGroup(found);
  if (found && found.flags & TABLE && tablePress && interior(found, p)) {
    tablePress(found, p);
    return false;
  }
  surfaceOf().stage?.focus({ preventScroll: true });
  if (found) drag = { kind: "move", start: p, origin: found, box: { ...found } };
  else drag = { kind: "marquee", start: p, at: p, add: false };
  return false;
}

function toggleInSelection(node: number): void {
  const all = chosen().map((s) => s.node);
  const next = all.includes(node) ? all.filter((n) => n !== node) : [...all, node];
  selected = next.length ? next[next.length - 1] : null;
  others = next.slice(0, -1);
  paintSoon();
  changed();
}

function marqueeSelect(a: Point, b: Point, add: boolean): void {
  const [x0, x1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0])];
  const [y0, y1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
  const inside = shapes.filter((s) => s.x >= x0 && s.y >= y0 && s.x + s.cx <= x1 && s.y + s.cy <= y1).map((s) => s.node);
  const base = add ? chosen().map((s) => s.node) : [];
  const next = [...base, ...inside.filter((n) => !base.includes(n))];
  selected = next.length ? next[next.length - 1] : null;
  others = next.slice(0, -1);
  paint();
  changed();
}

function replayPress(): void {
  const held = pendingPress;
  pendingPress = null;
  if (!held) return;
  const opened = press(held.p, held.shift);
  drag = null;
  text.pointerUp();
  text.release(opened);
}

function onMove(e: PointerEvent): void {
  if (!drag) {
    const l = surfaceOf().selLayer;
    if (!l || !state.deck) return;
    const p = pointer(e);
    const s = deepHit(hit(p), p).found;
    l.style.cursor = !s ? "" : s.part != null && interior(s, p) ? "text" : "move";
    return;
  }
  const p = pointer(e);
  if (drag.kind === "text") { text.pointerMove(p); return; }
  if (drag.kind === "marquee") {
    drag.at = p;
    drag.moved = drag.moved || Math.hypot(p[0] - drag.start[0], p[1] - drag.start[1]) * scale() >= 3;
    paintSoon();
    return;
  }
  if (drag.kind === "group") {
    if (!drag.moved && Math.hypot(p[0] - drag.start[0], p[1] - drag.start[1]) * scale() < 3) return;
    let dx = p[0] - drag.start[0], dy = p[1] - drag.start[1];
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    const movable = drag.origins.filter((o) => !(o.flags & NO_MOVE));
    ({ dx, dy, guides: drag.guides } = snapped(movable, dx, dy, e));
    drag.boxes = new Map(drag.origins.filter((o) => !(o.flags & NO_MOVE)).map((o) => [o.node, { ...o, x: o.x + dx, y: o.y + dy }]));
    drag.moved = true;
    paintSoon();
    return;
  }
  const o = drag.origin;
  if (!drag.moved) {
    const slop = 3 / scale();
    if (drag.kind === "move" && Math.hypot(p[0] - drag.start[0], p[1] - drag.start[1]) < slop) return;
    makeGhost(o);
  }
  if (drag.kind === "move") {
    if (o.flags & NO_MOVE) return;
    let dx = p[0] - drag.start[0], dy = p[1] - drag.start[1];
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    ({ dx, dy, guides: drag.guides } = snapped([o], dx, dy, e));
    drag.box = { ...o, x: o.x + dx, y: o.y + dy };
  } else if (drag.kind === "resize") {
    drag.box = resized(o, drag.handle, p, e.shiftKey || !!(o.flags & KEEP_ASPECT));
  } else {
    const cx = o.x + o.cx / 2, cy = o.y + o.cy / 2;
    let deg = (Math.atan2(p[1] - cy, p[0] - cx) * 180) / Math.PI + 90;
    if (e.shiftKey) deg = Math.round(deg / 15) * 15;
    drag.box = { ...o, rot: ((deg % 360) + 360) % 360 };
  }
  drag.moved = true;
  paintSoon();
}

function onUp(): void {
  const d = drag;
  drag = null;
  if (d?.kind === "text") { text.pointerUp(); return; }
  if (d?.kind === "marquee") { if (d.moved) marqueeSelect(d.start, d.at, d.add); else paint(); return; }
  if (d?.kind === "group") { if (d.moved && d.boxes) void commitMany([...d.boxes.values()]); else select(selected); return; }
  if (!d || !d.moved) { dropGhost(); paint(); return; }
  void commit(d.box);
}

export function noteUndoState(u: unknown): void {
  afterEdit({ undo: u });
}

function afterEdit(r: { undo?: unknown }): void {
  if (Array.isArray(r.undo)) undoState = [!!r.undo[0], !!r.undo[1]];
  chromeSlice.set(currentScope(), { docState: undoState[0] ? "Edited" : "" });
  changed();
}

async function commit(b: ShapeBox): Promise<void> {
  const index = state.current;
  const s = shape();
  if (s) Object.assign(s, b);
  moveGhost(b);
  dropGhostWhenDrawn();
  paint();
  try {
    const r = (await request({
      op: "transform", index, node: b.node,
      x: Math.round(b.x), y: Math.round(b.y), cx: Math.round(b.cx), cy: Math.round(b.cy),
      rot: Math.round(b.rot * ROT_UNIT),
    }, { priority: 9 })) as { undo?: unknown };
    afterEdit(r);
  } catch (e) {
    errorDialog("Misty Slides could not change that shape.", errorMessage(e));
  }
  slides.redrawSlide(index);
}

async function commitMany(boxes: ShapeBox[]): Promise<void> {
  if (!boxes.length) { paint(); return; }
  const index = state.current;
  for (const b of boxes) { const s = shapes.find((x) => x.node === b.node); if (s) Object.assign(s, b); }
  paint();
  const flat: number[] = [];
  for (const b of boxes) flat.push(b.node, Math.round(b.x), Math.round(b.y), Math.round(b.cx), Math.round(b.cy), Math.round(b.rot * ROT_UNIT));
  try {
    const r = (await request({ op: "build", fn: "set_shape_transforms", args: [index, flat] }, { priority: 9 })) as { undo?: unknown };
    afterEdit(r);
  } catch (e) {
    errorDialog("Misty Slides could not move those shapes.", errorMessage(e));
  }
  slides.redrawSlide(index);
}

export async function deleteSelection(): Promise<void> {
  const all = chosen();
  const s = shape();
  if (!s) return;
  const index = state.current;
  try {
    const r = (all.length > 1
      ? await request({ op: "build", fn: "delete_shapes", args: [index, all.map((x) => x.node)] }, { priority: 9 })
      : await request({ op: "delete", index, node: s.node }, { priority: 9 })) as { undo?: unknown };
    afterEdit(r);
    select(null);
    slides.redrawSlide(index);
  } catch (e) {
    status("That shape cannot be deleted yet");
    errorDialog("Misty Slides cannot delete this shape yet.", errorMessage(e));
  }
}

export const undoStep = (): Promise<void> => history("undo");
export const redoStep = (): Promise<void> => history("redo");

let historyPending = 0;

async function history(op: "undo" | "redo"): Promise<void> {
  historyPending += 1;
  try {
    await historyOnce(op);
  } finally {
    historyPending -= 1;
    changed();
  }
}

async function historyOnce(op: "undo" | "redo"): Promise<void> {
  try {
    const r = (await request({ op }, { priority: 9 })) as {
      undo?: unknown;
      count?: unknown;
      slide?: unknown;
      size?: [number, number];
    };
    afterEdit(r);
    const deckCount = state.deck?.count ?? 0;
    const count = typeof r.count === "number" ? r.count : undefined;
    const slide = typeof r.slide === "number" ? r.slide : -1;
    const same = count === undefined || count === deckCount;
    if (slide === -2 && same) { slides.redrawAll(r.size); return; }
    if (count !== undefined && (count !== deckCount || slide < 0)) {
      slides.reloadList(count, slide >= 0 ? slide : state.current);
      return;
    }
    document.dispatchEvent(new CustomEvent("misty-slides-slides-built"));
    if (slide >= 0) {
      if (slide !== state.current) slides.go(slide);
      slides.redrawSlide(slide);
    }
  } catch (e) {
    errorDialog(`Misty Slides could not ${op}.`, errorMessage(e));
  }
}

function nudge(dx: number, dy: number): void {
  const all = chosen().filter((s) => !(s.flags & NO_MOVE));
  if (all.length > 1) { void commitMany(all.map((s) => ({ ...s, x: s.x + dx, y: s.y + dy }))); return; }
  const s = shape();
  if (!s || (s.flags & NO_MOVE)) return;
  void commit({ ...s, x: s.x + dx, y: s.y + dy });
}

export function place(b: Partial<Pick<ShapeBox, "x" | "y" | "cx" | "cy" | "rot">>): void {
  const s = shape();
  if (!s) return;
  void commit({ ...s, ...b });
}

function arrange(how: string): void {
  if (!state.deck) return;
  const all = chosen().filter((s) => !(s.flags & NO_MOVE));
  if (!all.length) return;
  const toSlide = chosen().length === 1;
  const left = toSlide ? 0 : Math.min(...all.map((s) => s.x));
  const top = toSlide ? 0 : Math.min(...all.map((s) => s.y));
  const right = toSlide ? state.deck.width : Math.max(...all.map((s) => s.x + s.cx));
  const bottom = toSlide ? state.deck.height : Math.max(...all.map((s) => s.y + s.cy));
  let out: ShapeBox[];
  if (how === "horizontal" || how === "vertical") {
    const h = how === "horizontal";
    const sorted = [...all].sort((a, b) => (h ? a.x - b.x : a.y - b.y));
    const span = h ? right - left : bottom - top;
    const used = sorted.reduce((n, s) => n + (h ? s.cx : s.cy), 0);
    const gap = sorted.length > 1 ? (span - used) / (sorted.length - 1) : 0;
    let at = h ? left : top;
    out = sorted.map((s) => {
      const b = h ? { ...s, x: at } : { ...s, y: at };
      at += (h ? s.cx : s.cy) + gap;
      return b;
    });
  } else {
    out = all.map((s) => {
      const xs: Record<string, number> = { left, center: (left + right) / 2 - s.cx / 2, right: right - s.cx };
      const ys: Record<string, number> = { top, middle: (top + bottom) / 2 - s.cy / 2, bottom: bottom - s.cy };
      return {
        ...s,
        x: xs[how] ?? s.x,
        y: ys[how] ?? s.y,
      };
    });
  }
  out = out.filter((b) => {
    const s = all.find((x) => x.node === b.node)!;
    return Math.round(s.x) !== Math.round(b.x) || Math.round(s.y) !== Math.round(b.y);
  });
  if (!out.length) { status("Already aligned"); return; }
  if (out.length === 1 && chosen().length === 1) void commit(out[0]); else void commitMany(out);
}

function select(node: number | null): void {
  selected = node;
  others = [];
  if (node == null) levels = [];
  paint();
  changed();
}

export function hasSelection(): boolean { return !!shape(); }
export function allShapes(): ShapeBox[] { return shapesFor === state.current ? shapes : []; }
export function selectedNodes(): number[] { return chosen().map((s) => s.node); }
export function selectedShapes(): ShapeBox[] { return chosen().map((s) => ({ ...s })); }
export function selectNodes(nodes: number[]): void { pendingSelect = nodes.length ? [...nodes] : null; }
export function selectedNode(): number | null { return shape()?.node ?? null; }

export function selectedShape(): ShapeBox | null { return shape(); }

export function selectForMenu(e: MouseEvent): void {
  if (!state.deck || shapesFor !== state.current) return;
  const p = pointer(e);
  const { found, depth } = deepHit(hit(p), p);
  if (found && chosen().some((s) => s.node === found.node)) return;
  if (!found && text.editing()) return;
  text.stop();
  levels = levels.slice(0, depth);
  select(found ? found.node : null);
  if (found && found.flags & GROUP) enterGroup(found);
  surfaceOf().stage?.focus({ preventScroll: true });
}

export function deselect(): void { if (selected != null || others.length) select(null); }

let pendingSelect: number | number[] | null = null;
export function selectNode(node: number): void { pendingSelect = node; }

export async function refresh(): Promise<void> {
  if (!state.deck) return;
  const token = ++shapesToken;
  const index = state.current;
  try {
    const r = (await request({ op: "shapes", index }, { priority: 8 })) as { shapes?: ArrayLike<number> };
    if (token !== shapesToken || index !== state.current) return;
    const next = await boxes(r.shapes ?? [], index);
    const inside: GroupLevel[] = [];
    for (const l of levels) {
      const parent = inside.length ? inside[inside.length - 1].kids : next;
      const g = parent.find((s) => s.node === l.group);
      if (!g) break;
      inside.push({ group: l.group, kids: g.kids || [] });
    }
    if (token !== shapesToken || index !== state.current) return;
    shapes = next;
    levels = inside;
    shapesFor = index;
    if (pendingSelect != null) {
      const list = Array.isArray(pendingSelect) ? pendingSelect : [pendingSelect];
      selected = list[list.length - 1];
      others = list.slice(0, -1);
      pendingSelect = null;
    }
    if (!shape()) selected = null;
    others = others.filter((n) => n !== selected && next.some((s) => s.node === n));
    paint();
    changed();
    replayPress();
  } catch {
    shapes = [];
    pendingPress = null;
    text.release(false);
  }
}

async function boxes(flat: ArrayLike<number>, index: number, depth = 0): Promise<ShapeBox[]> {
  const out: ShapeBox[] = [];
  for (let i = 0; i + 6 < flat.length; i += 7) {
    const node = flat[i], x = flat[i + 1], y = flat[i + 2], cx = flat[i + 3], cy = flat[i + 4], rot = flat[i + 5], flags = flat[i + 6];
    out.push({ node, x, y, cx, cy, rot: rot / ROT_UNIT, flags });
  }
  await Promise.all(out.map(async (s) => {
    if (s.flags & GROUP) { s.kids = depth < 16 ? await kidsOf(index, s.node, depth + 1) : []; return; }
    try {
      const h = (await request({ op: "text", fn: "text_hit", args: [index, s.x + s.cx / 2, s.y + s.cy / 2] }, { priority: 8 })) as { value?: ArrayLike<number> };
      const hv = h.value;
      if (!hv || hv.length < 2 || hv[1] !== s.node) return;
      s.part = hv[0];
      const n = (await request({ op: "text", fn: "text_length", args: [s.part, s.node] }, { priority: 8 })) as { value?: number };
      s.empty = n.value === 0;
    } catch { }
  }));
  return out;
}

async function kidsOf(index: number, group: number, depth: number): Promise<ShapeBox[]> {
  try {
    const r = (await request({ op: "build", fn: "group_shapes", args: [index, group] }, { priority: 8 })) as { value?: ArrayLike<number> };
    return await boxes(r.value ?? [], index, depth);
  } catch {
    return [];
  }
}

function enterGroup(g: ShapeBox): void {
  if (!levels.some((l) => l.group === g.node)) levels.push({ group: g.node, kids: g.kids || [] });
}

export function reset(deckChanged?: boolean): void {
  selected = null;
  others = [];
  levels = [];
  drag = null;
  dropGhost();
  shapes = [];
  shapesFor = null;
  if (deckChanged) undoState = [false, false];
  paint();
}

export function onKey(e: KeyboardEvent): boolean {
  if (text.ownsKeys()) return false;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && !e.altKey && (e.key === "z" || e.key === "Z") && !e.shiftKey) { e.preventDefault(); run("edit.undo"); return true; }
  if (mod && !e.altKey && (e.key === "y" || e.key === "Y" || ((e.key === "z" || e.key === "Z") && e.shiftKey))) { e.preventDefault(); run("edit.redo"); return true; }
  const s = shape();
  if (!s || e.altKey) return false;
  if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); run("shape.delete"); return true; }
  if (e.key === "Escape") { e.preventDefault(); select(null); return true; }
  if (mod && !e.shiftKey && (e.key === "d" || e.key === "D")) { e.preventDefault(); run("edit.duplicate"); return true; }
  if (s.part != null && e.key.length === 1 && !mod && chosen().length === 1) {
    e.preventDefault();
    text.typeInto(s.part, s.node, e.key);
    return true;
  }
  if (e.key === "Tab") {
    e.preventDefault();
    const i = shapes.findIndex((x) => x.node === selected);
    const next = shapes[(i + (e.shiftKey ? shapes.length - 1 : 1)) % shapes.length];
    select(next ? next.node : null);
    return true;
  }
  const step = e.ctrlKey || e.metaKey ? NUDGE_FINE : NUDGE;
  const nudges: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
  };
  const d = nudges[e.key];
  if (d) { e.preventDefault(); nudge(d[0], d[1]); return true; }
  return false;
}

export function init(): void {
  const has = (): boolean => !!state.deck;
  register("edit.undo", { label: "Undo", shortcut: "Ctrl+Z", enabled: () => has() && (undoState[0] || historyPending > 0), run: () => { void history("undo"); } });
  register("edit.redo", { label: "Redo", shortcut: "Ctrl+Y", enabled: () => has() && (undoState[1] || historyPending > 0), run: () => { void history("redo"); } });
  register("shape.delete", { label: "Delete", shortcut: "Delete", enabled: () => has() && !!shape(), run: () => { void deleteSelection(); } });
  const any = (): boolean => has() && !!shape();
  const aligns: [string, string][] = [
    ["left", "Align Left"], ["center", "Align Center"], ["right", "Align Right"],
    ["top", "Align Top"], ["middle", "Align Middle"], ["bottom", "Align Bottom"],
  ];
  for (const [how, label] of aligns) {
    register(`arrange.align-${how}`, { label, enabled: any, run: () => arrange(how) });
  }
  const several = (): boolean => has() && chosen().length > 2;
  register("arrange.distribute-horizontal", { label: "Distribute Horizontally", enabled: several, run: () => arrange("horizontal") });
  register("arrange.distribute-vertical", { label: "Distribute Vertically", enabled: several, run: () => arrange("vertical") });
  register("edit.select-all", {
    label: "Select All", shortcut: "Ctrl+A",
    enabled: () => has() && shapes.length > 0 && !text.editing(),
    run: () => {
      selected = shapes.length ? shapes[shapes.length - 1].node : null;
      others = shapes.slice(0, -1).map((s) => s.node);
      paint();
      changed();
    },
  });
  const nudgeCmds: [string, string, number, number][] = [
    ["shape.nudge-left", "Nudge Left", -NUDGE, 0], ["shape.nudge-right", "Nudge Right", NUDGE, 0],
    ["shape.nudge-up", "Nudge Up", 0, -NUDGE], ["shape.nudge-down", "Nudge Down", 0, NUDGE],
  ];
  for (const [id, label, dx, dy] of nudgeCmds) {
    register(id, { label, enabled: () => { const s = shape(); return has() && !!s && !(s.flags & NO_MOVE); }, run: () => nudge(dx, dy) });
  }
  window.addEventListener("resize", () => paint(), { signal: editorSignal() });
}

export function noteEmpty(node: number, empty: boolean): void {
  const s = shapes.find((x) => x.node === node);
  if (s) s.empty = empty;
}

export { paint as repaint };
