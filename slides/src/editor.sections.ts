// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Home > Section (`UX-006`): Add Section, Rename Section, Remove Section, Collapse
// All and Expand All, and each section's header in the thumbnail pane, which a click
// collapses or expands, as PowerPoint's.
//
// A header sits inside the thumbnail of the section's first slide, so the pane's
// items stay one a slide and every index into it holds. Section names are document
// text and reach the page through `textContent` and `value` only. Each edit is one
// engine op and one undo step; a section id is a GUID made here with the browser's
// `crypto.randomUUID`, as the engine takes randomness from its host.

import { register } from "./commands";
import { state, request, status } from "./editor.core";
import { showModal, closeModal, errorDialog } from "./editor.dialogs";
import * as selection from "./editor.selection";
import { editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";

interface SectionEntry {
  name: string;
  first: number;
}

const has = (): boolean => !!state.deck && state.deck.count > 0;
let sections: SectionEntry[] = [];            // [{ name, first }]
const collapsed = new Set<number>();          // by first slide's place, for this view only

const guid = (): string => `{${crypto.randomUUID().toUpperCase()}}`;

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

async function call(fn: string, args: unknown[]): Promise<unknown> {
  const r = await request({ op: "build", fn, args }, { priority: 8 });
  if (r.undo) selection.noteUndoState(r.undo);
  return r.value;
}

export async function refresh(): Promise<void> {
  if (!state.deck) { sections = []; paint(); return; }
  try {
    const v = await call("slide_sections", []);
    const next: SectionEntry[] = [];
    if (Array.isArray(v)) {
      for (let i = 0; i + 1 < v.length; i += 2) next.push({ name: String(v[i]), first: Number(v[i + 1]) });
    }
    sections = next;
  } catch { sections = []; }
  paint();
}

/// The section holding slide `i`, by its place in `sections`; -1 for none.
function sectionOf(i: number): number {
  let at = -1;
  sections.forEach((s, k) => { if (s.first <= i) at = k; });
  return at;
}

function paint(): void {
  const list = elementOf(currentScope(), "thumbs");
  if (!list) return;
  for (const h of list.querySelectorAll(".thumb-sec")) h.remove();
  for (const li of list.children) li.classList.remove("has-sec", "sec-hidden", "sec-collapsed");
  sections.forEach((s, k) => {
    const li = list.children[s.first];
    if (!li) return;
    const head = document.createElement("button");
    head.type = "button";
    head.className = "thumb-sec";
    const end = k + 1 < sections.length ? sections[k + 1].first : list.children.length;
    const shut = collapsed.has(s.first);
    head.setAttribute("aria-expanded", shut ? "false" : "true");
    head.textContent = `${shut ? "▸" : "▾"} ${s.name} (${end - s.first})`;
    head.title = shut ? "Expand Section" : "Collapse Section";
    head.addEventListener("click", (e: MouseEvent) => {
      e.stopPropagation();
      if (collapsed.has(s.first)) collapsed.delete(s.first); else collapsed.add(s.first);
      paint();
    });
    head.addEventListener("dblclick", (e: MouseEvent) => { e.stopPropagation(); renameDialog(k); });
    li.classList.add("has-sec");
    li.prepend(head);
    if (shut) {
      li.classList.add("sec-collapsed");
      for (let i = s.first + 1; i < end; i++) list.children[i]?.classList.add("sec-hidden");
    }
  });
}

function nameDialog(title: string, value: string, apply: (name: string) => void): void {
  showModal(title, (body) => {
    const label = document.createElement("label");
    label.className = "fp-row";
    label.appendChild(document.createTextNode("Section name "));
    const input = document.createElement("input");
    input.type = "text";
    input.className = "fp-input";
    input.maxLength = 255;
    input.value = value;
    label.appendChild(input);
    const ok = document.createElement("button");
    ok.type = "button";
    ok.className = "misty-slides-btn primary";
    ok.textContent = title.startsWith("Rename") ? "Rename" : "Add";
    const go = (): void => { const v = input.value.trim(); if (!v) { input.focus(); return; } closeModal(); apply(v); };
    ok.addEventListener("click", go);
    input.addEventListener("keydown", (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); go(); } });
    body.append(label, ok);
    window.setTimeout(() => { input.focus(); input.select(); }, 0);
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
  register("slide.section.collapse-all", { label: "Collapse All", enabled: () => has() && sections.length > 0, run: () => { for (const s of sections) collapsed.add(s.first); paint(); } });
  register("slide.section.expand-all", { label: "Expand All", enabled: () => has() && sections.length > 0, run: () => { collapsed.clear(); paint(); } });
  const signal = editorSignal();
  // A rebuilt pane, another deck, an undo or redo: read the list again.
  document.addEventListener("misty-slides-slides-built", () => { collapsed.clear(); void refresh(); }, { signal });
  // The read is a small list and draws nothing, so it follows every change, settled.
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
