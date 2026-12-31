// SPDX-License-Identifier: Apache-2.0

// Slide sections: state pushed to `slidesUiSlice` for React rendering in the thumbnail pane.

import { register } from "./commands";
import { state, request, status } from "./editor.core";
import { openModal, errorDialog } from "./editor.dialogs";
import * as selection from "./editor.selection";
import { editorSignal } from "./domRoot";
import { setSlidesUi, type SlideSectionEntry } from "./slidesUiStore";

const has = (): boolean => !!state.deck && state.deck.count > 0;
let sections: SlideSectionEntry[] = [];
const collapsed = new Set<number>();

const guid = (): string => `{${crypto.randomUUID().toUpperCase()}}`;
const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

async function call(fn: string, args: unknown[]): Promise<unknown> {
  const r = await request({ op: "build", fn, args }, { priority: 8 });
  if (r.undo) selection.noteUndoState(r.undo);
  return r.value;
}

function syncStore(): void {
  setSlidesUi({
    sections: sections.slice(),
    collapsedSections: [...collapsed],
  });
}

export async function refresh(): Promise<void> {
  if (!state.deck) { sections = []; syncStore(); return; }
  try {
    const v = await call("slide_sections", []);
    const next: SlideSectionEntry[] = [];
    if (Array.isArray(v)) {
      for (let i = 0; i + 1 < v.length; i += 2) next.push({ name: String(v[i]), first: Number(v[i + 1]) });
    }
    sections = next;
  } catch { sections = []; }
  syncStore();
}

function sectionOf(i: number): number {
  let at = -1;
  sections.forEach((s, k) => { if (s.first <= i) at = k; });
  return at;
}

export function toggleSection(first: number): void {
  if (collapsed.has(first)) collapsed.delete(first);
  else collapsed.add(first);
  syncStore();
}

export function renameSectionAt(k: number): void {
  renameDialog(k);
}

function nameDialog(title: string, value: string, apply: (name: string) => void): void {
  openModal({
    kind: "prompt",
    title,
    label: "Section name",
    value,
    maxLength: 255,
    submitLabel: title.startsWith("Rename") ? "Rename" : "Add",
    onSubmit: apply,
  });
}

async function edit(what: string, fn: string, args: unknown[]): Promise<void> {
  try {
    await call(fn, args);
    await refresh();
  } catch (e) {
    errorDialog(`Misty Slides could not ${what}.`, errorMessage(e));
  }
}

function addDialog(): void {
  const at = state.current;
  if (sections.some((s) => s.first === at)) { status("This slide already starts a section"); return; }
  nameDialog("Add Section", "Untitled Section", (name) => { void edit("add the section", "section_add", [at, name, guid(), guid()]); });
}

function renameDialog(k = sectionOf(state.current)): void {
  const s = sections[k];
  if (!s) return;
  nameDialog("Rename Section", s.name, (name) => { void edit("rename the section", "section_rename", [k, name]); });
}

function removeSection(): void {
  const k = sectionOf(state.current);
  if (k < 0) return;
  void edit("remove the section", "section_remove", [k]);
}

export function init(): void {
  const inOne = (): boolean => has() && sectionOf(state.current) >= 0;
  register("slide.section.add", { label: "Add Section", enabled: has, run: addDialog });
  register("slide.section.rename", { label: "Rename Section", enabled: inOne, run: () => renameDialog() });
  register("slide.section.remove", { label: "Remove Section", enabled: inOne, run: removeSection });
  register("slide.section.collapse-all", { label: "Collapse All", enabled: () => has() && sections.length > 0, run: () => { for (const s of sections) collapsed.add(s.first); syncStore(); } });
  register("slide.section.expand-all", { label: "Expand All", enabled: () => has() && sections.length > 0, run: () => { collapsed.clear(); syncStore(); } });
  const signal = editorSignal();
  document.addEventListener("misty-slides-slides-built", () => { collapsed.clear(); void refresh(); }, { signal });
  let timer = 0;
  document.addEventListener("misty-slides-changed", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { void refresh(); }, 250);
  }, { signal });
  signal.addEventListener("abort", () => {
    window.clearTimeout(timer);
    sections = [];
    collapsed.clear();
  }, { once: true });
}
