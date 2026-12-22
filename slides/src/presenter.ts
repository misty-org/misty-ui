// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Presenter View (`VS-07`): the second window of a slide show, as PowerPoint's.
// The current slide, the next one, the speaker notes, a timer and the slide count.
//
// The editor's show (`editor.show.js`) owns everything. It calls `update(view)` here
// each time the slide changes, and this window hands keys and buttons back through
// `window.opener.mistySlidesShow`. No model and no engine here: the pictures are
// `blob:` URLs the editor drew, and the notes, document text, are set with
// `textContent` only.

export interface PresenterView {
  started: number;
  index: number;
  count: number;
  ended: boolean;
  blank: "black" | "white" | null;
  effect: string;
  full: boolean;
  current: string | null;
  next: string | null;
  nextLabel: string;
  notes: string;
}

export interface PresenterBridge {
  ready(): void;
  key(k: string): void;
  next(): void;
  previous(): void;
  end(): void;
}

export interface PresenterApi {
  update(view: PresenterView): void;
}

interface OpenerWindow extends Window {
  mistySlidesShow?: PresenterBridge;
}

interface PresenterGlobal {
  mistySlidesPresenter?: PresenterApi;
}

const pvEl = <T extends HTMLElement = HTMLElement>(id: string): T | null =>
  document.getElementById(id) as T | null;

const bridge = (): PresenterBridge | null => {
  try {
    const opener = window.opener as OpenerWindow | null;
    return opener && !opener.closed ? (opener.mistySlidesShow ?? null) : null;
  } catch {
    return null;
  }
};

let started = 0;
let paused = 0;          // when the timer was paused, or 0
let blank: "black" | "white" | null = null;
let lastStarted = 0;
let lastIndex = -1;

function clock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function tick(): void {
  const timer = pvEl("pv-timer");
  if (timer) timer.textContent = clock((paused || Date.now()) - started);
  const wall = pvEl("pv-clock");
  if (wall) wall.textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function setPicture(id: string, url: string | null, alt: string): void {
  const img = pvEl<HTMLImageElement>(id);
  if (!img) return;
  if (url) { img.src = url; img.alt = alt; img.hidden = false; }
  else { img.hidden = true; img.removeAttribute("src"); }
}

/// What the show calls on each change: first at once with the count (`full`
/// false), then again with the pictures and notes (`full` true).
export function update(v: PresenterView): void {
  if (v.started && v.started !== lastStarted) { lastStarted = v.started; started = v.started; paused = 0; }
  blank = v.blank;
  const countEl = pvEl("pv-count");
  if (countEl) countEl.textContent = v.ended ? `End of slide show (${v.count} slides)` : `Slide ${v.index + 1} of ${v.count}`;
  const nextLabel = pvEl("pv-next-label");
  if (nextLabel) nextLabel.textContent = `Next: ${v.nextLabel}`;
  const b = pvEl("pv-blank");
  if (b) {
    b.hidden = !blank;
    b.className = `pv-blank is-${blank || "none"}`;
  }
  const blackBtn = pvEl("pv-black");
  if (blackBtn) blackBtn.textContent = blank === "black" ? "Unblack screen" : "Black screen";
  const e = pvEl("pv-effect");
  if (e) {
    e.hidden = !v.effect;
    e.textContent = v.effect ? `The ${v.effect} transition is shown as a fade.` : "";
  }
  const n = pvEl("pv-notes");
  if (n) {
    if (v.full) {
      setPicture("pv-current", v.current, `Slide ${v.index + 1}`);
      setPicture("pv-next", v.next, v.nextLabel);
      n.textContent = v.ended ? "" : v.notes || "No notes for this slide.";
      n.classList.toggle("is-empty", !v.notes);
      n.scrollTop = 0;
    } else if (lastIndex !== v.index) {
      // Another slide: never leave its predecessor's notes up while these load.
      n.textContent = "";
    }
  }
  lastIndex = v.index;
  tick();
}

export function initPresenter(): () => void {
  started = Date.now();
  paused = 0;
  blank = null;
  lastStarted = 0;
  lastIndex = -1;

  const controller = new AbortController();
  const { signal } = controller;

  (globalThis as unknown as PresenterGlobal).mistySlidesPresenter = { update };

  document.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Space and Enter on a focused button press it.
    if (e.target instanceof Element && e.target.tagName === "BUTTON" && (e.key === " " || e.key === "Enter")) return;
    const b = bridge();
    if (!b) return;
    e.preventDefault();
    b.key(e.key);
  }, { signal });

  pvEl("pv-prev")?.addEventListener("click", () => bridge()?.previous(), { signal });
  pvEl("pv-next-btn")?.addEventListener("click", () => bridge()?.next(), { signal });
  pvEl("pv-end")?.addEventListener("click", () => bridge()?.end(), { signal });
  pvEl("pv-black")?.addEventListener("click", () => bridge()?.key("b"), { signal });
  pvEl("pv-pause")?.addEventListener("click", () => {
    if (paused) { started += Date.now() - paused; paused = 0; }
    else paused = Date.now();
    const btn = pvEl("pv-pause");
    if (btn) btn.textContent = paused ? "Resume" : "Pause";
    tick();
  }, { signal });
  pvEl("pv-reset")?.addEventListener("click", () => { started = Date.now(); if (paused) paused = started; tick(); }, { signal });

  const interval = window.setInterval(tick, 500);
  tick();
  bridge()?.ready();

  return () => {
    window.clearInterval(interval);
    controller.abort();
  };
}
