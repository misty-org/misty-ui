// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Building a deck (`VS-08`): New Slide with a layout picker drawn from the deck's own
// layouts, Duplicate, Delete and Hide Slide, reordering by dragging thumbnails, and
// Insert Text Box and Pictures; Insert > Shapes is `editor.shapes.js` (`SHAPE-01`). Every verb is a registered command; each is
// one engine op with its inverse, so Undo and Redo are the shared `edit.undo`/`edit.redo`.
//
// Layout names are document text: they reach the DOM through `textContent` only.

import { register, run } from "./commands";
import { state, request, changed, status } from "./editor.core";
import { showModal, closeModal, errorDialog } from "./editor.dialogs";
import * as slides from "./editor.slides";
import * as selection from "./editor.selection";
import { bodyEl, htmlEl, editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";

interface LayoutEntry {
  ordinal: number;
  name: string;
}

interface BuildResult<T = unknown> {
  value: T;
  count: number;
  undo: number[];
}

type ShapeKind = "textbox" | "rectangle" | "oval" | "line" | "arrow";

const errMsg = (e: unknown): string => (e instanceof Error ? e.message : String(e));

const has = (): boolean => !!state.deck;
const hasSlide = (): boolean => !!state.deck && state.deck.count > 0;

let hidden: boolean[] = [];           // per slide, from the engine
let layouts: LayoutEntry[] = [];      // [{ ordinal, name }]

/// One build call through the worker; afterwards the undo state and slide count.
async function call<T = unknown>(fn: string, args: unknown[] = [], transfer?: Transferable[]): Promise<BuildResult<T>> {
  const r = (await request({ op: "build", fn, args }, { priority: 9, transfer })) as unknown as BuildResult<T>;
  selection.noteUndoState(r.undo);
  return r;
}

async function guarded(what: string, f: () => Promise<void>): Promise<void> {
  if (!has()) return;
  try {
    await f();
  } catch (e: unknown) {
    errorDialog(`Misty Slides could not ${what}.`, errMsg(e));
  }
}

/// The slide list changed: rebuild the pane with `count` slides and show `index`.
function relist(count: number, index: number): void {
  slides.reloadList(count, index);   // its rebuilt pane marks hidden slides again
}

/// Mark hidden slides' thumbnails, as PowerPoint strikes their numbers through.
export async function markHidden(): Promise<void> {
  if (!has()) return;
  try {
    const r = (await request({ op: "build", fn: "hidden_slides", args: [] }, { priority: 7 })) as unknown as { value: number[] };
    hidden = r.value.map(Boolean);
  } catch {
    hidden = [];
  }
  const list = elementOf(currentScope(), "thumbs");
  if (list) {
    for (const child of list.children) {
      const li = child as HTMLElement;
      const i = Number(li.dataset.index);
      li.classList.toggle("is-hidden", !!hidden[i]);
      li.setAttribute("aria-label", hidden[i] ? `Slide ${i + 1}, hidden` : `Slide ${i + 1}`);
    }
  }
  changed();
}

async function readLayouts(): Promise<LayoutEntry[]> {
  const r = (await request({ op: "build", fn: "slide_layouts", args: [] }, { priority: 9 })) as unknown as { value: string[] };
  const v = r.value;
  layouts = [];
  for (let i = 0; i + 1 < v.length; i += 2) layouts.push({ ordinal: Number(v[i]), name: v[i + 1] });
  return layouts;
}

/* ── Slides ─────────────────────────────────────────────────────────────── */

async function newSlideOn(layout: number): Promise<void> {
  const deck = state.deck;
  if (!deck) return;
  const at = deck.count ? state.current + 1 : 0;
  const r = await call<number>("new_slide", [at, layout]);
  relist(r.count, r.value);
}

/// New Slide (Ctrl+M): after the current slide, on its layout, as PowerPoint; after
/// a title slide, on Title and Content where the deck has it.
function newSlide(): Promise<void> {
  return guarded("add a slide", async () => {
    const deck = state.deck;
    if (!deck) return;
    const all = await readLayouts();
    if (!all.length) return;
    let layout = all[0].ordinal;
    if (deck.count) {
      const res = (await request({ op: "build", fn: "slide_layout", args: [state.current] }, { priority: 9 })) as unknown as { value: number | bigint };
      const current = res.value;
      // An `i64` from the bridge arrives as a BigInt.
      if (current >= 0) layout = Number(current);
      const name = all.find((l) => l.ordinal === layout)?.name;
      const content = all.find((l) => l.name === "Title and Content");
      if (name === "Title Slide" && content) layout = content.ordinal;
    }
    await newSlideOn(layout);
  });
}

/// New Slide's gallery: the deck's own layouts, by name.
function layoutPicker(): Promise<void> {
  return guarded("list the layouts", async () => {
    const all = await readLayouts();
    showModal("New Slide", (body: HTMLElement) => {
      const p = document.createElement("p");
      p.textContent = "Choose a layout for the new slide.";
      body.appendChild(p);
      const grid = document.createElement("div");
      grid.className = "misty-slides-layouts";
      for (const l of all) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "misty-slides-btn misty-slides-layout";
        b.textContent = l.name;
        b.addEventListener("click", () => { closeModal(); guarded("add a slide", () => newSlideOn(l.ordinal)); });
        grid.appendChild(b);
      }
      body.appendChild(grid);
      grid.querySelector("button")?.classList.add("primary");
    });
  });
}

