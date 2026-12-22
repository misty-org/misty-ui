// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Co-editing in the editor (`COL-04`): Share, who is here, and where they are.
//
// Shaped after Misty Sheets's `webapp/editor.presence.js` at `b23c67c` (webapp/README.md):
// the Share dialog makes an invite link that carries the room, not a credential;
// the roster and each participant's colour come from the server; another
// participant's selection and caret are drawn over the slide in their colour and
// never enter the document or the undo history. Changed for slides: a room is
// served by the same server as this page, so the socket is this origin and the
// page's `connect-src 'self'` holds; the link is this page with `?room=`.
//
// Remote edits go through the same engine `apply` as local ones (the bridge's
// shared session); here they only redraw what they touched and move the caret.

import { register } from "./commands";
import { showModal, closeModal } from "./editor.dialogs";
import {
  collaborate,
  type CollabDocumentEvent,
  type CollabPresenceEvent,
  type CollabStatusEvent,
} from "./collab";
import { state, request, status, changed, reopen, deckBytes } from "./editor.core";
import * as slides from "./editor.slides";
import * as selection from "./editor.selection";
import * as text from "./editor.text";
import { query, queryAll, bodyEl, htmlEl, editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";

export interface PresenceCaret {
  node: number;
  offset: number;
  anchor: number;
}

export interface RosterEntry {
  name: string;
  colour: string;
  slide: number;
  shapes: number[];
  caret: PresenceCaret | null;
}

export interface ParticipantInfo extends RosterEntry {
  client: number;
}

type CollabSession = ReturnType<typeof collaborate>;

const SVG = "http://www.w3.org/2000/svg";

/// How often this participant's own presence is compared and, if changed, sent.
const PRESENCE_MS = 200;

let session: CollabSession | null = null;     // the `collaborate` handle while sharing
let room = "";
let me = { client: 0, colour: "" };
let connection = "";                          // the last status
const roster = new Map<number, RosterEntry>(); // client -> { name, colour, slide, shapes, caret }
let overlay: SVGSVGElement | null = null;
let lastSent = "";
let presenceTimer = 0;
let drawToken = 0;

const engine = {
  async call(fn: string, ...args: unknown[]): Promise<unknown> {
    const r = await request({ op: "collab", fn, args }, { priority: 9 });
    return r.value;
  },
  load: (bytes: Uint8Array) => reopen(bytes),
};

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string | null,
  textValue?: string | null,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (textValue != null) e.textContent = textValue;
  return e;
}

function newRoomKey(): string {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

function inviteLink(key: string): string {
  const link = new URL(location.origin + location.pathname);
  link.searchParams.set("room", key);
  return link.toString();
}

function socketUrl(): string {
  const u = new URL("/collab", location.href);
  u.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  return u.toString();
}

/* ── Who is here ─────────────────────────────────────────────────────────── */

// As PowerPoint for the web (docs/53, Co-authoring): a badge with each present
// person's initials at the right end of the header, beside Share; selecting the
// badges lists them, and selecting a name goes to the slide they are on; a label
// with the name sits at the top right of the thumbnail of the slide each is on.

function initials(name: string): string {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = Array.from(words[0])[0] || "";
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] || "" : "";
  return (first + last).toUpperCase();
}

function badge(name: string, colour: string): HTMLSpanElement {
  const b = el("span", "people-badge", initials(name));
  b.style.backgroundColor = colour || "#666";
  b.title = name;
  return b;
}

let peopleList: HTMLDivElement | null = null;   // the open list, if any

function closePeople(): void {
  peopleList?.remove();
  peopleList = null;
  document.removeEventListener("pointerdown", outsidePeople, true);
}

function outsidePeople(e: PointerEvent): void {
  const t = e.target instanceof Node ? e.target : null;
  if (peopleList && !peopleList.contains(t) && !elementOf(currentScope(), "presence-people")?.contains(t)) closePeople();
}

