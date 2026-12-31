// SPDX-License-Identifier: Apache-2.0

// Presentation views: Normal, Outline View, Slide Sorter, Notes Page.
// View data is published to `slidesUiSlice` and rendered in React inside `Workspace.tsx`.

import { register } from "./commands";
import { state, request, changed, status } from "./editor.core";
import * as slides from "./editor.slides";
import * as selection from "./editor.selection";
import { errorDialog } from "./editor.dialogs";
import { editorSignal } from "./domRoot";
import { currentScope, surfaceOf } from "./scope";
import { setRootClass } from "./rootState";
import { setSlidesUi, type OutlineSlideData, type SlidesViewMode } from "./slidesUiStore";

const VIEWS = ["normal", "outline", "sorter", "notes"] as const;
export type PresentationView = SlidesViewMode;

let view: PresentationView = "normal";
let token = 0;
let shownIndex = -1;
let shownCount = -1;
let notesPageImgUrl: string | null = null;

export function current(): PresentationView { return view; }

export function setView(next: PresentationView): void {
  if (!VIEWS.includes(next)) return;
  view = next;
  state.reading = false;
  const scope = currentScope();
  for (const v of VIEWS) setRootClass("html", `misty-slides-view-${v}`, v === next && v !== "normal", scope);
  setSlidesUi({ viewMode: next }, scope);
  if (next !== "normal") selection.deselect?.();
  render();
  changed();
  slides.relayout();
}

function revokeNotesPageImg(): void {
  if (notesPageImgUrl) {
    URL.revokeObjectURL(notesPageImgUrl);
    notesPageImgUrl = null;
  }
}

function render(): void {
  const t = ++token;
  if (!state.deck) {
    revokeNotesPageImg();
    setSlidesUi({ notesPage: null, outlineSlides: [] });
    return;
  }
  shownIndex = state.current;
  shownCount = state.deck.count;
  if (view === "notes") void renderNotesPage(t);
  else if (view === "outline") void renderOutline(t);
  else if (view === "sorter") {
    const li = surfaceOf().thumbs?.children[state.current];
    if (li instanceof HTMLElement) li.scrollIntoView({ block: "nearest" });
  }
}

async function renderNotesPage(t: number): Promise<void> {
  setSlidesUi({ notesPage: { imgUrl: null, notes: "", empty: false, error: null } });
  try {
    const index = state.current;
    const [png, r] = await Promise.all([
      request({ op: "png", index, width: Math.round(720 * Math.min(window.devicePixelRatio || 1, 2)) }, { priority: 8 }),
      request({ op: "notes", index }, { priority: 8 }),
    ]);
    if (t !== token) return;
    if (!png.png) throw new Error("no image returned");
    revokeNotesPageImg();
    notesPageImgUrl = URL.createObjectURL(new Blob([png.png], { type: "image/png" }));
    setSlidesUi({
      notesPage: {
        imgUrl: notesPageImgUrl,
        notes: r.notes || "This slide has no speaker notes.",
        empty: !r.notes,
        error: null,
      },
    });
  } catch (e: unknown) {
    if (t === token) {
      setSlidesUi({
        notesPage: {
          imgUrl: null,
          notes: "",
          empty: false,
          error: `This page could not be drawn: ${e instanceof Error ? e.message : String(e)}`,
        },
      });
    }
  }
}

async function call(fn: string, args: unknown[]): Promise<unknown> {
  const r = await request({ op: "text", fn, args }, { priority: 8 });
  if (r.undo) selection.noteUndoState(r.undo);
  return r.value;
}

async function textOf(part: number, node: number): Promise<string | null> {
  if (node < 0) return null;
  const n = await call("text_length", [part, node]);
  if (!n) return "";
  const slice = await call("text_slice", [part, node, 0, n]);
  return typeof slice === "string" ? slice : String(slice ?? "");
}

async function renderOutline(t: number): Promise<void> {
  const deck = state.deck;
  if (!deck) return;
  const out: OutlineSlideData[] = [];
  for (let i = 0; i < deck.count; i++) {
    try {
      const raw = await call("slide_outline", [i]);
      const o = Array.isArray(raw) ? raw.map(Number) : [];
      const [title, body] = await Promise.all([textOf(o[0], o[1]), textOf(o[0], o[2])]);
      if (t !== token) return;
      out.push({ index: i, part: o[0], titleNode: o[1], bodyNode: o[2], title, body });
    } catch (e: unknown) {
      if (t !== token) return;
      out.push({
        index: i,
        part: -1,
        titleNode: -1,
        bodyNode: -1,
        title: null,
        body: null,
        error: `Slide ${i + 1} could not be read: ${e instanceof Error ? e.message : String(e)}`,
      });
    }
  }
  if (t !== token) return;
  setSlidesUi({ outlineSlides: out });
}

export async function commitOutlineField(
  index: number,
  part: number,
  node: number,
  isTitle: boolean,
  nextValue: string,
): Promise<boolean> {
  const cleaned = isTitle ? nextValue.replace(/[\r\n]+/g, " ") : nextValue.replace(/\r\n?/g, "\n");
  try {
    await call("text_replace_all", [part, node, cleaned]);
    await slides.redrawSlide(index);
    status(`Slide ${index + 1} updated`);
    return true;
  } catch (e: unknown) {
    errorDialog("Misty Slides could not change that text.", e instanceof Error ? e.message : String(e));
    return false;
  }
}

export function init(): void {
  view = "normal";
  token = 0;
  shownIndex = -1;
  shownCount = -1;
  const signal = editorSignal();
  const has = () => !!state.deck;
  register("view.normal", { label: "Normal", checked: () => view === "normal" && !state.reading, run: () => setView("normal") });
  register("view.outline", { label: "Outline View", enabled: has, checked: () => view === "outline", run: () => setView("outline") });
  register("view.slide-sorter", { label: "Slide Sorter", enabled: has, checked: () => view === "sorter", run: () => setView("sorter") });
  register("view.notes-page", { label: "Notes Page", enabled: has, checked: () => view === "notes", run: () => setView("notes") });
  document.addEventListener("misty-slides-changed", () => {
    if (!state.deck) return;
    if (view === "notes" && shownIndex !== state.current) render();
    else if (view === "outline" && shownCount !== state.deck.count) render();
  }, { signal });
  document.addEventListener("misty-slides-slides-built", () => {
    if (view === "outline" || view === "notes") render();
  }, { signal });
  signal.addEventListener("abort", () => {
    revokeNotesPageImg();
  }, { once: true });
}
