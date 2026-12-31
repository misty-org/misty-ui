// SPDX-License-Identifier: Apache-2.0

// Shape gallery, Shape Fill, Shape Outline, Shape Styles (popovers via `slidesUiSlice`),
// plus stage shape-drawing preview and yellow adjust handles on the slide canvas.

import { register } from "./commands";
import { state, request, status, changed } from "./editor.core";
import { queueSync } from "./chromeBridge";
import { errorDialog } from "./editor.dialogs";
import * as slides from "./editor.slides";
import * as selection from "./editor.selection";
import { withOthers } from "./shapes.catalog";
import { editorSignal } from "./domRoot";
import { surfaceOf } from "./scope";
import { setSlidesUi } from "./slidesUiStore";

export interface ShapeCatalogItem {
  prst: string;
  name: string;
  ends?: number;
  line?: boolean;
}

export interface ShapeCatalogGroup {
  name: string;
  lines?: boolean;
  items: ShapeCatalogItem[];
}

interface Catalogue {
  groups: ShapeCatalogGroup[];
  icons: Map<string, string>;
}

interface DragBox {
  x: number;
  y: number;
  cx: number;
  cy: number;
  flipH: boolean;
  flipV: boolean;
}

interface DrawingState {
  start: [number, number];
  end: [number, number];
  px: [number, number];
  shift?: boolean;
}

interface AdjustGesture {
  index: number;
  node: number;
  handle: number;
  first: boolean;
  pending: [number, number] | null;
  busy: boolean;
  ending?: boolean;
  el: HTMLDivElement;
}

const SVG = "http://www.w3.org/2000/svg";
const EMU_PER_INCH = 914400;
export const SHAPE_ICON_UNITS = 32;
const RECENT_KEY = "misty.slides.shapes.recent";
const RECENT_MAX = 12;
const GROUP_BIT = 64;
const CONNECTORS = new Set(["line", "lineInv", "straightConnector1", "bentConnector2", "bentConnector3",
  "bentConnector4", "bentConnector5", "curvedConnector2", "curvedConnector3", "curvedConnector4", "curvedConnector5"]);

let catalogue: Catalogue | null = null;
let tool: ShapeCatalogItem | null = null;
let sel: selection.PaintedShape | null = null;

const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const hasSlide = (): boolean => !!state.deck && state.deck.count > 0;
const formattable = (): boolean => hasSlide() && !!sel && !(sel.flags & GROUP_BIT);
const isLine = (prst: string): boolean => CONNECTORS.has(prst);

async function call<T = unknown>(fn: string, args: unknown[]): Promise<{ value: T; undo?: unknown }> {
  const r = (await request({ op: "build", fn, args }, { priority: 9 })) as { value: T; undo?: unknown };
  selection.noteUndoState(r.undo);
  return r;
}

async function load(): Promise<Catalogue> {
  if (catalogue) return catalogue;
  const r = (await request({ op: "icons", size: SHAPE_ICON_UNITS }, { priority: 9 })) as { names: string[]; icons: string[] };
  const icons = new Map<string, string>();
  r.names.forEach((n, i) => icons.set(n, r.icons[i]));
  catalogue = { groups: withOthers(r.names), icons };
  return catalogue;
}

function iconSvg(data: string | undefined, px = 22): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", `-2 -2 ${SHAPE_ICON_UNITS + 4} ${SHAPE_ICON_UNITS + 4}`);
  svg.setAttribute("width", String(px));
  svg.setAttribute("height", String(px));
  svg.setAttribute("aria-hidden", "true");
  const fillOpacities: Record<string, string> = { f: "0.12", l: "0.04", L: "0.08", d: "0.4", D: "0.25" };
  for (const line of (data || "").split("\n")) {
    if (line.length < 3) continue;
    const d = line.slice(3);
    if (!/^[MLQCZ0-9 .\-]*$/.test(d)) continue;
    const p = document.createElementNS(SVG, "path");
    p.setAttribute("d", d);
    const fill = line[0], stroke = line[1] === "s";
    p.setAttribute("fill", fill === "n" ? "none" : "currentColor");
    p.setAttribute("fill-opacity", fillOpacities[fill] || "0");
    p.setAttribute("stroke", stroke ? "currentColor" : "none");
    p.setAttribute("stroke-width", "1.4");
    p.setAttribute("vector-effect", "non-scaling-stroke");
    p.setAttribute("stroke-linejoin", "round");
    svg.appendChild(p);
  }
  return svg;
}

