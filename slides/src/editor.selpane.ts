// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The Selection Pane (`UX-011`): Home > Arrange > Selection Pane, and Shape Format's.
//
// As PowerPoint's: the slide's shapes, front first; a click selects one, a double click
// or F2 renames it, the eye hides or shows it, Show All and Hide All, and dragging a row
// (or Alt+Shift+Up and Down) moves it in z-order. Each change is one engine call and one
// undo step; a save writes the name, `@hidden`, and the order by moving the shapes'
// elements in the slide. Shape names are document text and reach the DOM through
// `textContent` and input values only.

import { state, request, status } from "./editor.core";
import { register } from "./commands";
import { icon } from "./ribbon";
import * as host from "./editor.panehost";
import * as selection from "./editor.selection";
import * as slides from "./editor.slides";
import { errorDialog } from "./editor.dialogs";
import { editorSignal } from "./dom_root";

interface SelectionItem {
  node: number;
  name: string;
  kind: string;
  hidden: boolean;
}

const has = (): boolean => !!state.deck && state.deck.count > 0;
const KIND: Record<string, string> = { spMk: "Shape", picMk: "Picture", grpSpMk: "Group", graphicFrameMk: "Object", cxnSpMk: "Connector" };

let body: HTMLDivElement | null = null;
let items: SelectionItem[] = [];
let lastJson = "";
let readFor = -1;

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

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

async function call(fn: string, args: unknown[]): Promise<unknown> {
  const r = await request({ op: "review", fn, args }, { priority: 9 });
  if (r.undo) selection.noteUndoState(r.undo);
  return r.value;
}

async function edit(what: string, fn: string, args: unknown[]): Promise<boolean> {
  try {
    const changedIt = Boolean(await call(fn, [state.current, ...args]));
    if (changedIt) {
      await slides.redrawSlide(state.current);
      await read(true);
    }
    return changedIt;
  } catch (e) {
    errorDialog(`Misty Slides could not ${what}.`, errorMessage(e));
    return false;
  }
}

async function read(force = false): Promise<void> {
  if (!body || !has()) return;
  const index = state.current;
  try {
    const json = await call("selection_list", [index]);
    if (typeof json !== "string") return;
    if (!force && json === lastJson && readFor === index) { mark(); return; }
    lastJson = json;
    readFor = index;
    items = JSON.parse(json) as SelectionItem[];
    render();
  } catch (e) {
    status(`The shapes could not be listed: ${errorMessage(e)}`);
  }
}

/// Mark the row of the selected shape.
function mark(): void {
  if (!body) return;
  const chosen = new Set(selection.selectedNodes());
  for (const li of body.querySelectorAll<HTMLElement>(".sp-item")) li.setAttribute("aria-selected", chosen.has(Number(li.dataset.node)) ? "true" : "false");
}

/// z-order place, 0 the back, of the row at list position `i` (the list is front first).
const zOf = (i: number): number => items.length - 1 - i;

function rename(li: HTMLLIElement, item: SelectionItem): void {
  const label = li.querySelector(".sp-name");
  if (!label) return;
  const input = h("input", "fp-input sp-rename");
  input.type = "text";
  input.value = item.name;
  input.maxLength = 255;
  input.setAttribute("aria-label", "Shape name");
  label.replaceWith(input);
  input.focus();
  input.select();
  let done = false;
  const finish = async (keep: boolean): Promise<void> => {
    if (done) return;
    done = true;
    const name = input.value.trim();
    if (keep && name && name !== item.name) {
      await edit("rename the shape", "rename_shape", [item.node, name]);
      status(`Renamed to ${name}`);
    } else render();
  };
  input.addEventListener("keydown", (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Enter") { e.preventDefault(); void finish(true); }
    else if (e.key === "Escape") { e.preventDefault(); void finish(false); }
  });
  input.addEventListener("blur", () => { void finish(true); });
}

let dragFrom = -1;