function openPeople(anchor: HTMLElement): void {
  closePeople();
  const list = el("div", "people-list");
  list.id = "people-list";
  list.setAttribute("role", "menu");
  const row = (name: string, colour: string, where: string, slide: number | null): HTMLButtonElement => {
    const b = el("button", "people-row");
    b.type = "button";
    b.setAttribute("role", "menuitem");
    b.append(badge(name, colour), el("span", "people-row-name", name), el("span", "people-row-where", where));
    if (slide != null) b.addEventListener("click", () => { closePeople(); slides.go(slide); });
    else b.disabled = true;
    return b;
  };
  list.appendChild(row("You", me.colour, `Slide ${state.current + 1}`, null));
  for (const p of roster.values()) list.appendChild(row(p.name, p.colour, `Slide ${p.slide + 1}`, p.slide));
  const r = anchor.getBoundingClientRect();
  list.style.top = `${r.bottom + 4}px`;
  list.style.right = `${Math.max(4, htmlEl().clientWidth - r.right)}px`;
  bodyEl().appendChild(list);
  peopleList = list;
  document.addEventListener("pointerdown", outsidePeople, { capture: true, signal: editorSignal() });
}

function peopleButton(): HTMLButtonElement | null {
  let box = elementOf<HTMLButtonElement>(currentScope(), "presence-people");
  if (box) return box;
  const end = query(".rb-tabs-end");
  if (!end) return null;
  box = el("button", "presence-people");
  box.type = "button";
  box.id = "presence-people";
  box.hidden = true;
  box.setAttribute("aria-haspopup", "true");
  const btn = box;
  btn.addEventListener("click", (e: MouseEvent) => { e.stopPropagation(); if (peopleList) closePeople(); else openPeople(btn); });
  const share = end.querySelector(".rb-share");
  if (share) end.insertBefore(btn, share); else end.appendChild(btn);
  return btn;
}

function markThumbs(): void {
  for (const m of queryAll(".thumb-person")) m.remove();
  if (!session) return;
  const thumbs = elementOf(currentScope(), "thumbs");
  if (!thumbs) return;
  const bySlide = new Map<number, RosterEntry[]>();
  for (const p of roster.values()) {
    let list = bySlide.get(p.slide);
    if (!list) { list = []; bySlide.set(p.slide, list); }
    list.push(p);
  }
  for (const [slide, people] of bySlide) {
    const frame = thumbs.children[slide]?.querySelector(".thumb-frame");
    if (!frame) continue;
    const stack = el("span", "thumb-person");
    for (const p of people) {
      const tag = el("span", "thumb-person-name", p.name);
      tag.style.backgroundColor = p.colour;
      stack.appendChild(tag);
    }
    frame.appendChild(stack);
  }
}

function showRoster(): void {
  // The bar's promise that nothing leaves the browser is not true while sharing.
  const local = query<HTMLElement>(".bottom-status");
  if (local) local.hidden = !!session;
  const box = peopleButton();
  markThumbs();
  if (!box) return;
  box.replaceChildren();
  box.hidden = !session;
  if (!session) { closePeople(); return; }
  const names = ["You", ...Array.from(roster.values(), (p) => p.name)];
  const live = connection === "live" ? "" : ` (${connection})`;
  box.setAttribute("aria-label", `People here: ${names.join(", ")}${live}`);
  box.title = `People here: ${names.join(", ")}${live}`;
  // Others first, as PowerPoint shows who else is here; this participant last.
  for (const p of roster.values()) box.appendChild(badge(p.name, p.colour));
  if (me.colour) box.appendChild(badge("You", me.colour));
  if (connection && connection !== "live") box.appendChild(el("span", "people-state", connection));
  if (peopleList) openPeople(box);
}

/* ── Others' selection and caret ─────────────────────────────────────────── */

function ensureOverlay(): SVGSVGElement | null {
  if (overlay && overlay.isConnected) return overlay;
  const frame = elementOf(currentScope(), "slide-frame");
  if (!frame) return null;
  overlay = document.createElementNS(SVG, "svg");
  overlay.setAttribute("class", "presence-overlay");
  overlay.setAttribute("aria-hidden", "true");
  overlay.setAttribute("preserveAspectRatio", "none");
  frame.appendChild(overlay);
  return overlay;
}