function isShapeItem(v: unknown): v is ShapeCatalogItem {
  if (typeof v !== "object" || v === null) return false;
  const o = v as { prst?: unknown; name?: unknown };
  return typeof o.prst === "string" && typeof o.name === "string";
}

function recent(): ShapeCatalogItem[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(v) ? v.filter(isShapeItem).slice(0, RECENT_MAX) : [];
  } catch {
    return [];
  }
}

function remember(item: ShapeCatalogItem): void {
  const list = [item, ...recent().filter((i) => !(i.prst === item.prst && i.name === item.name))].slice(0, RECENT_MAX);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.map(({ prst, name, ends }) => ({ prst, name, ends: (ends ?? 0) | 0 })))); } catch { /* private mode */ }
}

async function gallery(): Promise<void> {
  if (!hasSlide()) return;
  let cat: Catalogue;
  try {
    cat = await load();
  } catch (e) {
    errorDialog("Misty Slides could not list the shapes.", errorMessage(e));
    return;
  }
  const groups: ShapeCatalogGroup[] = [];
  const used = recent();
  if (used.length) groups.push({ name: "Recently Used Shapes", items: used });
  groups.push(...cat.groups);
  setSlidesUi({
    popover: {
      kind: "shapes",
      groups,
      icons: cat.icons,
      onPick: (item) => { setSlidesUi({ popover: null }); arm(item); },
    },
  });
}

/* ── Drawing on the slide canvas ────────────────────────────────────────── */

let drawLayer: HTMLDivElement | null = null;
let drawing: DrawingState | null = null;

const scale = (): number => {
  const frame = surfaceOf().slideFrame;
  return frame && state.deck ? frame.clientWidth / state.deck.width : 1;
};

