// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The status bar and the sheet-tab row, as Excel draws and runs them.
//
// - **Customize Status Bar** (`XL-UX-030`): right-click the bar for Excel's
//   checkable list, persisted as an editor preference. Only the entries whose
//   state exists in Misty Sheets are offered (docs/95 rule 9 and the "no dead
//   controls" rule): Excel's Scroll Lock, Fixed Decimal, Overtype Mode, End
//   Mode, Macro Recording, Selection Mode, Page Number, Upload Status, View
//   Shortcuts and the Flash Fill / Signatures / Permissions rows describe
//   features this editor does not have, and a tick that changes nothing is a
//   fake control.
// - **Messages end with the selection** (`XL-UX-032`): the bar shows the cell
//   mode and brief prompts. A message a command leaves there is taken down by
//   the next selection change; the few lines that are *states* rather than
//   messages (the collaboration connection) are written with `holdStatus()`.
// - **The tab-row splitter** (`XL-UX-033`, `XL-UX-052`): the horizontal
//   scrollbar shares the sheet-tab row, and the box between them trades one's
//   room for the other's.

import { bodyEl, editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";
import {
  draw,
  fmtNum,
  invalidateTrackSize,
  modeEl,
  state,
  status,
} from "./editor.core";
import { selectionSummary, updateStats } from "./editor.selection";

export interface StatusItem {
  key: string;
  label: string;
  on: boolean;
  sep?: boolean;
}

export interface CloseStatusMenuOptions {
  restoreFocus?: boolean;
}

interface ExtendedFocusOptions extends FocusOptions {
  focusVisible?: boolean;
}

// --- Preferences --------------------------------------------------------------

/// Excel's rows that Misty Sheets can honour, in Excel's menu order, with Excel's
/// defaults (support.microsoft.com, "Excel status bar options"). The order of
/// Zoom Slider and Zoom follows the menu in Excel for Microsoft 365, which puts
/// the slider first as the bar does [unverified: the support page lists Zoom
/// first].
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
    const saved = JSON.parse((localStorage.getItem(PREF_KEY) ?? localStorage.getItem("oc-status-bar")) || "{}") as Record<string, unknown>;
    for (const it of STATUS_ITEMS) if (typeof saved[it.key] === "boolean") out[it.key] = saved[it.key] as boolean;
  } catch {}
  return out;
}

/// Whether the bar shows `key`. Read on every `updateStats()`, so it is a
/// lookup in a held object rather than a `localStorage` parse.
export function statusPref(key: string): boolean {
  if (!prefs) prefs = loadPrefs();
  return !!prefs[key];
}

function setPref(key: string, on: boolean): void {
  if (!prefs) prefs = loadPrefs();
  prefs[key] = on;
  // Only what differs from Excel's defaults is stored, so a default that is
  // ever corrected reaches people who never touched it.
  const diff: Record<string, boolean> = {};
  for (const it of STATUS_ITEMS) if (prefs[it.key] !== it.on) diff[it.key] = prefs[it.key];
  try { localStorage.setItem(PREF_KEY, JSON.stringify(diff)); } catch {}
  applyPrefs();
}

function applyPrefs(): void {
  const bar = elementOf(currentScope(), "status-bar");
  if (!bar) return;
  bar.classList.toggle("sb-off-cell-mode", !statusPref("cellMode"));
  bar.classList.toggle("sb-off-zoom-slider", !statusPref("zoomSlider"));
  bar.classList.toggle("sb-off-zoom", !statusPref("zoom"));
  renderLocks();
  updateStats();
}

// --- Lock keys ------------------------------------------------------------------

/// What the browser last reported. A page cannot ask for the lock state; every
/// key and pointer event carries it, so it is known from the first one.
const locks = { caps: false, num: false };