async function drawPresence(): Promise<void> {
  const token = ++drawToken;
  const svg = ensureOverlay();
  if (!svg) return;
  if (!state.deck) { svg.replaceChildren(); elementOf(currentScope(), "presence-names")?.replaceChildren(); return; }
  svg.setAttribute("viewBox", `0 0 ${state.deck.width} ${state.deck.height}`);
  const shapes = selection.allShapes();
  const nodes: SVGElement[] = [];
  const labels: HTMLElement[] = [];
  const frame = elementOf(currentScope(), "slide-frame");
  const px = state.deck.width / Math.max(1, frame?.clientWidth || 1);   // EMU per pixel
  for (const [client, p] of roster) {
    if (p.slide !== state.current) continue;
    for (const n of p.shapes || []) {
      const s = shapes.find((x) => x.node === n);
      // In text, the name rides on the caret instead.
      const inText = p.caret && p.caret.node === n;
      if (!s) continue;
      const r = document.createElementNS(SVG, "rect");
      r.setAttribute("x", String(s.x));
      r.setAttribute("y", String(s.y));
      r.setAttribute("width", String(s.cx));
      r.setAttribute("height", String(s.cy));
      r.setAttribute("transform", `rotate(${s.rot} ${s.x + s.cx / 2} ${s.y + s.cy / 2})`);
      r.setAttribute("class", "presence-outline");
      r.setAttribute("stroke", p.colour);
      r.setAttribute("stroke-width", String(2 * px));
      nodes.push(r);
      // The name as a page element: SVG text at slide scale is too large a font
      // for Chrome to draw.
      if (inText) continue;
      const label = el("span", "presence-name", p.name);
      label.dataset.client = String(client);
      label.style.left = `${(s.x / state.deck.width) * 100}%`;
      label.style.top = `${(s.y / state.deck.height) * 100}%`;
      label.style.backgroundColor = p.colour;
      labels.push(label);
    }
    const c = p.caret;
    const s = c && shapes.find((x) => x.node === c.node);
    if (c && s && s.part != null) {
      try {
        const index = state.current;
        if (c.anchor !== c.offset) {
          const quads = (await request({ op: "text", fn: "text_selection", args: [index, s.part, c.node, Math.min(c.anchor, c.offset), Math.max(c.anchor, c.offset)] }, { priority: 2 })).value as number[];
          for (let i = 0; i + 8 <= quads.length; i += 8) {
            const poly = document.createElementNS(SVG, "polygon");
            poly.setAttribute("points", quads.slice(i, i + 8).join(" "));
            poly.setAttribute("fill", p.colour);
            poly.setAttribute("class", "presence-selection");
            nodes.push(poly);
          }
        }
        const [x1, y1, x2, y2] = (await request({ op: "text", fn: "text_caret", args: [index, s.part, c.node, c.offset] }, { priority: 2 })).value as [number, number, number, number];
        const line = document.createElementNS(SVG, "line");
        for (const [k, v] of [["x1", x1], ["y1", y1], ["x2", x2], ["y2", y2]] as const) line.setAttribute(k, String(v));
        line.setAttribute("stroke", p.colour);
        line.setAttribute("stroke-width", String(2 * px));
        line.setAttribute("class", "presence-caret");
        line.dataset.client = String(client);
        nodes.push(line);
        // Their name on the caret, in their colour.
        const flag = el("span", "presence-name presence-flag", p.name);
        flag.style.left = `${(Math.min(x1, x2) / state.deck.width) * 100}%`;
        flag.style.top = `${(Math.min(y1, y2) / state.deck.height) * 100}%`;
        flag.style.backgroundColor = p.colour;
        flag.dataset.client = String(client);
        labels.push(flag);
      } catch { /* the caret is past what this copy has yet */ }
    }
  }
  if (token !== drawToken) return;
  svg.replaceChildren(...nodes);
  let names = elementOf(currentScope(), "presence-names");
  if (!names && frame) {
    names = el("div", "presence-names");
    names.id = "presence-names";
    frame.appendChild(names);
  }
  names?.replaceChildren(...labels);
}

/* ── This participant's own presence ─────────────────────────────────────── */

