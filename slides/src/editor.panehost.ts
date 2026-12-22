// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The task pane host (`UX-011`): one pane at the right of the slide, as PowerPoint
// for the web shows Format Shape, Comments, the Animation Pane and the Selection Pane.
//
// Copied in approach from Misty Sheets's side panel (`../misty-sheets/webapp/editor.core.js`,
// `openPanel`/`closePanel` at `side-panel`, and its `.side-panel` styles): one host
// element with a title, a close button and a body; opening another tool re-targets the
// host rather than stacking a second panel; closing gives the focus back to the work.
// Added here: a registry, so a pane is one module that registers `{ title, build,
// refresh, closed }`; a resize handle on the left edge whose width is remembered in
// this browser; Esc closes; Ctrl+F6 reaches it (`editor.menus.js`).
//
// A pane builds its content into the body it is given each time it opens, and is told
// to refresh when the deck changes. Document text reaches the DOM through `textContent`.

import { changed } from "./editor.core";
import { icon } from "./ribbon";
import { editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";

export interface PaneOpenOptions {
  focus?: boolean;
  compose?: boolean;
}

export interface PaneSpec {
  title: string;
  build: (body: HTMLElement, opts: PaneOpenOptions) => void;
  refresh?: () => void;
  closed?: () => void;
}

const WIDTH_KEY = "misty-slides.paneWidth";
const MIN_WIDTH = 240;
const MAX_WIDTH = 560;

const registry = new Map<string, PaneSpec>();
let host: HTMLElement | null = null;
let active: string | null = null;
let lastFocus: Element | null = null;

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

function savedWidth(): number {
  let w = 300;
  try { w = Number((localStorage.getItem(WIDTH_KEY) ?? localStorage.getItem("openpresent.paneWidth"))) || 300; } catch { /* storage off: the default */ }
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, w));
}

function build(): void {
  const panel = h("aside", "task-pane pane-host");
  panel.id = "pane-host";
  panel.hidden = true;
  panel.tabIndex = -1;
  panel.style.width = `${savedWidth()}px`;
  const grip = h("div", "pane-grip");
  grip.setAttribute("role", "separator");
  grip.setAttribute("aria-orientation", "vertical");
  grip.setAttribute("aria-label", "Resize the pane");
  grip.tabIndex = 0;
  const setWidth = (w: number): void => {
    const v = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(w)));
    panel.style.width = `${v}px`;
    try { localStorage.setItem(WIDTH_KEY, String(v)); } catch { /* not remembered */ }
  };
  grip.addEventListener("pointerdown", (e: PointerEvent) => {
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    const startX = e.clientX, startW = panel.getBoundingClientRect().width;
    const move = (ev: PointerEvent): void => setWidth(startW + (startX - ev.clientX));
    const up = (): void => { grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
  });
  grip.addEventListener("keydown", (e: KeyboardEvent) => {
    const w = panel.getBoundingClientRect().width;
    if (e.key === "ArrowLeft") { setWidth(w + 16); e.preventDefault(); }
    else if (e.key === "ArrowRight") { setWidth(w - 16); e.preventDefault(); }
  });
  const head = h("div", "fp-head");
  const title = h("h2", "fp-title");
  title.id = "pane-host-title";
  panel.setAttribute("aria-labelledby", title.id);
  const x = h("button", "fp-close");
  x.type = "button";
  x.title = "Close (Esc)";
  x.appendChild(icon("dismiss", 16));
  x.addEventListener("click", () => close());
  head.append(title, x);
  const body = h("div", "pane-body");
  panel.append(grip, head, body);
  panel.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "Escape" && !e.defaultPrevented) { e.stopPropagation(); close(); }
  });
  elementOf(currentScope(), "workspace")?.appendChild(panel);
  host = panel;
  editorSignal().addEventListener("abort", () => {
    host = null;
    active = null;
    lastFocus = null;
  }, { once: true });
}

/// Register a pane: `{ title, build(body, opts), refresh?(), closed?() }`.
export function registerPane(id: string, spec: PaneSpec): void { registry.set(id, spec); }

/// The open pane's id, or null.
export const activePane = (): string | null => active;
export const isOpen = (id: string): boolean => active === id;

/// Open pane `id`, replacing whatever pane is open, as PowerPoint switches its task
/// pane. `opts` goes to the pane's `build`. The focus moves into the pane.
export function open(id: string, opts: PaneOpenOptions = {}): void {
  const spec = registry.get(id);
  if (!spec) return;
  if (!host || !host.isConnected) build();
  if (!host) return;
  if (active && active !== id) registry.get(active)?.closed?.();
  if (!active) lastFocus = document.activeElement;
  active = id;
  host.dataset.pane = id;
  const titleEl = elementOf(currentScope(), "pane-host-title");
  if (titleEl) titleEl.textContent = spec.title;
  host.querySelector(".fp-close")?.setAttribute("aria-label", `Close the ${spec.title} pane`);
  const body = host.querySelector<HTMLElement>(".pane-body");
  if (!body) return;
  body.textContent = "";
  host.hidden = false;
  spec.build(body, opts);
  changed();
  if (opts.focus !== false) {
    const first = body.querySelector<HTMLElement>("[data-autofocus]") || host.querySelector<HTMLElement>(".fp-close");
    first?.focus({ preventScroll: true });
  }
}

/// Close the open pane, or pane `id` only if it is the one open.
export function close(id?: string): void {
  if (!host || !active || (id && id !== active)) return;
  const spec = registry.get(active);
  active = null;
  host.hidden = true;
  const body = host.querySelector<HTMLElement>(".pane-body");
  if (body) body.textContent = "";
  spec?.closed?.();
  changed();
  const back = lastFocus && document.contains(lastFocus) ? lastFocus : elementOf(currentScope(), "stage");
  if (back instanceof HTMLElement) back.focus({ preventScroll: true });
}

/// Open pane `id`, or close it if it is the one open.
export function toggle(id: string, opts?: PaneOpenOptions): void { if (active === id) close(); else open(id, opts); }

/// Ask the open pane to show the deck as it is now.
export function refresh(): void {
  if (active) registry.get(active)?.refresh?.();
}
