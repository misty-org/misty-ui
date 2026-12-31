// SPDX-License-Identifier: Apache-2.0

// Status bar preferences, lock indicators, selection-scoped messages, and Customize Status Bar menu
// backed by `sheetsUiSlice`.

import { editorSignal } from "./domRoot";
import { surfaceOf } from "./scope";
import { draw, fmtNum, invalidateTrackSize, state } from "./editor.core";
import { selectionSummary, updateStats } from "./editor.selection";
import { getSheetsUi, setSheetsUi, type SheetsContextMenuItem } from "./sheetsUiStore";

export interface StatusItem {
  key: string;
  label: string;
  on: boolean;
  sep?: boolean;
}

export interface CloseStatusMenuOptions {
  restoreFocus?: boolean;
}

export const STATUS_ITEMS: StatusItem[] = [
  { key: "cellMode", label: "Cell Mode", on: true },
  { key: "capsLock", label: "Caps Lock", on: false },
  { key: "numLock", label: "Num Lock", on: false },
  { key: "average", label: "Average", on: true, sep: true },
  { key: "count", label: "Count", on: true },
  { key: "numericalCount", label: "Numerical Count", on: false },
  { key: "minimum", label: "Minimum", on: false },
  { key: "maximum", label: "Maximum", on: false },
  { key: "sum", label: "Sum", on: true },
  { key: "zoomSlider", label: "Zoom Slider", on: true, sep: true },
  { key: "zoom", label: "Zoom", on: true },
];

const PREF_KEY = "misty-sheets-status-bar";
let prefs: Record<string, boolean> | null = null;

function loadPrefs(): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const it of STATUS_ITEMS) out[it.key] = it.on;
  try {
    const saved = JSON.parse(localStorage.getItem(PREF_KEY) || "{}") as Record<string, unknown>;
    for (const it of STATUS_ITEMS) if (typeof saved[it.key] === "boolean") out[it.key] = saved[it.key] as boolean;
  } catch {}
  return out;
}

export function statusPref(key: string): boolean {
  if (!prefs) prefs = loadPrefs();
  return !!prefs[key];
}

export function setStatusPref(key: string, on: boolean): void {
  if (!prefs) prefs = loadPrefs();
  prefs[key] = on;
  const diff: Record<string, boolean> = {};
  for (const it of STATUS_ITEMS) if (prefs[it.key] !== it.on) diff[it.key] = prefs[it.key];
  try { localStorage.setItem(PREF_KEY, JSON.stringify(diff)); } catch {}
  applyPrefs();
}

function applyPrefs(): void {
  if (!prefs) prefs = loadPrefs();
  setSheetsUi({ statusPrefs: { ...prefs } });
  renderLocks();
  updateStats();
}

const locks = { caps: false, num: false };

function renderLocks(): void {
  setSheetsUi({
    capsLock: statusPref("capsLock") && locks.caps,
    numLock: statusPref("numLock") && locks.num,
  });
}

function noteLocks(e: Event): void {
  if (!("getModifierState" in e) || typeof (e as KeyboardEvent | MouseEvent).getModifierState !== "function") return;
  const me = e as KeyboardEvent | MouseEvent;
  const caps = me.getModifierState("CapsLock");
  const num = me.getModifierState("NumLock");
  if (caps === locks.caps && num === locks.num) return;
  locks.caps = caps;
  locks.num = num;
  renderLocks();
}

let seenText: string | null = null;
let seenAt = "";

function selectionKey(): string {
  const s = state.sel, a = state.anchor || s;
  return `${state.sheet}:${a.row},${a.col}:${s.row},${s.col}:${state.ranges.length}:${state.selKind}`;
}

export function dropStaleStatusMessage(): void {
  const ui = getSheetsUi();
  if (!ui) return;
  const now = ui.statusText;
  if (now !== seenText) {
    seenText = now;
    seenAt = selectionKey();
    return;
  }
  if (!now || ui.statusKind !== "normal" || ui.fileProgress || ui.keepWaiting) return;
  const here = selectionKey();
  if (here !== seenAt) {
    seenText = "";
    seenAt = here;
    setSheetsUi({ statusText: "", statusKind: "normal" });
  }
}

function itemValue(key: string): string {
  const sum = selectionSummary();
  if (key === "average") return sum && sum.numeric ? fmtNum(sum.sum / sum.numeric) : "";
  if (key === "count") return sum && sum.count ? String(sum.count) : "";
  if (key === "numericalCount") return sum && sum.numeric ? String(sum.numeric) : "";
  if (key === "minimum") return sum && sum.numeric ? fmtNum(sum.min) : "";
  if (key === "maximum") return sum && sum.numeric ? fmtNum(sum.max) : "";
  if (key === "sum") return sum && sum.numeric ? fmtNum(sum.sum) : "";
  if (key === "zoom") return `${Math.round((state.zoom || 1) * 100)}%`;
  if (key === "capsLock") return locks.caps ? "On" : "";
  if (key === "numLock") return locks.num ? "On" : "";
  return "";
}

export function closeStatusMenu(_opts?: CloseStatusMenuOptions): void {
  setSheetsUi({ contextMenu: null });
}

export function openStatusMenu(x: number, y: number): void {
  const items: SheetsContextMenuItem[] = [{ kind: "label", label: "Customize Status Bar" }];
  for (const it of STATUS_ITEMS) {
    if (it.sep) items.push({ kind: "separator" });
    const val = itemValue(it.key);
    items.push({
      kind: "item",
      label: it.label,
      shortcut: val || undefined,
      checked: statusPref(it.key),
      onSelect: () => { setStatusPref(it.key, !statusPref(it.key)); },
    });
  }
  setSheetsUi({ contextMenu: { x, y, items } });
}

let wired = false;

export function wireStatusBar(): void {
  if (wired) return;
  wired = true;
  editorSignal().addEventListener("abort", () => { wired = false; }, { once: true });
  prefs = loadPrefs();
  applyPrefs();
  for (const type of ["keydown", "keyup", "mousedown"] as const) {
    document.addEventListener(type, noteLocks, { capture: true, signal: editorSignal() });
  }
  const track = surfaceOf().hscroll;
  if (track && typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => { invalidateTrackSize(); draw(); });
    ro.observe(track);
    editorSignal().addEventListener("abort", () => ro.disconnect(), { once: true });
  }
}
