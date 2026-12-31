// SPDX-License-Identifier: Apache-2.0

// Editable speaker notes backed by the presentation engine and rendered in React via `slidesUiSlice`.

import { state, request, status } from "./editor.core";
import { run } from "./commands";
import * as selection from "./editor.selection";
import { bodyEl, editorSignal } from "./domRoot";
import { surfaceOf } from "./scope";
import { setSlidesUi, type NotesParagraph } from "./slidesUiStore";

type NotesTarget = [number, number];

const PRIORITY = 8;
const len = (s: string): number => Array.from(s).length;

let target: NotesTarget | null = null;
let forIndex = -1;
let lastJson = "";
let token = 0;
let chain: Promise<void> = Promise.resolve();
let composeAt: [number, number] | null = null;
let busy = 0;
let logical: [number, number] = [0, 0];

const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

async function call(op: string, fn: string, args: unknown[]): Promise<unknown> {
  const r = await request({ op, fn, args }, { priority: PRIORITY });
  if (r.undo) selection.noteUndoState(r.undo);
  return r.value;
}

function publish(paragraphs: NotesParagraph[], caret: [number, number] | null = null): void {
  setSlidesUi((s) => ({
    notesParagraphs: paragraphs,
    notesCaret: caret,
    notesVersion: s.notesVersion + 1,
  }));
}

export async function draw(keep = false): Promise<void> {
  const box = surfaceOf().notesBox;
  const t = ++token;
  const index = state.current;
  if (!state.deck) {
    lastJson = "";
    publish([], null);
    return;
  }
  try {
    const body = await call("review", "notes_body", [index, false]);
    if (t !== token) return;
    const caret = keep && forIndex === index && box && document.activeElement === box ? offsets() : null;
    forIndex = index;
    target = Array.isArray(body) && body.length === 2 ? [Number(body[0]), Number(body[1])] : null;
    if (!target) {
      lastJson = "";
      publish([], null);
      return;
    }
    const json = await call("review", "text_body_runs", target);
    if (t !== token || typeof json !== "string") return;
    if (json === lastJson) return;
    lastJson = json;
    publish(JSON.parse(json) as NotesParagraph[], caret);
  } catch {
    if (t === token) {
      target = null;
      publish([], null);
    }
  }
}

/* ── Offsets & Caret placement ──────────────────────────────────────────── */

function offsetOf(node: Node, off: number): number {
  const box = surfaceOf().notesBox;
  if (!box) return 0;
  if (node === box) {
    const p = box.childNodes[Math.min(off, box.childNodes.length - 1)];
    if (!(p instanceof HTMLElement)) return 0;
    return off >= box.childNodes.length ? Number(p.dataset.end) : Number(p.dataset.start);
  }
  const span = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  if (span instanceof HTMLElement && span.dataset.len != null && node instanceof Text) {
    return Number(span.dataset.start) + len(node.data.slice(0, off));
  }
  const para = span instanceof Element ? span.closest<HTMLElement>(".np-para") : null;
  if (!para) return 0;
  if (span === para) {
    let at = Number(para.dataset.start);
    for (let i = 0; i < off && i < para.childNodes.length; i++) {
      const child = para.childNodes[i];
      if (child instanceof HTMLElement) at += Number(child.dataset.len || 0);
    }
    return at;
  }
  if (span instanceof HTMLElement) {
    return Number(span.dataset.start) + (off > 0 ? Number(span.dataset.len) : 0);
  }
  return 0;
}

function offsets(): [number, number] {
  const box = surfaceOf().notesBox;
  const sel = getSelection();
  if (!box || !sel || !sel.rangeCount || !sel.anchorNode || !sel.focusNode || !box.contains(sel.anchorNode)) return [0, 0];
  return [offsetOf(sel.anchorNode, sel.anchorOffset), offsetOf(sel.focusNode, sel.focusOffset)];
}

function domAt(o: number): [Node, number] {
  const box = surfaceOf().notesBox;
  if (!box) return [bodyEl(), 0];
  const paras = Array.from(box.children).filter((n): n is HTMLElement => n instanceof HTMLElement && n.classList.contains("np-para"));
  const p = paras.find((x) => o <= Number(x.dataset.end)) || paras[paras.length - 1];
  if (!p) return [box, 0];
  for (const child of Array.from(p.children)) {
    if (!(child instanceof HTMLElement) || child.tagName !== "SPAN") continue;
    const start = Number(child.dataset.start);
    const n = Number(child.dataset.len);
    if (o <= start + n && child.firstChild instanceof Text) {
      const chars = Array.from(child.firstChild.data);
      return [child.firstChild, chars.slice(0, Math.max(0, o - start)).join("").length];
    }
  }
  return [p, p.childNodes.length && p.firstChild?.nodeName === "BR" ? 0 : p.childNodes.length];
}

export function placeNotesCaret(anchor: number, focus = anchor): void {
  const sel = getSelection();
  if (!sel) return;
  const [an, ao] = domAt(anchor);
  const [fn, fo] = domAt(focus);
  try { sel.setBaseAndExtent(an, ao, fn, fo); } catch { /* pane re-rendered */ }
}

/* ── Editing ────────────────────────────────────────────────────────────── */

function queue(fn: () => Promise<void>): Promise<void> {
  busy++;
  chain = chain.then(fn).catch((e: unknown) => status(`The notes could not be edited: ${errorMessage(e)}`)).finally(() => { busy--; });
  return chain;
}

function current(): [number, number] {
  return busy ? logical : offsets();
}