function pointer(e: PointerEvent): [number, number] {
  const r = surfaceOf().slideFrame!.getBoundingClientRect();
  const k = scale();
  return [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
}

function arm(item: ShapeCatalogItem): void {
  if (!hasSlide()) return;
  disarm();
  tool = item;
  const frame = surfaceOf().slideFrame;
  if (!frame) return;
  drawLayer = document.createElement("div");
  drawLayer.className = "shp-draw";
  drawLayer.addEventListener("pointerdown", onDrawDown);
  drawLayer.addEventListener("pointermove", onDrawMove);
  drawLayer.addEventListener("pointerup", (e) => { void onDrawUp(e); });
  drawLayer.addEventListener("pointercancel", () => disarm());
  frame.appendChild(drawLayer);
  document.addEventListener("keydown", drawKey, { capture: true, signal: editorSignal() });
  status(`${item.name}: drag on the slide to draw it, or click for the default size. Esc cancels.`);
}

function disarm(): void {
  tool = null;
  drawing = null;
  drawLayer?.remove();
  drawLayer = null;
  document.removeEventListener("keydown", drawKey, true);
}

function drawKey(e: KeyboardEvent): void {
  if (e.key === "Escape" && tool) {
    e.preventDefault();
    e.stopPropagation();
    disarm();
    status("Ready");
  }
}

function dragBox(a: [number, number], b: [number, number], shift: boolean, line: boolean): DragBox {
  let dx = b[0] - a[0], dy = b[1] - a[1];
  if (shift) {
    if (line) {
      const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      const len = Math.hypot(dx, dy);
      dx = Math.round(Math.cos(ang) * len);
      dy = Math.round(Math.sin(ang) * len);
    } else {
      const s = Math.max(Math.abs(dx), Math.abs(dy));
      dx = Math.sign(dx || 1) * s;
      dy = Math.sign(dy || 1) * s;
    }
  }
  return {
    x: Math.min(a[0], a[0] + dx), y: Math.min(a[1], a[1] + dy),
    cx: Math.abs(dx), cy: Math.abs(dy),
    flipH: dx < 0, flipV: dy < 0,
  };
}

function onDrawDown(e: PointerEvent): void {
  if (e.button !== 0 || !tool || !drawLayer) return;
  e.preventDefault();
  e.stopPropagation();
  drawLayer.setPointerCapture(e.pointerId);
  const p = pointer(e);
  drawing = { start: p, end: p, px: [e.clientX, e.clientY] };
}

function onDrawMove(e: PointerEvent): void {
  if (!drawing || !tool) return;
  drawing.end = pointer(e);
  drawing.shift = e.shiftKey;
  preview();
}

function preview(): void {
  if (!drawLayer || !tool || !drawing) return;
  drawLayer.textContent = "";
  const line = isLine(tool.prst);
  const b = dragBox(drawing.start, drawing.end, !!drawing.shift, line);
  const k = scale();
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "shp-preview");
  svg.style.left = `${b.x * k}px`;
  svg.style.top = `${b.y * k}px`;
  const w = Math.max(1, b.cx * k), h = Math.max(1, b.cy * k);
  svg.setAttribute("width", String(w));
  svg.setAttribute("height", String(h));
  svg.style.overflow = "visible";
  if (line) {
    const l = document.createElementNS(SVG, "line");
    l.setAttribute("x1", b.flipH ? String(w) : "0");
    l.setAttribute("y1", b.flipV ? String(h) : "0");
    l.setAttribute("x2", b.flipH ? "0" : String(w));
    l.setAttribute("y2", b.flipV ? "0" : String(h));
    svg.appendChild(l);
  } else {
    const icon = iconSvg(catalogue?.icons.get(tool.prst), 0);
    icon.setAttribute("viewBox", `0 0 ${SHAPE_ICON_UNITS} ${SHAPE_ICON_UNITS}`);
    icon.setAttribute("preserveAspectRatio", "none");
    icon.setAttribute("width", String(w));
    icon.setAttribute("height", String(h));
    if (b.flipH || b.flipV) icon.style.transform = `scale(${b.flipH ? -1 : 1}, ${b.flipV ? -1 : 1})`;
    svg.appendChild(icon);
  }
  drawLayer.appendChild(svg);
}

async function onDrawUp(e: PointerEvent): Promise<void> {
  if (!drawing || !tool) return;
  const item = tool;
  const d = drawing;
  d.end = pointer(e);
  const line = isLine(item.prst);
  const moved = Math.hypot(e.clientX - d.px[0], e.clientY - d.px[1]) > 3;
  const b: DragBox = moved
    ? dragBox(d.start, d.end, e.shiftKey, line)
    : line
      ? { x: d.start[0], y: d.start[1], cx: EMU_PER_INCH, cy: 0, flipH: false, flipV: false }
      : { x: d.start[0], y: d.start[1], cx: EMU_PER_INCH, cy: EMU_PER_INCH, flipH: false, flipV: false };
  disarm();
  await insert(item, b);
}

async function insert(item: ShapeCatalogItem, b: DragBox): Promise<void> {
  const index = state.current;
  const flags = (b.flipH ? 1 : 0) | (b.flipV ? 2 : 0) | (((item.ends ?? 0) | 0) << 2);
  try {
    const r = await call<number>("insert_preset", [index, item.prst, item.name,
      Math.round(b.x), Math.round(b.y), Math.round(b.cx), Math.round(b.cy), flags]);
    remember(item);
    selection.selectNode(r.value);
    await slides.redrawSlide(index);
    status(`${item.name} inserted`);
  } catch (e) {
    errorDialog("Misty Slides could not insert that shape.", errorMessage(e));
  }
}

/* ── Yellow adjust handles on the slide canvas ──────────────────────────── */

let adjLayer: HTMLDivElement | null = null;
let adjToken = 0;
let gesture: AdjustGesture | null = null;

function adjustLayer(): HTMLDivElement | null {
  const frame = surfaceOf().slideFrame;
  if (!frame) return null;
  if (!adjLayer || !adjLayer.isConnected) {
    adjLayer = document.createElement("div");
    adjLayer.className = "shp-adj-layer";
    frame.appendChild(adjLayer);
  }
  return adjLayer;
}