/// Home > Layout (`PAR-07`): the current slide onto another of the deck's layouts, its
/// placeholders remapped by the engine; the one it is on is marked. One undo step.
function changeLayout(): Promise<void> {
  return guarded("list the layouts", async () => {
    const all = await readLayouts();
    const on = (await call<number | bigint>("slide_layout", [state.current])).value;
    showModal("Layout", (body: HTMLElement) => {
      const p = document.createElement("p");
      p.textContent = "Choose a layout for this slide.";
      body.appendChild(p);
      const grid = document.createElement("div");
      grid.className = "misty-slides-layouts";
      for (const l of all) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = Number(on) === l.ordinal ? "misty-slides-btn misty-slides-layout primary" : "misty-slides-btn misty-slides-layout";
        b.textContent = l.name;
        b.setAttribute("aria-pressed", Number(on) === l.ordinal ? "true" : "false");
        b.addEventListener("click", () => {
          closeModal();
          const index = state.current;
          guarded("change the layout", async () => {
            await call("change_slide_layout", [index, l.ordinal]);
            await slides.redrawSlide(index);
            await selection.refresh();
          });
        });
        grid.appendChild(b);
      }
      body.appendChild(grid);
    });
  });
}

function duplicateSlide(): Promise<void> {
  return guarded("duplicate the slide", async () => {
    const r = await call<number>("duplicate_slide", [state.current]);
    relist(r.count, r.value);
  });
}

function deleteSlide(): Promise<void> {
  return guarded("delete the slide", async () => {
    const at = state.current;
    const r = await call("delete_slide", [at]);
    relist(r.count, Math.min(at, r.count - 1));
  });
}

function toggleHidden(): Promise<void> {
  return guarded("hide the slide", async () => {
    await call("set_slide_hidden", [state.current, !hidden[state.current]]);
    await markHidden();
  });
}

async function moveSlide(from: number, to: number): Promise<void> {
  if (from === to) return;
  await guarded("move the slide", async () => {
    const r = await call("move_slide", [from, to]);
    relist(r.count, to);
  });
}

/* ── Insert ─────────────────────────────────────────────────────────────── */

const KINDS: Record<ShapeKind, number> = { textbox: 0, rectangle: 1, oval: 2, line: 3, arrow: 4 };

/// A new shape's box, in EMU, centred on the slide, as a click-to-insert gives.
function defaultBox(kind: ShapeKind): [number, number, number, number] {
  const deck = state.deck!;
  const W = deck.width, H = deck.height;
  if (kind === "textbox") return [W / 3, H * 0.42, W / 3, H * 0.08];
  if (kind === "line" || kind === "arrow") return [W * 3 / 8, H / 2, W / 4, 0];
  const s = Math.min(W, H) / 4;
  return [(W - s) / 2, (H - s) / 2, s, s];
}

async function inserted(r: BuildResult<number>): Promise<void> {
  selection.selectNode(r.value);
  await slides.redrawSlide(state.current);
}

function insertShape(kind: ShapeKind): Promise<void> {
  return guarded("insert that", async () => {
    const [x, y, cx, cy] = defaultBox(kind).map(Math.round);
    await inserted(await call<number>("insert_shape", [state.current, KINDS[kind], x, y, cx, cy]));
  });
}

let picker: HTMLInputElement | null = null;
function pickPicture(): void {
  if (!picker || !picker.isConnected) {
    picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/png,image/jpeg";
    picker.hidden = true;
    bodyEl().appendChild(picker);
    picker.addEventListener("change", () => {
      const f = picker?.files?.[0];
      if (f) insertPicture(f);
    });
  }
  picker.value = "";
  picker.click();
}

/// Insert > Pictures: the picture at its own proportions, fitted inside most of the
/// slide and centred. The engine decides from the bytes whether it is a picture.
function insertPicture(file: File): Promise<void> {
  return guarded("insert the picture", async () => {
    const deck = state.deck;
    if (!deck) return;
    status(`Inserting ${file.name}…`);
    const bytes = await file.arrayBuffer();
    let ratio = 1;
    try {
      const bmp = await createImageBitmap(new Blob([bytes]));
      ratio = bmp.height / Math.max(1, bmp.width);
      bmp.close();
    } catch { /* the engine refuses what is not a picture */ }
    const W = deck.width, H = deck.height;
    let cx = W * 0.6, cy = cx * ratio;
    if (cy > H * 0.8) { cy = H * 0.8; cx = cy / ratio; }
    const box = [(W - cx) / 2, (H - cy) / 2, cx, cy].map(Math.round);
    await inserted(await call<number>("insert_picture", [state.current, bytes, ...box], [bytes]));
    status("Picture inserted");
  });
}

