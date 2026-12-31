// SPDX-License-Identifier: Apache-2.0

// Selection Pane state — rendered in React via `SlidesSidePanel.tsx`.

import { state, request, status } from "./editor.core";
import { register } from "./commands";
import * as host from "./editor.panehost";
import * as selection from "./editor.selection";
import * as slides from "./editor.slides";
import { errorDialog } from "./editor.dialogs";
import { editorSignal } from "./domRoot";
import { setSlidesUi, type SelectionPaneItem } from "./slidesUiStore";

const has = (): boolean => !!state.deck && state.deck.count > 0;

let items: SelectionPaneItem[] = [];
let lastJson = "";
let readFor = -1;

const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const zOf = (i: number): number => items.length - 1 - i;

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

function publish(): void {
  setSlidesUi({
    selectionItems: items.slice(),
    selectedNodes: selection.selectedNodes().slice(),
  });
}

async function read(force = false): Promise<void> {
  if (!host.isOpen("selection") || !has()) return;
  const index = state.current;
  try {
    const json = await call("selection_list", [index]);
    if (typeof json !== "string") return;
    if (!force && json === lastJson && readFor === index) { publish(); return; }
    lastJson = json;
    readFor = index;
    items = JSON.parse(json) as SelectionPaneItem[];
    publish();
  } catch (e) {
    status(`The shapes could not be listed: ${errorMessage(e)}`);
  }
}

export function selectSelectionItem(item: SelectionPaneItem): void {
  if (item.hidden) {
    status("A hidden shape cannot be selected on the slide; show it first");
    return;
  }
  selection.selectNode(item.node);
  void slides.redrawSlide(state.current).then(publish);
}

export async function renameSelectionItem(node: number, name: string): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed) return;
  await edit("rename the shape", "rename_shape", [node, trimmed]);
  status(`Renamed to ${trimmed}`);
}

export function toggleSelectionHidden(item: SelectionPaneItem): void {
  void edit(item.hidden ? "show the shape" : "hide the shape", "set_shape_hidden", [item.node, !item.hidden]);
}

export function reorderSelectionItem(fromIndex: number, toIndex: number): void {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= items.length || toIndex >= items.length) return;
  void edit("reorder the shapes", "move_shape_z", [items[fromIndex].node, zOf(toIndex)]);
}

export async function setAllSelectionHidden(hidden: boolean): Promise<void> {
  const todo = items.filter((x) => x.hidden !== hidden);
  for (const x of todo) await call("set_shape_hidden", [state.current, x.node, hidden]).catch(() => {});
  await slides.redrawSlide(state.current);
  await read(true);
}

export function init(): void {
  host.registerPane("selection", {
    title: "Selection",
    open: () => { lastJson = ""; void read(true); },
    refresh: () => { void read(); },
    closed: () => { readFor = -1; },
  });
  register("arrange.selection-pane", { label: "Selection Pane", enabled: has, checked: () => host.isOpen("selection"), run: () => host.toggle("selection") });
  let pending = 0;
  const signal = editorSignal();
  document.addEventListener("misty-slides-changed", () => {
    if (!host.isOpen("selection")) return;
    window.clearTimeout(pending);
    pending = window.setTimeout(() => { void read(readFor !== state.current); }, 60);
  }, { signal });
  signal.addEventListener("abort", () => {
    window.clearTimeout(pending);
    items = [];
    lastJson = "";
    readFor = -1;
  }, { once: true });
}