async function ensureTarget(): Promise<NotesTarget> {
  if (target) return target;
  const body = await call("review", "notes_body", [state.current, true]);
  target = Array.isArray(body) && body.length === 2 ? [Number(body[0]), Number(body[1])] : null;
  if (!target) throw new Error("this slide's notes cannot be edited");
  return target;
}

async function redrawAt(caret: number): Promise<void> {
  if (busy > 1 || !target) return;
  lastJson = "";
  const json = await call("review", "text_body_runs", target);
  if (typeof json !== "string") return;
  lastJson = json;
  publish(JSON.parse(json) as NotesParagraph[], [caret, caret]);
}

function replace(text: string, [a, b]: [number, number], typing: boolean): Promise<void> {
  logical = [a + len(text), a + len(text)];
  return queue(async () => {
    const [part, node] = await ensureTarget();
    if (b > a) await call("text", "text_delete", [part, node, a, b]);
    if (text) await call("text", "text_insert", [part, node, a, text, typing && b === a]);
    await redrawAt(a + len(text));
  });
}

function remove(a: number, b: number): void {
  if (b <= a || !target) return;
  const t = target;
  logical = [Math.max(0, a), Math.max(0, a)];
  void queue(async () => {
    const [part, node] = t;
    await call("text", "text_delete", [part, node, Math.max(0, a), b]);
    await redrawAt(Math.max(0, a));
  });
}

function toggle(which: number): void {
  const [x, y] = current();
  const [a, b] = [Math.min(x, y), Math.max(x, y)];
  if (b <= a || !target) { status("Select some notes text first"); return; }
  const t = target;
  void queue(async () => {
    const [part, node] = t;
    await call("text", "text_toggle", [part, node, a, b, which]);
    lastJson = "";
    const json = await call("review", "text_body_runs", t);
    if (typeof json !== "string") return;
    lastJson = json;
    publish(JSON.parse(json) as NotesParagraph[], [x, y]);
  });
}

export function handleNotesBeforeInput(e: InputEvent): void {
  if (!state.deck || state.reading) { e.preventDefault(); return; }
  if (e.inputType === "insertCompositionText") return;
  e.preventDefault();
  const [x, y] = current();
  const range: [number, number] = [Math.min(x, y), Math.max(x, y)];
  const [a, b] = range;
  switch (e.inputType) {
    case "insertText":
    case "insertReplacementText":
      void replace(e.data ?? e.dataTransfer?.getData("text/plain") ?? "", range, true);
      break;
    case "insertParagraph": void replace("\n", range, false); break;
    case "insertLineBreak": void replace("\u000b", range, false); break;
    case "insertFromPaste":
    case "insertFromDrop": {
      const text = (e.dataTransfer?.getData("text/plain") || "").replace(/\r\n?/g, "\n");
      if (text) void replace(text, range, false);
      break;
    }
    case "deleteContentBackward":
    case "deleteWordBackward":
    case "deleteSoftLineBackward":
    case "deleteHardLineBackward":
      if (b > a) remove(a, b); else remove(a - 1, a);
      break;
    case "deleteContentForward":
    case "deleteWordForward":
    case "deleteSoftLineForward":
    case "deleteHardLineForward":
      if (b > a) remove(a, b); else remove(a, a + 1);
      break;
    case "deleteByCut":
    case "deleteByDrag":
    case "deleteContent":
      remove(a, b);
      break;
    case "formatBold": toggle(0); break;
    case "formatItalic": toggle(1); break;
    case "formatUnderline": toggle(2); break;
    case "historyUndo": run("edit.undo"); break;
    case "historyRedo": run("edit.redo"); break;
    default: break;
  }
}

export function handleNotesCompositionStart(): void {
  composeAt = current();
}

export function handleNotesCompositionEnd(data: string): void {
  const at = composeAt;
  composeAt = null;
  if (!at) return;
  const range: [number, number] = [Math.min(...at), Math.max(...at)];
  if (data) void replace(data, range, false); else void draw();
}

export function handleNotesKeyDown(e: KeyboardEvent): void {
  const mod = e.ctrlKey || e.metaKey;
  if (e.key === "Escape") { e.preventDefault(); surfaceOf().stage?.focus({ preventScroll: true }); return; }
  if (e.key === "F6" || (e.key === "Tab" && mod)) return;
  const lower = e.key.toLowerCase();
  const fmt: Record<string, number> = { b: 0, i: 1, u: 2 };
  if (mod && !e.altKey && (e.key === "z" || e.key === "Z")) { e.preventDefault(); run(e.shiftKey ? "edit.redo" : "edit.undo"); }
  else if (mod && !e.altKey && (e.key === "y" || e.key === "Y")) { e.preventDefault(); run("edit.redo"); }
  else if (mod && !e.altKey && lower in fmt) { e.preventDefault(); toggle(fmt[lower]); }
  e.stopPropagation();
}

export function handleNotesFocus(): void {
  if (state.deck && !target) void draw();
}

export function init(): void {
  let pending = 0;
  const signal = editorSignal();
  document.addEventListener("misty-slides-changed", () => {
    window.clearTimeout(pending);
    pending = window.setTimeout(() => { if (!busy) chain = chain.then(() => draw(true)).catch(() => {}); }, 80);
  }, { signal });
  signal.addEventListener("abort", () => {
    window.clearTimeout(pending);
    target = null;
    forIndex = -1;
    lastJson = "";
    composeAt = null;
    busy = 0;
  }, { once: true });
}