function render(): void {
  if (!body) return;
  const ol = body.querySelector<HTMLOListElement>(".sp-list");
  const none = body.querySelector<HTMLElement>(".fp-none");
  if (!ol) return;
  const focusedNode = document.activeElement?.closest<HTMLElement>(".sp-item")?.dataset.node;
  ol.textContent = "";
  if (none) none.hidden = items.length > 0;
  items.forEach((item, i) => {
    const li = h("li", "sp-item");
    li.dataset.node = String(item.node);
    li.setAttribute("role", "option");
    li.tabIndex = 0;
    li.draggable = true;
    li.classList.toggle("is-hidden", item.hidden);
    const name = h("span", "sp-name", item.name || KIND[item.kind] || "Shape");
    name.title = `${KIND[item.kind] || "Shape"}: ${item.name}`;
    const eye = h("button", "fp-close sp-eye");
    eye.type = "button";
    const verb = item.hidden ? "Show" : "Hide";
    eye.title = verb;
    eye.setAttribute("aria-label", `${verb} ${item.name || "shape"}`);
    eye.setAttribute("aria-pressed", item.hidden ? "true" : "false");
    eye.appendChild(icon(item.hidden ? "eye_off" : "eye", 16));
    eye.addEventListener("click", (e: MouseEvent) => { e.stopPropagation(); void edit(item.hidden ? "show the shape" : "hide the shape", "set_shape_hidden", [item.node, !item.hidden]); });
    li.append(name, eye);
    li.addEventListener("click", () => {
      if (item.hidden) { status("A hidden shape cannot be selected on the slide; show it first"); return; }
      selection.selectNode(item.node);
      void slides.redrawSlide(state.current).then(mark);
    });
    li.addEventListener("dblclick", () => rename(li, item));
    li.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.target !== li) return;
      e.stopPropagation();
      if (e.key === "F2") { e.preventDefault(); rename(li, item); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); li.click(); }
      else if (e.altKey && e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        const to = e.key === "ArrowUp" ? i - 1 : i + 1;
        if (to >= 0 && to < items.length) void edit("reorder the shapes", "move_shape_z", [item.node, zOf(to)]);
      } else if (e.key === "ArrowDown") { e.preventDefault(); if (li.nextElementSibling instanceof HTMLElement) li.nextElementSibling.focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (li.previousElementSibling instanceof HTMLElement) li.previousElementSibling.focus(); }
    });
    li.addEventListener("dragstart", (e: DragEvent) => {
      dragFrom = i;
      if (e.dataTransfer) { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", ""); }
      li.classList.add("is-dragging");
    });
    li.addEventListener("dragend", () => { dragFrom = -1; li.classList.remove("is-dragging"); for (const x of ol.children) x.classList.remove("drop-before", "drop-after"); });
    li.addEventListener("dragover", (e: DragEvent) => {
      if (dragFrom < 0) return;
      e.preventDefault();
      const r = li.getBoundingClientRect();
      const before = e.clientY < r.top + r.height / 2;
      for (const x of ol.children) x.classList.remove("drop-before", "drop-after");
      li.classList.add(before ? "drop-before" : "drop-after");
    });
    li.addEventListener("drop", (e: DragEvent) => {
      if (dragFrom < 0) return;
      e.preventDefault();
      const r = li.getBoundingClientRect();
      const before = e.clientY < r.top + r.height / 2;
      let to = before ? i : i + 1;
      if (to > dragFrom) to -= 1;
      const from = dragFrom;
      dragFrom = -1;
      if (to !== from) void edit("reorder the shapes", "move_shape_z", [items[from].node, zOf(to)]);
    });
    ol.appendChild(li);
  });
  mark();
  if (focusedNode) ol.querySelector<HTMLElement>(`.sp-item[data-node="${CSS.escape(focusedNode)}"]`)?.focus({ preventScroll: true });
}

async function setAll(hidden: boolean): Promise<void> {
  const todo = items.filter((x) => x.hidden !== hidden);
  for (const x of todo) await call("set_shape_hidden", [state.current, x.node, hidden]).catch(() => {});
  await slides.redrawSlide(state.current);
  await read(true);
}

function build(b: HTMLElement): void {
  body = h("div", "sp-pane");
  const tools = h("div", "sp-tools");
  for (const [label, hidden] of [["Show All", false], ["Hide All", true]] as const) {
    const btn = h("button", "misty-slides-btn", label);
    btn.type = "button";
    btn.addEventListener("click", () => { void setAll(hidden); });
    tools.appendChild(btn);
  }
  const ol = h("ol", "sp-list");
  ol.setAttribute("role", "listbox");
  ol.setAttribute("aria-label", "Shapes on this slide, front first");
  ol.dataset.autofocus = "";
  ol.tabIndex = -1;
  ol.addEventListener("focus", () => ol.querySelector<HTMLElement>(".sp-item")?.focus());
  body.append(tools, ol, h("p", "fp-none", "There are no shapes on this slide."));
  b.appendChild(body);
  lastJson = "";
  void read(true);
}

export function init(): void {
  host.registerPane("selection", { title: "Selection", build, refresh: () => { void read(); }, closed: () => { body = null; readFor = -1; } });
  register("arrange.selection-pane", { label: "Selection Pane", enabled: has, checked: () => host.isOpen("selection"), run: () => host.toggle("selection") });
  let pending = 0;
  const signal = editorSignal();
  document.addEventListener("misty-slides-changed", () => {
    if (!body) return;
    window.clearTimeout(pending);
    pending = window.setTimeout(() => { void read(readFor !== state.current); }, 60);
  }, { signal });
  signal.addEventListener("abort", () => {
    window.clearTimeout(pending);
    body = null;
    items = [];
    lastJson = "";
    readFor = -1;
  }, { once: true });
}
