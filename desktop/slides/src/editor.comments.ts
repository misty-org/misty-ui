// SPDX-License-Identifier: Apache-2.0

// Threaded comments state & actions — pane and slide markers rendered in React via `slidesUiSlice`.

import { state, request, status } from "./editor.core";
import { register } from "./commands";
import * as host from "./editor.panehost";
import * as selection from "./editor.selection";
import * as slides from "./editor.slides";
import * as author from "./editor.author";
import { errorDialog } from "./editor.dialogs";
import { editorSignal } from "./domRoot";
import { setSlidesUi, type CommentComposing, type CommentThread } from "./slidesUiStore";

const has = (): boolean => !!state.deck && state.deck.count > 0;

let threads: CommentThread[] = [];
let lastJson = "";
let readFor = -1;
let active: string | null = null;
let composing: CommentComposing | null = null;

const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

async function call(fn: string, args: unknown[]): Promise<unknown> {
  const r = await request({ op: "review", fn, args }, { priority: 9 });
  if (r.undo) selection.noteUndoState(r.undo);
  return r.value;
}

function publish(): void {
  const d = state.deck;
  setSlidesUi({
    commentThreads: host.isOpen("comments") ? threads.slice() : [],
    activeCommentId: active,
    commentComposing: composing,
    authorHasName: author.hasName(),
    commentSlideWidth: d?.width ?? 0,
    commentSlideHeight: d?.height ?? 0,
  });
}

async function read(force = false): Promise<void> {
  if (!host.isOpen("comments") || !has()) return;
  const index = state.current;
  try {
    const json = await call("slide_comments", [index]);
    if (typeof json !== "string") return;
    if (!force && json === lastJson && readFor === index) return;
    if (readFor !== -1 && readFor !== index) { composing = null; active = null; }
    readFor = index;
    lastJson = json;
    threads = JSON.parse(json) as CommentThread[];
    publish();
  } catch (e) {
    status(`The comments could not be read: ${errorMessage(e)}`);
  }
}

function startComposing(): void {
  const s = selection.selectedShape();
  const d = state.deck;
  composing = s
    ? { node: s.node, x: Math.max(0, s.x + s.cx), y: Math.max(0, s.y) }
    : { node: -1, x: Math.round((d?.width || 0) * 0.04), y: Math.round((d?.height || 0) * 0.06) };
}

export function startNewComment(): void {
  if (!has()) return;
  startComposing();
  if (!host.isOpen("comments")) {
    host.open("comments", { compose: true });
    return;
  }
  publish();
}

export function cancelComposingComment(): void {
  composing = null;
  publish();
}

export function setCommentAuthorName(name: string): void {
  author.setName(name);
  publish();
}

async function guarded(what: string, fn: () => Promise<boolean | void>): Promise<boolean> {
  try { return Boolean(await fn()); }
  catch (e) { errorDialog(`Misty Slides could not ${what}.`, errorMessage(e)); return false; }
}

async function edited(): Promise<void> {
  await read(true);
  void slides.refreshThumb?.(state.current);
}

export function createCommentAction(text: string): Promise<boolean> {
  const c = composing;
  if (!c) return Promise.resolve(false);
  return guarded("add the comment", async () => {
    const me = author.author();
    const id = author.newGuid();
    await call("add_comment", [state.current, c.node, c.x, c.y, text, me.id, me.name || "Author", id, author.now()]);
    composing = null;
    active = id;
    await edited();
    status("Comment added");
    return true;
  });
}

export function replyCommentAction(threadId: string, text: string): Promise<boolean> {
  return guarded("reply", async () => {
    const me = author.author();
    await call("reply_comment", [state.current, threadId, text, me.id, me.name || "Author", author.newGuid(), author.now()]);
    active = threadId;
    await edited();
    return true;
  });
}

export function resolveCommentAction(threadId: string, on: boolean): Promise<boolean> {
  return guarded(on ? "resolve the thread" : "reopen the thread", async () => {
    await call("resolve_comment", [state.current, threadId, on]);
    await edited();
    status(on ? "Thread resolved" : "Thread reopened");
    return true;
  });
}

export function deleteCommentAction(threadId: string, replyId = ""): Promise<boolean> {
  return guarded("delete the comment", async () => {
    await call("delete_comment", [state.current, threadId, replyId]);
    if (!replyId && active === threadId) active = null;
    await edited();
    status(replyId ? "Reply deleted" : "Thread deleted");
    return true;
  });
}

export function chooseCommentAction(id: string): void {
  active = id;
  const t = threads.find((x) => x.id === id);
  if (t && t.node >= 0) selection.selectNode(t.node);
  publish();
}

function step(dir: number): void {
  if (!threads.length) return;
  const i = threads.findIndex((t) => t.id === active);
  const next = i < 0 ? (dir > 0 ? 0 : threads.length - 1) : Math.min(threads.length - 1, Math.max(0, i + dir));
  if (!host.isOpen("comments")) host.open("comments");
  chooseCommentAction(threads[next].id);
}

export function init(): void {
  host.registerPane("comments", {
    title: "Comments",
    open: (opts) => {
      if (opts.compose) startComposing();
      lastJson = "";
      publish();
      void read(true);
    },
    refresh: () => { void read(); },
    closed: () => {
      composing = null;
      readFor = -1;
      publish();
    },
  });
  register("review.new-comment", { label: "New Comment", shortcut: "Ctrl+Alt+M", enabled: has, run: startNewComment });
  register("review.show-comments", { label: "Show Comments", enabled: has, checked: () => host.isOpen("comments"), run: () => host.toggle("comments") });
  register("review.delete-comment", { label: "Delete Comment", enabled: () => has() && host.isOpen("comments") && !!active, run: () => { if (active) void deleteCommentAction(active, ""); } });
  register("review.previous-comment", { label: "Previous", enabled: () => has() && host.isOpen("comments") && threads.length > 0, run: () => step(-1) });
  register("review.next-comment", { label: "Next", enabled: () => has() && host.isOpen("comments") && threads.length > 0, run: () => step(1) });
  const signal = editorSignal();
  document.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.ctrlKey && e.altKey && (e.key === "m" || e.key === "M" || e.code === "KeyM")) { e.preventDefault(); startNewComment(); }
  }, { signal });
  let pending = 0;
  document.addEventListener("misty-slides-changed", () => {
    if (!host.isOpen("comments")) return;
    window.clearTimeout(pending);
    pending = window.setTimeout(() => { void read(readFor !== state.current); }, 60);
  }, { signal });
  document.addEventListener("misty-slides-author-changed", () => { if (host.isOpen("comments")) publish(); }, { signal });
  signal.addEventListener("abort", () => {
    window.clearTimeout(pending);
    threads = [];
    lastJson = "";
    readFor = -1;
    active = null;
    composing = null;
  }, { once: true });
}