/* ── Reordering by drag ─────────────────────────────────────────────────── */

function initDrag(): void {
  const list = elementOf(currentScope(), "thumbs");
  if (!list) return;
  let drag: { from: number; x: number; y: number; moving: boolean; id: number } | null = null;
  const target = (e: PointerEvent): number | null => {
    const li = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("#thumbs .thumb");
    if (!li) return null;
    const r = li.getBoundingClientRect();
    const i = Number(li.dataset.index);
    // In Slide Sorter the slides run in rows, so the gap is by the side (`UX-006`).
    const across = htmlEl().classList.contains("misty-slides-view-sorter");
    return (across ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2) ? i + 1 : i;   // a gap: before slide i
  };
  const mark = (gap: number | null) => {
    for (const child of list.children) {
      const li = child as HTMLElement;
      const i = Number(li.dataset.index);
      li.classList.toggle("drop-before", gap === i);
      li.classList.toggle("drop-after", gap === list.children.length && i === list.children.length - 1);
    }
  };
  list.addEventListener("pointerdown", (e: PointerEvent) => {
    const li = e.target instanceof Element ? e.target.closest<HTMLElement>(".thumb") : null;
    if (!li || e.button !== 0) return;
    drag = { from: Number(li.dataset.index), x: e.clientX, y: e.clientY, moving: false, id: e.pointerId };
  });
  list.addEventListener("pointermove", (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moving && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    if (!drag.moving) { drag.moving = true; list.setPointerCapture(e.pointerId); list.classList.add("is-dragging"); }
    mark(target(e));
  });
  const end = (e: PointerEvent) => {
    const d = drag;
    drag = null;
    list.classList.remove("is-dragging");
    mark(-1);
    if (!d || !d.moving || !state.deck) return;
    const gap = target(e);
    if (gap == null) return;
    // A gap after the slide's own place counts after it is taken out.
    const to = gap > d.from ? gap - 1 : gap;
    // The click that follows a drag must not go back to the old place.
    list.addEventListener("click", (c) => c.stopPropagation(), { capture: true, once: true });
    moveSlide(d.from, Math.max(0, Math.min(state.deck.count - 1, to)));
  };
  list.addEventListener("pointerup", end);
  list.addEventListener("pointercancel", () => { drag = null; list.classList.remove("is-dragging"); mark(-1); });
  // Delete in the thumbnail pane deletes the slide, as PowerPoint's.
  list.addEventListener("keydown", (e: KeyboardEvent) => {
    if ((e.key === "Delete" || e.key === "Backspace") && hasSlide()) { e.preventDefault(); e.stopPropagation(); run("home.delete-slide"); }
  });
}

export function init(): void {
  register("home.new-slide", { label: "New Slide", shortcut: "Ctrl+M", enabled: has, run: newSlide });
  register("home.layout", { label: "Layout", enabled: has, run: changeLayout });
  register("home.new-slide-layout", { label: "New Slide from Layout", enabled: has, run: layoutPicker });
  register("home.duplicate-slide", { label: "Duplicate Slide", enabled: hasSlide, run: duplicateSlide });
  register("home.delete-slide", { label: "Delete Slide", enabled: hasSlide, run: deleteSlide });
  register("slideshow.hide-slide", { label: "Hide Slide", enabled: hasSlide, checked: () => !!hidden[state.current], run: toggleHidden });
  register("insert.text-box", { label: "Text Box", enabled: hasSlide, run: () => insertShape("textbox") });
  register("insert.shape.rectangle", { label: "Rectangle", enabled: hasSlide, run: () => insertShape("rectangle") });
  register("insert.shape.oval", { label: "Oval", enabled: hasSlide, run: () => insertShape("oval") });
  register("insert.shape.line", { label: "Line", enabled: hasSlide, run: () => insertShape("line") });
  register("insert.shape.arrow", { label: "Arrow", enabled: hasSlide, run: () => insertShape("arrow") });
  register("insert.pictures", { label: "Pictures", enabled: hasSlide, run: pickPicture });
  initDrag();
  document.addEventListener("misty-slides-slides-built", () => { markHidden(); }, { signal: editorSignal() });
}

/// Ctrl+M, from the editor's key handler.
export function onKey(e: KeyboardEvent): boolean {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && !e.altKey && !e.shiftKey && (e.key === "m" || e.key === "M")) {
    e.preventDefault();
    run("home.new-slide");
    return true;
  }
  return false;
}
