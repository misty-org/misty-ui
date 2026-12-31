// SPDX-License-Identifier: Apache-2.0

// Right-click menus and keyboard menu shortcuts, backed by `slidesUiSlice`.

import { state } from "./editor.core";
import { contextMenu } from "./chromeBridge";
import { CONTEXT_MENUS } from "./slidesMenus";
import { register } from "./commands";
import * as selection from "./editor.selection";
import * as text from "./editor.text";
import * as slides from "./editor.slides";
import { editorSignal } from "./domRoot";
import { surfaceOf } from "./scope";
import { isModalOpen } from "./slidesUiStore";

function stageMenu() {
  if (text.editing()) return CONTEXT_MENUS.text;
  if (selection.hasSelection()) return CONTEXT_MENUS.shape;
  return CONTEXT_MENUS.slide;
}

export function openStageContextMenu(e: MouseEvent): void {
  if (!state.deck || state.reading) return;
  e.preventDefault();
  selection.selectForMenu(e);
  contextMenu(e.clientX, e.clientY, stageMenu());
}

export function openThumbContextMenu(e: MouseEvent, index: number): void {
  if (!state.deck) return;
  e.preventDefault();
  if (Number.isInteger(index) && index !== state.current) slides.go(index);
  contextMenu(e.clientX, e.clientY, CONTEXT_MENUS.thumb);
}

function menuFromKeyboard(): void {
  const a = document.activeElement;
  const thumbs = surfaceOf().thumbs;
  if (thumbs && a && thumbs.contains(a)) {
    const li = thumbs.children[state.current];
    const target = li || thumbs;
    const r = target.getBoundingClientRect();
    contextMenu(r.left + 24, r.top + r.height / 2, CONTEXT_MENUS.thumb);
    return;
  }
  const frame = surfaceOf().slideFrame;
  if (!frame) return;
  const r = frame.getBoundingClientRect();
  contextMenu(r.left + r.width / 2, r.top + r.height / 2, stageMenu());
}

function cycleRegion(dir: number): void {
  const s = surfaceOf();
  const els = [s.stage, s.notesBox, s.thumbs].filter((n): n is HTMLElement => !!n && n.offsetParent !== null);
  if (!els.length) return;
  const i = els.findIndex((n) => n.contains(document.activeElement));
  const next = els[(i + dir + els.length) % els.length];
  next.focus({ preventScroll: true });
}

export function registerMenuCommands(): void {
  register("view.context-menu", { label: "Show Context Menu", shortcut: "Shift+F10", enabled: () => !!state.deck, run: menuFromKeyboard });
  register("view.next-region", { label: "Next Region", shortcut: "Ctrl+F6", run: () => cycleRegion(1) });
}

export function init(): void {
  document.addEventListener("keydown", (e: KeyboardEvent) => {
    if (isModalOpen()) return;
    const target = e.target instanceof Element ? e.target : null;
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
