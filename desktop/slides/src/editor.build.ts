// SPDX-License-Identifier: Apache-2.0

// Building a deck: New Slide, Layout, Duplicate, Delete, Hide, Drag-reorder, and Insert Picture/Shapes.

import { register, run } from "./commands";
import { state, request, changed, status } from "./editor.core";
import { openModal, closeModal, errorDialog } from "./editor.dialogs";
import * as slides from "./editor.slides";
import * as selection from "./editor.selection";
import { editorSignal } from "./domRoot";
import { surfaceOf } from "./scope";
import { setSlidesUi } from "./slidesUiStore";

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

let hidden: boolean[] = [];
let layouts: LayoutEntry[] = [];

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

function relist(count: number, index: number): void {
  slides.reloadList(count, index);
}

export async function markHidden(): Promise<void> {
  if (!has()) return;
  try {
    const r = (await request({ op: "build", fn: "hidden_slides", args: [] }, { priority: 7 })) as unknown as { value: number[] };
    hidden = r.value.map(Boolean);
  } catch {
    hidden = [];
  }
  setSlidesUi({ hiddenSlides: hidden.slice() });
  changed();
}

async function readLayouts(): Promise<LayoutEntry[]> {
  const r = (await request({ op: "build", fn: "slide_layouts", args: [] }, { priority: 9 })) as unknown as { value: string[] };
  const v = r.value;
  layouts = [];
  for (let i = 0; i + 1 < v.length; i += 2) layouts.push({ ordinal: Number(v[i]), name: v[i + 1] });
  return layouts;
}

async function newSlideOn(layout: number): Promise<void> {
  const deck = state.deck;
  if (!deck) return;
  const at = deck.count ? state.current + 1 : 0;
  const r = await call<number>("new_slide", [at, layout]);
  relist(r.count, r.value);
}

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
      if (current >= 0) layout = Number(current);
      const name = all.find((l) => l.ordinal === layout)?.name;
      const content = all.find((l) => l.name === "Title and Content");
      if (name === "Title Slide" && content) layout = content.ordinal;
    }
    await newSlideOn(layout);
  });
}

function layoutPicker(): Promise<void> {
  return guarded("list the layouts", async () => {
    const all = await readLayouts();
    openModal({
      kind: "choices",
      title: "New Slide",
      description: "Choose a layout for the new slide.",
      items: all.map((l, idx) => ({
        label: l.name,
        active: idx === 0,
        onPick: () => {
          closeModal();
          void guarded("add a slide", () => newSlideOn(l.ordinal));
        },
      })),
    });
  });
}

function changeLayout(): Promise<void> {
  return guarded("list the layouts", async () => {
    const all = await readLayouts();
    const on = (await call<number | bigint>("slide_layout", [state.current])).value;
    openModal({
      kind: "choices",
      title: "Layout",
      description: "Choose a layout for this slide.",
      items: all.map((l) => ({
        label: l.name,
        active: Number(on) === l.ordinal,
        onPick: () => {
          closeModal();
          const index = state.current;
          void guarded("change the layout", async () => {
            await call("change_slide_layout", [index, l.ordinal]);
            await slides.redrawSlide(index);
            await selection.refresh();
          });
        },
      })),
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

export async function moveSlide(from: number, to: number): Promise<void> {
  if (from === to) return;
  await guarded("move the slide", async () => {
    const r = await call("move_slide", [from, to]);
    relist(r.count, to);
  });
}

const KINDS: Record<ShapeKind, number> = { textbox: 0, rectangle: 1, oval: 2, line: 3, arrow: 4 };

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

function pickPicture(): void {
  const picker = surfaceOf().pictureInput;
  if (!picker) return;
  picker.value = "";
  picker.click();
}

export function insertPicture(file: File): Promise<void> {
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
    } catch { /* engine refuses non-pictures */ }
    const W = deck.width, H = deck.height;
    let cx = W * 0.6, cy = cx * ratio;
    if (cy > H * 0.8) { cy = H * 0.8; cx = cy / ratio; }
    const box = [(W - cx) / 2, (H - cy) / 2, cx, cy].map(Math.round);
    await inserted(await call<number>("insert_picture", [state.current, bytes, ...box], [bytes]));
    status("Picture inserted");
  });
}

export function init(): void {
  register("home.new-slide", { label: "New Slide", shortcut: "Ctrl+M", enabled: has, run: () => { void newSlide(); } });
  register("home.layout", { label: "Layout", enabled: has, run: () => { void changeLayout(); } });
  register("home.new-slide-layout", { label: "New Slide from Layout", enabled: has, run: () => { void layoutPicker(); } });
  register("home.duplicate-slide", { label: "Duplicate Slide", enabled: hasSlide, run: () => { void duplicateSlide(); } });
  register("home.delete-slide", { label: "Delete Slide", enabled: hasSlide, run: () => { void deleteSlide(); } });
  register("slideshow.hide-slide", { label: "Hide Slide", enabled: hasSlide, checked: () => !!hidden[state.current], run: () => { void toggleHidden(); } });
  register("insert.text-box", { label: "Text Box", enabled: hasSlide, run: () => { void insertShape("textbox"); } });
  register("insert.shape.rectangle", { label: "Rectangle", enabled: hasSlide, run: () => { void insertShape("rectangle"); } });
  register("insert.shape.oval", { label: "Oval", enabled: hasSlide, run: () => { void insertShape("oval"); } });
  register("insert.shape.line", { label: "Line", enabled: hasSlide, run: () => { void insertShape("line"); } });
  register("insert.shape.arrow", { label: "Arrow", enabled: hasSlide, run: () => { void insertShape("arrow"); } });
  register("insert.pictures", { label: "Pictures", enabled: hasSlide, run: pickPicture });
  document.addEventListener("misty-slides-slides-built", () => { void markHidden(); }, { signal: editorSignal() });
}

export function onKey(e: KeyboardEvent): boolean {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && !e.altKey && !e.shiftKey && (e.key === "m" || e.key === "M")) {
    e.preventDefault();
    run("home.new-slide");
    return true;
  }
  return false;
}