async function paintHandles(s: selection.PaintedShape | null): Promise<void> {
  sel = s;
  queueSync();
  if (gesture) return;
  const l = adjustLayer();
  if (!l) return;
  const token = ++adjToken;
  if (!s || state.reading || tool) { l.textContent = ""; return; }
  let pts: ArrayLike<number>;
  try {
    pts = ((await request({ op: "build", fn: "shape_handles", args: [s.index, s.node] }, { priority: 8 })) as { value?: ArrayLike<number> }).value ?? [];
  } catch {
    pts = [];
  }
  if (token !== adjToken || gesture) return;
  l.textContent = "";
  const k = scale();
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const h = document.createElement("div");
    h.className = "shp-adj";
    h.style.left = `${pts[i] * k}px`;
    h.style.top = `${pts[i + 1] * k}px`;
    h.title = "Drag to change the shape";
    h.dataset.handle = String(i / 2);
    h.addEventListener("pointerdown", (e) => startAdjust(e, s, i / 2, h));
    l.appendChild(h);
  }
}

function startAdjust(e: PointerEvent, s: selection.PaintedShape, handle: number, h: HTMLDivElement): void {
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  h.setPointerCapture(e.pointerId);
  gesture = { index: s.index, node: s.node, handle, first: true, pending: null, busy: false, el: h };
  h.classList.add("is-dragging");
  h.addEventListener("pointermove", moveAdjust);
  h.addEventListener("pointerup", endAdjust);
  h.addEventListener("pointercancel", endAdjust);
}

function moveAdjust(e: PointerEvent): void {
  if (!gesture) return;
  const k = scale();
  const p = pointer(e);
  gesture.el.style.left = `${p[0] * k}px`;
  gesture.el.style.top = `${p[1] * k}px`;
  gesture.pending = p;
  void pump();
}

async function pump(): Promise<void> {
  const g = gesture;
  if (!g || g.busy) return;
  if (g.pending) {
    const [x, y] = g.pending;
    g.pending = null;
    g.busy = true;
    try {
      await call("drag_shape_handle", [g.index, g.node, g.handle, x, y, g.first]);
      g.first = false;
      if (g.index === state.current && !g.ending) await slides.redraw();
    } catch {
      status("That handle cannot move there");
    } finally {
      g.busy = false;
    }
    void pump();
  } else if (g.ending) {
    gesture = null;
    try { await call("edit_break_typing", []); } catch { /* nothing to end */ }
    await slides.redrawSlide(g.index);
    changed();
  }
}

function endAdjust(e: PointerEvent): void {
  const g = gesture;
  if (!g || g.ending) return;
  g.el.removeEventListener("pointermove", moveAdjust);
  if (e.type === "pointerup") g.pending = pointer(e);
  g.ending = true;
  void pump();
}

/* ── Palette & Shape Format popovers (rendered by SlidesPopover.tsx) ─────── */

export const SHAPE_SLOT_NAMES = ["Background 1", "Text 1", "Background 2", "Text 2",
  "Accent 1", "Accent 2", "Accent 3", "Accent 4", "Accent 5", "Accent 6"];
export const SHAPE_SLOT_TOKENS = ["bg1", "tx1", "bg2", "tx2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6"];
export const SHAPE_STANDARD_COLORS: readonly [string, string][] = [["C00000", "Dark Red"], ["FF0000", "Red"], ["FFC000", "Orange"], ["FFFF00", "Yellow"],
  ["92D050", "Light Green"], ["00B050", "Green"], ["00B0F0", "Light Blue"], ["0070C0", "Blue"],
  ["002060", "Dark Blue"], ["7030A0", "Purple"]];

export const OUTLINE_WEIGHTS = [0.25, 0.5, 0.75, 1, 1.5, 2.25, 3, 4.5, 6];
export const OUTLINE_DASHES: readonly [string, string][] = [["solid", "Solid"], ["sysDot", "Round Dot"], ["sysDash", "Square Dot"], ["dash", "Dash"],
  ["dashDot", "Dash Dot"], ["lgDash", "Long Dash"], ["lgDashDot", "Long Dash Dot"], ["lgDashDotDot", "Long Dash Dot Dot"]];