function sendPresence(force = false): void {
  if (!session || !state.deck) return;
  const node = selection.selectedNode();
  const caret = text.caretState();
  const mine = {
    slide: state.current,
    shapes: node != null ? [node] : caret ? [caret.node] : [],
    caret: caret ? { node: caret.node, offset: caret.focus, anchor: caret.anchor } : null,
  };
  const key = JSON.stringify(mine);
  if (!force && key === lastSent) return;
  lastSent = key;
  session.present(mine.slide, mine.shapes, mine.caret).catch(() => {});
}

/* ── Arrivals ────────────────────────────────────────────────────────────── */

async function onDocument(d: CollabDocumentEvent): Promise<void> {
  if (d.reason === "joined") {
    me = { client: d.client ?? 0, colour: d.colour ?? "" };
    lastSent = "";
    showRoster();
    sendPresence(true);
    changed();
    return;
  }
  if (d.reason !== "remote") return;
  const touched = d.touched || [];
  // The caret first, while the arrival is the last one the engine saw.
  const caret = text.caretState();
  if (caret) {
    const map = async (o: number): Promise<number> => Number(await engine.call("collab_map_offset", caret.part, caret.node, o));
    const [anchor, focus] = await Promise.all([map(caret.anchor), map(caret.focus)]);
    if (anchor !== caret.anchor || focus !== caret.focus) text.remap(anchor, focus);
  }
  for (const i of touched) if (i >= 0) void slides.redrawSlide(i);
  if (touched.includes(state.current) || touched.includes(-2)) {
    await selection.refresh();
    text.refresh();
  }
  void drawPresence();
}

function onPresence(p: CollabPresenceEvent): void {
  if (p.kind === "gone") {
    roster.delete(p.client);
  } else {
    const client = Number(p.client);
    // Someone new: tell them where this participant is, since presence is only
    // sent when it changes.
    if (!roster.has(client)) window.setTimeout(() => sendPresence(true), 0);
    const rawShapes = Array.isArray(p.shapes) ? p.shapes.map(Number) : [];
    const rawCaret = p.caret;
    const caret: PresenceCaret | null =
      typeof rawCaret === "object" &&
      rawCaret !== null &&
      "node" in rawCaret &&
      "offset" in rawCaret &&
      "anchor" in rawCaret
        ? {
            node: Number((rawCaret as Record<string, unknown>).node),
            offset: Number((rawCaret as Record<string, unknown>).offset),
            anchor: Number((rawCaret as Record<string, unknown>).anchor),
          }
        : null;
    roster.set(client, {
      name: typeof p.name === "string" && p.name ? p.name : `Guest ${client}`,
      colour: typeof p.colour === "string" && p.colour ? p.colour : "#666",
      slide: typeof p.slide === "number" ? p.slide : 0,
      shapes: rawShapes,
      caret,
    });
  }
  showRoster();
  void drawPresence();
}

function onStatus({ state: s, detail }: CollabStatusEvent): void {
  connection = s;
  if (s === "live") status("Sharing: changes are live");
  else if (s === "lost") status("Reconnected; edits made while away were not kept");
  else if (s === "stopped") status(`Sharing stopped${detail ? ` (${detail})` : ""}`);
  else if (s === "refused") status(`The server refused that edit${detail ? ` (${detail})` : ""}`);
  else if (s === "reconnecting") status("Reconnecting…");
  if (s === "stopped") stop();
  showRoster();
}

/* ── Starting and stopping ───────────────────────────────────────────────── */

function start(key: string, name: string): void {
  if (session) return;
  room = key;
  roster.clear();
  session = collaborate({
    url: socketUrl(),
    room: key,
    name,
    seed: deckBytes,
    engine,
    onStatus,
    onDocument,
    onPresence,
  });
  window.clearInterval(presenceTimer);
  presenceTimer = window.setInterval(() => sendPresence(), PRESENCE_MS);
  // The address bar carries the room, so a reload rejoins it.
  history.replaceState(null, "", inviteLink(key));
  showRoster();
  changed();
}

function stop(): void {
  window.clearInterval(presenceTimer);
  session?.close();
  session = null;
  roster.clear();
  me = { client: 0, colour: "" };
  void drawPresence();
  history.replaceState(null, "", location.pathname);
  showRoster();
  changed();
}