function renderLocks(): void {
  const caps = elementOf(currentScope(), "sb-caps-lock");
  const num = elementOf(currentScope(), "sb-num-lock");
  if (caps) caps.hidden = !(statusPref("capsLock") && locks.caps);
  if (num) num.hidden = !(statusPref("numLock") && locks.num);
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

// --- Messages that end with the selection ------------------------------------

/// Text nodes written by `holdStatus()`: states, not messages.
const held = new WeakSet<Node>();
/// The text of the bar and the selection it was written under. Stamped by a
/// `MutationObserver` rather than from `draw()`: a command that writes its
/// message and does not redraw would otherwise be stamped at the *next*
/// selection — the one that should have taken it down — and outlive it. The
/// observer runs at the end of the task that wrote, so a command that writes
/// and then moves the selection (a paste, a sort) is stamped where it left the
/// selection, which is the selection its message is about.
let seenText: string | null = null;
let seenAt = "";

/// Write a line that describes a standing state — the collaboration
/// connection — and so must not be taken down by a selection change.
export function holdStatus(text: string): void {
  if (!status) return;
  status.textContent = text;
  if (status.firstChild) held.add(status.firstChild);
}

function selectionKey(): string {
  const s = state.sel, a = state.anchor || s;
  return `${state.sheet}:${a.row},${a.col}:${s.row},${s.col}:${state.ranges.length}:${state.selKind}`;
}

function stamp(): void {
  seenText = status ? status.textContent : "";
  seenAt = selectionKey();
}

/// Called every frame from `draw()`. Cheap: a string compare in the steady
/// state.
///
/// When the selection moves on from the one a message was written under, the
/// message goes (`XL-UX-032`). Errors (`.err`) have their own rule, scoped to
/// the active cell (`UX-SHELL-03`); a file job's progress line stays while the
/// job runs; and a held state stays until something replaces it. A `.warn`
/// stays too: it is the import report naming what an open did not keep
/// (`reportImportIssues`), or the time budget's "stopped before it finished"
/// beside its Keep waiting button — the bar is the only place either is said,
/// and the "no silent data loss" contract does not end with an arrow key.
export function dropStaleStatusMessage(): void {
  if (!status) return;
  const text = status.textContent;
  // Written since the observer last ran (it is about to): leave it to stamp.
  if (seenText === null || text !== seenText) return;
  if (!text || selectionKey() === seenAt) return;
  if (status.querySelector(".err, .warn") || elementOf(currentScope(), "file-progress")) return;
  if (status.firstChild && held.has(status.firstChild)) return;
  // End mode is armed until the next arrow, which `setEndMode` clears itself.
  if (state.endMode) return;
  status.textContent = "";
  seenText = "";
}

// --- Customize Status Bar --------------------------------------------------------

function itemValue(key: string): string {
  const sum = selectionSummary();
  const num = (v: number): string => (sum && sum.numeric > 0 ? fmtNum(v) : "");
  switch (key) {
    case "cellMode": return modeEl ? (modeEl.textContent ?? "") : "";
    case "capsLock": return locks.caps ? "On" : "Off";
    case "numLock": return locks.num ? "On" : "Off";
    case "average": return sum ? num(sum.sum / sum.numeric) : "";
    case "count": return sum ? String(sum.count) : "";
    case "numericalCount": return sum ? String(sum.numeric) : "";
    case "minimum": return sum ? num(sum.min) : "";
    case "maximum": return sum ? num(sum.max) : "";
    case "sum": return sum ? num(sum.sum) : "";
    case "zoom": return `${Math.round((state.zoom || 1) * 100)}%`;
    default: return "";
  }
}

/// Where the keyboard was when the menu opened — the grid, nearly always.
/// The menu takes focus for its arrow keys; closing it must hand focus back,
/// or it falls to <body> and the next entry typed reaches nothing, where
/// Excel's Escape returns straight to the worksheet.
let returnFocus: HTMLElement | null = null;

export function closeStatusMenu({ restoreFocus = true }: CloseStatusMenuOptions = {}): void {
  const m = elementOf(currentScope(), "status-customize");
  if (!m) return;
  const back = returnFocus;
  returnFocus = null;
  m.remove();
  document.removeEventListener("mousedown", onOutside, true);
  document.removeEventListener("keydown", onMenuKey, true);
  if (restoreFocus && back && back.isConnected) back.focus({ preventScroll: true });
}

function onOutside(e: MouseEvent): void {
  const m = elementOf(currentScope(), "status-customize");
  // A click away lands focus where it was aimed; only an empty landing (the
  // bar itself, which takes no focus) falls back to where the keyboard was.
  if (m && !e.composedPath().includes(m)) {
    const back = returnFocus;
    closeStatusMenu({ restoreFocus: false });
    setTimeout(() => {
      const a = document.activeElement;
      if ((!a || a === bodyEl()) && back && back.isConnected) back.focus({ preventScroll: true });
    }, 0);
  }
}

function onMenuKey(e: KeyboardEvent): void {
  const m = elementOf(currentScope(), "status-customize");
  if (!m) return;
  const items = Array.from(m.querySelectorAll<HTMLElement>("[role=menuitemcheckbox]"));
  const rootNode = m.getRootNode();
  const activeEl = rootNode instanceof Document || rootNode instanceof ShadowRoot ? rootNode.activeElement : document.activeElement;
  const at = activeEl instanceof HTMLElement ? items.indexOf(activeEl) : -1;
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeStatusMenu(); return; }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault(); e.stopPropagation();
    const step = e.key === "ArrowDown" ? 1 : -1;
    items[(at + step + items.length) % items.length]?.focus();
  }
}