export const OUTLINE_DASH_ARRAYS: Record<string, string> = { solid: "", sysDot: "1 2", sysDash: "3 2", dash: "6 4", dashDot: "6 3 1 3", lgDash: "12 4", lgDashDot: "12 3 1 3", lgDashDotDot: "12 3 1 3 1 3" };
export const OUTLINE_ARROWS: readonly [string, string][] = [["none", "No Arrowheads"], ["tail", "Arrow at End"], ["head", "Arrow at Start"], ["both", "Arrows at Both Ends"]];
export const SHAPE_STYLE_ROWS = ["Colored Outline", "Colored Fill", "Light 1 Outline, Colored Fill", "Subtle Effect", "Moderate Effect", "Intense Effect"];
export const SHAPE_STYLE_COLUMNS = ["Dark 1", "Accent 1", "Accent 2", "Accent 3", "Accent 4", "Accent 5", "Accent 6"];

export async function palette(): Promise<string[]> {
  try {
    return ((await request({ op: "build", fn: "slide_palette", args: [state.current] }, { priority: 9 })) as { value?: string[] }).value ?? [];
  } catch {
    return [];
  }
}

async function format(what: string, fn: string, args: unknown[]): Promise<void> {
  const s = sel;
  if (!s) return;
  try {
    const r = await call(fn, [s.index, s.node, ...args]);
    if (!r.value) { status(`${what}: nothing changed`); return; }
    await slides.redrawSlide(s.index);
    status(what);
  } catch (e) {
    errorDialog(`Misty Slides could not change that shape: ${what.toLowerCase()}.`, errorMessage(e));
  }
}

async function fillMenu(): Promise<void> {
  if (!formattable()) return;
  const colours = await palette();
  setSlidesUi({
    popover: {
      kind: "color",
      title: "Shape Fill",
      colours,
      noneLabel: "No Fill",
      onPick: (spec) => { setSlidesUi({ popover: null }); void format("Shape Fill", "set_shape_fill", [spec]); },
    },
  });
}

async function outlineMenu(): Promise<void> {
  if (!formattable()) return;
  const colours = await palette();
  const outline = (what: number, value: string, label: string): void => {
    setSlidesUi({ popover: null });
    void format(label, "set_shape_outline", [what, value]);
  };
  setSlidesUi({
    popover: {
      kind: "outline",
      colours,
      onPickColor: (spec) => outline(0, spec, "Shape Outline"),
      onPickWeight: (emu) => outline(1, emu, "Outline Weight"),
      onPickDash: (token) => outline(2, token, "Outline Dashes"),
      onPickArrow: (token) => outline(3, token, "Arrows"),
    },
  });
}

async function stylesMenu(): Promise<void> {
  if (!formattable()) return;
  const colours = await palette();
  setSlidesUi({
    popover: {
      kind: "styles",
      colours,
      onPick: (row, col) => { setSlidesUi({ popover: null }); void format("Shape Style", "set_shape_style", [row, col]); },
    },
  });
}

export function init(): void {
  register("insert.shapes", { label: "Shapes", enabled: hasSlide, run: () => { void gallery(); } });
  register("drawing.fill", { label: "Shape Fill", enabled: formattable, run: () => { void fillMenu(); } });
  register("drawing.outline", { label: "Shape Outline", enabled: formattable, run: () => { void outlineMenu(); } });
  const TILE_ROWS: Record<string, number> = { "Colored Outline": 0, "Colored Fill": 1, "Light 1 Fill": 2, "Intense Effect": 5 };
  register("drawing.quick-styles", {
    label: "Shape Styles",
    enabled: formattable,
    run: () => { void stylesMenu(); },
    pick: (name: string) => (name in TILE_ROWS ? void format("Shape Style", "set_shape_style", [TILE_ROWS[name], 1]) : void stylesMenu()),
  });
  selection.onPaint((s) => { void paintHandles(s); });
  window.addEventListener("resize", () => { void paintHandles(sel); }, { signal: editorSignal() });
}
