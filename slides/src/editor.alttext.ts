// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The Alt Text pane (`PAR-44`): Shape Format > Alt Text, Picture Format > Alt Text and
// the right-click menu, as PowerPoint for the web opens it at the right. One box: the
// selected shape's description for screen readers, `cNvPr/@descr`. What is typed is
// set a moment after typing stops, and when the box loses the focus, one undo step a
// setting. A pane in the task pane host (`editor.panehost.js`), built as the
// Selection Pane is; document text reaches the box as its `value`, never as HTML.

import { state, request } from "./editor.core";
import { register } from "./commands";
import * as host from "./editor.panehost";
import * as selection from "./editor.selection";
import { errorDialog } from "./editor.dialogs";
import { editorSignal } from "./dom_root";

interface AltTarget {
  index: number;
  node: number;
}

const MAX_CHARS = 4096;   // `MAX_ALT_TEXT_CHARS`

let body: HTMLDivElement | null = null;
let box: HTMLTextAreaElement | null = null;
let none: HTMLParagraphElement | null = null;
let target: AltTarget | null = null;        // { index, node } the box is for
let timer = 0;
let typed = false;      // typed in since the box was given its shape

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

const one = (): boolean => !!state.deck && selection.selectedNodes().length === 1 && selection.selectedNode() != null;

async function commit(): Promise<void> {
  window.clearTimeout(timer);
  if (!target || !box) return;
  const { index, node } = target;
  const text = box.value;
  if (box.dataset.saved === text) return;
  try {
    const r = await request({ op: "build", fn: "set_shape_alt_text", args: [index, node, text] }, { priority: 9 });
    if (r.undo) selection.noteUndoState(r.undo);
    if (box && target && target.node === node) { box.dataset.saved = text; typed = false; }
  } catch (e) {
    errorDialog("Misty Slides could not set the alt text.", errorMessage(e));
  }
}

async function read(): Promise<void> {
  if (!body || !box || !none) return;
  const node = one() ? selection.selectedNode() : null;
  const index = state.current;
  if (target && (target.node !== node || target.index !== index)) await commit();
  if (!box || !none) return;
  if (node == null) {
    target = null;
    box.hidden = true;
    none.hidden = false;
    return;
  }
  const same = target !== null && target.node === node && target.index === index;
  // While the box is being typed in, the box is the truth; otherwise read again, so an
  // undo shows.
  if (same && (document.activeElement === box || box.value !== box.dataset.saved)) return;
  if (!same) { box.value = ""; box.dataset.saved = ""; typed = false; }
  target = { index, node };
  box.hidden = false;
  none.hidden = true;
  try {
    const r = await request({ op: "build", fn: "shape_alt_text", args: [index, node] }, { priority: 8 });
    if (!box || !target || target.node !== node) return;
    const val = typeof r.value === "string" ? r.value : "";
    // Keys typed before the answer came are kept, and set as typing stops.
    if (!typed) box.value = val;
    box.dataset.saved = val;
  } catch {
    target = null;
  }
}

function build(b: HTMLElement): void {
  body = h("div", "alt-pane");
  const label = h("label", "alt-label", "How would you describe this object and its context to someone who is blind or has low vision?");
  box = document.createElement("textarea");
  box.className = "fp-input alt-box";
  box.rows = 6;
  box.maxLength = MAX_CHARS;
  box.dataset.autofocus = "";
  box.setAttribute("aria-label", "Alt text");
  box.addEventListener("input", () => { typed = true; window.clearTimeout(timer); timer = window.setTimeout(commit, 600); });
  box.addEventListener("blur", () => { void commit(); });
  // Keys typed here are the box's, not the slide's.
  box.addEventListener("keydown", (e: KeyboardEvent) => e.stopPropagation());
  label.htmlFor = "alt-text-box";
  box.id = "alt-text-box";
  none = h("p", "fp-none", "Select one shape or picture to give it alt text.");
  body.append(label, box, none);
  b.appendChild(body);
  target = null;
  void read();
}

export function init(): void {
  host.registerPane("alt-text", {
    title: "Alt Text",
    build,
    refresh: () => { void read(); },
    closed: () => { void commit(); body = null; box = null; none = null; target = null; },
  });
  register("shape.alt-text", { label: "Alt Text", enabled: one, checked: () => host.isOpen("alt-text"), run: () => host.toggle("alt-text") });
  let pending = 0;
  const signal = editorSignal();
  document.addEventListener("misty-slides-changed", () => {
    if (!body) return;
    window.clearTimeout(pending);
    pending = window.setTimeout(() => { void read(); }, 60);
  }, { signal });
  signal.addEventListener("abort", () => {
    window.clearTimeout(timer);
    window.clearTimeout(pending);
    body = null;
    box = null;
    none = null;
    target = null;
  }, { once: true });
}
