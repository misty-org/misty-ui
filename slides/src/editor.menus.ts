// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Right-click menus and region keys, as PowerPoint's (`UX-003`, docs/53).
//
// One menu per thing under the pointer: a thumbnail, a shape, text being
// edited, or the slide itself. Each is a list of command ids in
// `ribbon.model.js`, run through the registry, so a verb this build lacks is
// shown disabled there exactly as it is on the ribbon. Shift+F10 and the Menu
// key open the menu for what has focus; Ctrl+F6 moves between the window's
// regions, as the web product does.
//
// A right-click on a shape that is not selected selects it first, as PowerPoint
// does, then shows the shape's menu (`selection.selectForMenu`).

import { state } from "./editor.core";
import { contextMenu } from "./ribbon";
import { CONTEXT_MENUS } from "./ribbon.model";
import { register } from "./commands";
import * as selection from "./editor.selection";
import * as text from "./editor.text";
import * as slides from "./editor.slides";
import { query, editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";

/// Which menu the stage gets now.
function stageMenu() {
  if (text.editing()) return CONTEXT_MENUS.text;
  if (selection.hasSelection()) return CONTEXT_MENUS.shape;
  return CONTEXT_MENUS.slide;
}

function onStage(e: MouseEvent): void {
  if (!state.deck || state.reading || !(e.target instanceof Element) || !e.target.closest("#slide-frame, .stage")) return;
  e.preventDefault();
  selection.selectForMenu(e);
  contextMenu(e.clientX, e.clientY, stageMenu());
}

function onThumbs(e: MouseEvent): void {
  const li = e.target instanceof Element ? e.target.closest<HTMLElement>(".thumb") : null;
  if (!state.deck || !li) return;
  e.preventDefault();
  const i = Number(li.dataset.index);
  if (Number.isInteger(i) && i !== state.current) slides.go(i);
  contextMenu(e.clientX, e.clientY, CONTEXT_MENUS.thumb);
}

/// Shift+F10 or the Menu key: the menu for the focused region, at its centre
/// (thumbnails: at the current slide).
function menuFromKeyboard(): void {
  const a = document.activeElement;
  if (a?.closest?.("#slide-pane")) {
    const thumbs = elementOf(currentScope(), "thumbs");
    const li = thumbs?.children[state.current];
    const target = li || thumbs;
    if (!target) return;
    const r = target.getBoundingClientRect();
    contextMenu(r.left + 24, r.top + r.height / 2, CONTEXT_MENUS.thumb);
    return;
  }
  const frame = elementOf(currentScope(), "slide-frame");
  if (!frame) return;
  const r = frame.getBoundingClientRect();
  contextMenu(r.left + r.width / 2, r.top + r.height / 2, stageMenu());
}

/// Ctrl+F6 order on the web (docs/49): slide, notes, status bar, title bar,
/// ribbon, thumbnails.
const REGIONS = ["#stage", "#notes-pane", "#pane-host:not([hidden])", ".bottom-bar button:not(:disabled)", ".rb-search-input", ".rb-tab.is-on", "#thumbs"];
function cycleRegion(dir: number): void {
  const els = REGIONS.map((s) => query<HTMLElement>(s)).filter((n): n is HTMLElement => !!n && n.offsetParent !== null);
  if (!els.length) return;
  const i = els.findIndex((n) => n.contains(document.activeElement));
  const next = els[(i + dir + els.length) % els.length];
  // The notes are edited in place (`UX-011`): the region's focus is their text box.
  if (next.id === "notes-pane") { elementOf(currentScope(), "notes-text")?.focus({ preventScroll: true }); return; }
  next.focus({ preventScroll: true });
}

export function registerMenuCommands(): void {
  register("view.context-menu", { label: "Show Context Menu", shortcut: "Shift+F10", enabled: () => !!state.deck, run: menuFromKeyboard });
  register("view.next-region", { label: "Next Region", shortcut: "Ctrl+F6", run: () => cycleRegion(1) });
}

export function init(): void {
  elementOf(currentScope(), "stage")?.addEventListener("contextmenu", onStage);
  elementOf(currentScope(), "slide-pane")?.addEventListener("contextmenu", onThumbs);
  document.addEventListener("keydown", (e: KeyboardEvent) => {
    const target = e.target instanceof Element ? e.target : null;
    if (target?.closest(".rb-pop, .rb-backstage, .misty-slides-modal")) return;
    if ((e.key === "F10" && e.shiftKey) || e.key === "ContextMenu") {
      if (!state.deck || (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) && !text.editing())) return;
      e.preventDefault();
      menuFromKeyboard();
    } else if (e.key === "F6" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      cycleRegion(e.shiftKey ? -1 : 1);
    }
  }, { capture: true, signal: editorSignal() });
}