function nameField(value: string): HTMLLabelElement {
  const wrap = el("label", "share-field");
  wrap.appendChild(el("span", "share-field-label", "Your name"));
  const input = document.createElement("input");
  input.type = "text";
  input.id = "share-name";
  input.maxLength = 64;
  input.value = value;
  input.autocomplete = "off";
  input.spellcheck = false;
  wrap.appendChild(input);
  return wrap;
}

/// The name this tab goes by: its own if given (two tabs can be two people), else
/// the one this browser last used.
function storedName(): string {
  try { return (sessionStorage.getItem("misty.slides.name") ?? sessionStorage.getItem("op.name")) || (localStorage.getItem("misty.slides.name") ?? localStorage.getItem("op.name")) || ""; } catch { return ""; }
}

function shareDialog(): void {
  showModal("Share", (body) => {
    if (session) {
      const others = roster.size;
      body.appendChild(el("p", "misty-slides-confirm-text", others === 0
        ? "Sharing. Nobody else has joined yet."
        : `Sharing with ${Array.from(roster.values(), (p) => p.name).join(", ")}.`));
      const wrap = el("label", "share-field");
      wrap.appendChild(el("span", "share-field-label", "Link to this presentation"));
      const link = document.createElement("input");
      link.type = "text";
      link.id = "share-link";
      link.readOnly = true;
      link.value = inviteLink(room);
      wrap.appendChild(link);
      body.appendChild(wrap);
      body.appendChild(el("p", "misty-slides-muted", "Anyone with the link can edit while someone is in the room. The presentation goes through the sharing server, not a third party."));
      const actions = el("div", "misty-slides-confirm-actions");
      const copy = el("button", "misty-slides-btn primary", "Copy link");
      copy.type = "button";
      copy.id = "share-copy";
      copy.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(link.value); copy.textContent = "Copied"; }
        catch { link.select(); copy.textContent = "Press Ctrl+C"; }
      });
      const stopBtn = el("button", "misty-slides-btn", "Stop sharing");
      stopBtn.type = "button";
      stopBtn.id = "share-stop";
      stopBtn.addEventListener("click", () => { stop(); status("Stopped sharing"); closeModal(); });
      actions.append(copy, stopBtn);
      body.appendChild(actions);
      return;
    }
    body.appendChild(el("p", "misty-slides-confirm-text", "Edit this presentation with others at the same time. Starting makes a link to send them."));
    body.appendChild(nameField(storedName()));
    const actions = el("div", "misty-slides-confirm-actions");
    const go = el("button", "misty-slides-btn primary", "Start sharing");
    go.type = "button";
    go.id = "share-start";
    go.addEventListener("click", () => {
      const name = (elementOf<HTMLInputElement>(currentScope(), "share-name")?.value || "").trim() || "Guest";
      try { localStorage.setItem("misty.slides.name", name); sessionStorage.setItem("misty.slides.name", name); } catch { /* private mode */ }
      start(newRoomKey(), name);
      closeModal();
      // Show the link once the room is live.
      window.setTimeout(shareDialog, 600);
    });
    const cancel = el("button", "misty-slides-btn", "Cancel");
    cancel.type = "button";
    cancel.addEventListener("click", closeModal);
    actions.append(go, cancel);
    body.appendChild(actions);
  });
}

/// A page opened from an invite link joins its room.
export function joinFromLink(): void {
  const key = new URL(location.href).searchParams.get("room");
  if (!key || !/^[A-Za-z0-9-]{8,64}$/.test(key)) return;
  start(key, storedName() || "Guest");
}

export function sharing(): boolean { return !!session; }

/// Who else is here and where, as last heard: for the status and for tests.
export function participants(): ParticipantInfo[] {
  return Array.from(roster, ([client, p]) => ({ client, ...p }));
}

export function init(): void {
  register("file.share", { label: "Share", enabled: () => !!state.deck, checked: () => !!session, run: shareDialog });
  peopleButton();
  const signal = editorSignal();
  // The thumbnail labels survive the pane being built again.
  document.addEventListener("misty-slides-slides-built", () => markThumbs(), { signal });
  // Others' marks follow the slide on the stage.
  document.addEventListener("misty-slides-changed", () => { if (session) void drawPresence(); }, { signal });
  signal.addEventListener("abort", () => {
    if (session) stop();
    closePeople();
    overlay = null;
  }, { once: true });
}
