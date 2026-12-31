// SPDX-License-Identifier: Apache-2.0

// Find (Ctrl+F), Replace (Ctrl+H), and Reset Slide — dialogs rendered by `SlidesModal.tsx`.

import { register } from "./commands";
import { state, request, status, changed } from "./editor.core";
import { openModal, errorDialog } from "./editor.dialogs";
import * as selection from "./editor.selection";
import * as slides from "./editor.slides";

interface FindMatch {
  index: number;
  part: number;
  node: number;
  start: number;
  end: number;
}

export interface FindStateSnapshot {
  query: string;
  with: string;
  matchCase: boolean;
}

const errMsg = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const has = (): boolean => !!state.deck;

const last = {
  query: "",
  with: "",
  matchCase: false,
  at: -1,
  matches: [] as FindMatch[],
};

export function getFindState(): FindStateSnapshot {
  return { query: last.query, with: last.with, matchCase: last.matchCase };
}

async function textCall<T = unknown>(fn: string, args: unknown[]): Promise<T> {
  const r = (await request({ op: "text", fn, args }, { priority: 9 })) as unknown as { value: T; undo?: number[] };
  if (r.undo) selection.noteUndoState(r.undo);
  return r.value;
}

async function search(): Promise<FindMatch[]> {
  const v = await textCall<number[]>("find_text", [last.query, last.matchCase]);
  const m: FindMatch[] = [];
  for (let i = 0; i + 4 < v.length; i += 5) {
    m.push({ index: v[i], part: v[i + 1], node: v[i + 2], start: v[i + 3], end: v[i + 4] });
  }
  last.matches = m;
  return m;
}

export async function findNextAction(query: string, matchCase: boolean): Promise<string> {
  if (query !== last.query || matchCase !== last.matchCase) last.at = -1;
  last.query = query;
  last.matchCase = matchCase;
  if (!last.query) return "";
  const m = await search();
  if (!m.length) return `"${last.query}" was not found.`;
  const from = last.at >= 0 ? last.at + 1 : m.findIndex((x) => x.index >= state.current);
  last.at = from >= 0 && from < m.length ? from : 0;
  const hit = m[last.at];
  if (hit.index !== state.current) slides.go(hit.index);
  selection.selectNode(hit.node);
  await selection.refresh();
  return `Match ${last.at + 1} of ${m.length}, on slide ${hit.index + 1}.`;
}

export async function replaceOneAction(query: string, withText: string, matchCase: boolean): Promise<string> {
  if (query !== last.query || matchCase !== last.matchCase) last.at = -1;
  last.query = query;
  last.with = withText;
  last.matchCase = matchCase;
  const hit = last.matches[last.at];
  if (!hit) return findNextAction(query, matchCase);
  try {
    await textCall("replace_text_one", [hit.part, hit.node, hit.start, hit.end, last.with]);
    await slides.redrawSlide(hit.index);
    last.at -= 1;
    return findNextAction(query, matchCase);
  } catch (e: unknown) {
    errorDialog("Misty Slides could not replace that.", errMsg(e));
    return "";
  }
}

export async function replaceAllAction(query: string, withText: string, matchCase: boolean): Promise<string> {
  last.query = query;
  last.with = withText;
  last.matchCase = matchCase;
  if (!last.query || !state.deck) return "";
  try {
    const n = await textCall<number>("replace_text_all", [last.query, last.with, last.matchCase]);
    for (let i = 0; i < state.deck.count; i++) void slides.redrawSlide(i);
    last.at = -1;
    const msg = n ? `Replaced ${n} ${n === 1 ? "match" : "matches"}.` : `"${last.query}" was not found.`;
    status(msg);
    return msg;
  } catch (e: unknown) {
    errorDialog("Misty Slides could not replace those.", errMsg(e));
    return "";
  }
}

export function openFindDialog(replace: boolean): void {
  openModal({ kind: "find", replace });
}

async function resetSlide(): Promise<void> {
  const index = state.current;
  try {
    const r = (await request({ op: "build", fn: "reset_slide", args: [index] }, { priority: 9 })) as unknown as { value: boolean; undo?: number[] };
    if (r.undo) selection.noteUndoState(r.undo);
    await slides.redrawSlide(index);
    await selection.refresh();
    status(r.value ? "Slide reset to its layout" : "The slide already matches its layout");
    changed();
  } catch (e: unknown) {
    errorDialog("Misty Slides could not reset the slide.", errMsg(e));
  }
}

export function init(): void {
  register("edit.find", { label: "Find", shortcut: "Ctrl+F", enabled: has, run: () => openFindDialog(false) });
  register("edit.replace", { label: "Replace", shortcut: "Ctrl+H", enabled: has, run: () => openFindDialog(true) });
  register("home.reset", { label: "Reset Slide", enabled: has, run: () => { void resetSlide(); } });
}

export function onKey(e: KeyboardEvent): boolean {
  const mod = e.ctrlKey || e.metaKey;
  if (!mod || e.altKey || e.shiftKey || !has()) return false;
  if (e.key === "f" || e.key === "F") { e.preventDefault(); openFindDialog(false); return true; }
  if (e.key === "h" || e.key === "H") { e.preventDefault(); openFindDialog(true); return true; }
  return false;
}