export function openStatusMenu(x: number, y: number): void {
  closeStatusMenu({ restoreFocus: false });
  const active = document.activeElement;
  returnFocus = active instanceof HTMLElement && active !== bodyEl() ? active : elementOf(currentScope(), "grid");
  const menu = document.createElement("div");
  menu.className = "popmenu ctx-menu sb-menu";
  menu.id = "status-customize";
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Customize Status Bar");
  const title = document.createElement("div");
  title.className = "sb-menu-title";
  title.textContent = "Customize Status Bar";
  menu.appendChild(title);
  for (const it of STATUS_ITEMS) {
    if (it.sep) menu.appendChild(document.createElement("div")).className = "menu-sep";
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "menuitemcheckbox");
    b.dataset.key = it.key;
    const label = document.createElement("span");
    label.className = "sb-item-label";
    label.textContent = it.label;
    const value = document.createElement("span");
    value.className = "sb-item-value";
    b.append(label, value);
    const paint = (): void => {
      b.setAttribute("aria-checked", String(statusPref(it.key)));
      value.textContent = itemValue(it.key);
    };
    paint();
    // Excel's menu stays open on a tick, so several can be changed at once.
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      setPref(it.key, !statusPref(it.key));
      paint();
    });
    menu.appendChild(b);
  }
  menu.style.left = "0px";
  menu.style.top = "0px";
  menu.style.visibility = "hidden";
  bodyEl().appendChild(menu);
  const h = menu.offsetHeight, w = menu.offsetWidth;
  // Above the pointer when it does not fit below — which, from a bar at the
  // bottom of the window, is nearly always.
  menu.style.top = `${y + h > window.innerHeight ? Math.max(4, y - h) : y}px`;
  menu.style.left = `${x + w > window.innerWidth ? Math.max(4, x - w) : x}px`;
  menu.style.visibility = "visible";
  // Focused for the keyboard, without a ring for a mouse-opened menu.
  const firstItem = menu.querySelector<HTMLElement>("[role=menuitemcheckbox]");
  const focusOpts: ExtendedFocusOptions = { focusVisible: false };
  firstItem?.focus(focusOpts);
  document.addEventListener("mousedown", onOutside, { capture: true, signal: editorSignal() });
  document.addEventListener("keydown", onMenuKey, { capture: true, signal: editorSignal() });
}

// --- The tab-row splitter ------------------------------------------------------

function wireSplitter(): void {
  const split = elementOf(currentScope(), "sheet-bar-split");
  const tabs = elementOf(currentScope(), "sheet-tabs");
  const bar = elementOf(currentScope(), "sheet-bar");
  const track = elementOf(currentScope(), "hscroll");
  if (!split || !tabs || !bar) return;
  const MIN_TABS = 60, MIN_TRACK = 48;
  const setWidth = (px: number): void => {
    const room = track ? tabs.getBoundingClientRect().width + track.getBoundingClientRect().width : px;
    const w = Math.max(MIN_TABS, Math.min(px, room - MIN_TRACK));
    bar.style.setProperty("--misty-sheets-tab-split", `${Math.round(w)}px`);
  };
  let drag: { x: number; w: number } | null = null;
  split.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    drag = { x: e.clientX, w: tabs.getBoundingClientRect().width };
    split.classList.add("drag");
  });
  window.addEventListener("mousemove", (e) => {
    if (!drag) return;
    setWidth(drag.w + e.clientX - drag.x);
  }, { signal: editorSignal() });
  window.addEventListener("mouseup", () => {
    if (!drag) return;
    drag = null;
    split.classList.remove("drag");
  }, { signal: editorSignal() });
  // Excel's double-click puts the split back where it started.
  split.addEventListener("dblclick", () => bar.style.removeProperty("--misty-sheets-tab-split"));
  split.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    setWidth(tabs.getBoundingClientRect().width + (e.key === "ArrowRight" ? 24 : -24));
  });
  // The thumb is laid out against the track's width, which `updateScrollbars`
  // caches; any change to the track — the splitter, a window resize, a host
  // hiding the tabs — has to drop that cache or the thumb runs off its track.
  if (track && typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => { invalidateTrackSize(); draw(); });
    ro.observe(track);
    editorSignal().addEventListener("abort", () => ro.disconnect(), { once: true });
  }
}

// --- Wiring ----------------------------------------------------------------------

let wired = false;

/// Called once at boot, after the status bar's controls exist.
export function wireStatusBar(): void {
  if (wired) return;
  wired = true;
  editorSignal().addEventListener("abort", () => { wired = false; }, { once: true });
  prefs = loadPrefs();
  applyPrefs();
  const bar = elementOf(currentScope(), "status-bar");
  bar?.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    openStatusMenu(e.clientX, e.clientY);
  });
  for (const type of ["keydown", "keyup", "mousedown"] as const) {
    document.addEventListener(type, noteLocks, { capture: true, signal: editorSignal() });
  }
  wireSplitter();
  if (status) {
    stamp();
    const mo = new MutationObserver(stamp);
    mo.observe(status, { childList: true, characterData: true, subtree: true });
    editorSignal().addEventListener("abort", () => mo.disconnect(), { once: true });
  }
}
