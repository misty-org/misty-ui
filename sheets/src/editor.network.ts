// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Network access for macros and custom functions, only when the person allows
// it (`MACRO-13`, docs/99 §5a). The page's half.
//
// A script never holds a network primitive. What it calls `fetch` is a stub
// (`macro.net-stub.js`) that posts `{type:"net", id, asker, request}` here.
// This module, in order:
//
// 1. **Host policy.** Nothing without `canRunMacros`, nothing read-only,
//    nothing when the host says `canUseNetwork: false`, and only sites on
//    `networkAllowlist` when the host gives one. A refusal here never prompts.
// 2. **The address and the request** (`macro.net-policy.js`): https only, no
//    IP literals or local names, never our own origin or a collaboration
//    server; GET/HEAD/POST, Accept and Content-Type only, a body up to 1 MB.
// 3. **Rate**: 60 a minute per workbook.
// 4. **Consent**, in Excel's shape: a Security Warning message bar and a
//    Security Notice with Enable and Disable. A grant is for one site, one
//    workbook and the exact sources that asked (SHA-256, computed here from
//    the sources this page loaded into the worker — never the worker's word),
//    and lives on this device only.
// 5. **The request**, made here with options fixed here: `credentials:
//    "omit"`, `referrerPolicy: "no-referrer"`, `cache: "no-store"`, `mode:
//    "cors"`, `redirect: "error"`, 10 s, 4 at once. The page's own CSP applies
//    to it as to any other request and is not worked around.
// 6. **The reply**, read as text and cut off at 5 MB while it streams; only
//    the status and the text go back. The script sees `status`, `ok`,
//    `text()` and `json()`. It reaches cells only as a function's answer or
//    through the macro API — never as HTML, script or a formula.
//
// ## The document id
//
// docs/99 §5a keys a grant by the workbook's document id (XL-FEAT-113). That
// id is not built yet, so this uses the half of XL-FEAT-113's design that
// needs nothing written into a file: an opened file is the SHA-256 of its
// bytes, and a workbook that did not come from bytes (new, joined, recovered)
// gets an id for this tab only. That is narrower than a carried id — a grant
// does not follow a file through a save, so the person is asked again — and
// never wider.

import { editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";
import { NET_LIMITS, checkRequest, checkUrl } from "./macro.net-policy";
import type { CheckRequestResult, RawNetRequest } from "./macro.net-policy";
import { draw, el, getCapabilities, status, wasm } from "./editor.core";
import { documentName } from "./editor.sheets";

export type NetworkPolicyResult =
  | { ok: true; allowlist: unknown[] | null }
  | { ok: false; reason: string };

export interface NetworkGrantInfo {
  doc: string;
  site: string;
  kind: string;
  who: string;
  workbook: string;
  at: string;
}

interface StoredGrant {
  doc: string;
  site: string;
  hash: string;
  kind: string;
  guid?: string;
  who: string;
  workbook?: string;
  at?: string;
}

export interface NetworkSource {
  guid?: string;
  name?: string;
  source?: string;
}

export interface ServeNetworkContext {
  kind: "macro" | "functions";
  sources: readonly NetworkSource[];
  guid?: string;
  label: (asker: string) => string | null;
  clock: () => CallClock | null;
}

interface NetWorkerMessage {
  type: "net";
  id: unknown;
  asker?: unknown;
  request?: RawNetRequest & { url?: unknown };
}

interface NetworkAsk {
  doc: string;
  site: string;
  hash: string;
  kind: "macro" | "functions";
  guid?: string;
  who: string;
}

interface PendingConsent {
  ask: NetworkAsk;
  waiters: Array<(allowed: boolean) => void>;
}

// ---- Host policy -------------------------------------------------------------

/// Collaboration servers this tab has talked to, by origin.
const collabOrigins = new Set<string>();

/// `collaborate()` records its endpoint here, so a workbook cannot reach the
/// collaboration server as the person.
export function noteCollabEndpoint(url: unknown): void {
  try {
    const u = new URL(String(url), location.href);
    collabOrigins.add(`https://${u.hostname}`);
  } catch {}
}

/// Whether a workbook may use the network at all here, and the host's list.
export function networkPolicy(): NetworkPolicyResult {
  const caps = getCapabilities();
  if (caps.canRunMacros === false) return { ok: false, reason: "macros are not allowed here" };
  if (caps.readOnly) return { ok: false, reason: "the workbook is open read-only" };
  let readOnly = false;
  try { readOnly = !!wasm.session_read_only(); } catch {}
  if (readOnly) return { ok: false, reason: "the workbook is open read-only" };
  if (caps.canUseNetwork === false) return { ok: false, reason: "this host does not allow network access" };
  return { ok: true, allowlist: Array.isArray(caps.networkAllowlist) ? caps.networkAllowlist : null };
}

// ---- The document id ---------------------------------------------------------

/// Workbook instance → its id (a promise while the digest runs).
const identities = new Map<string, Promise<string>>();

function currentInstance(): string {
  try {
    const parsed = JSON.parse(wasm.session_custom_status()) as { instance?: unknown };
    return String(parsed.instance);
  } catch {
    return "?";
  }
}

function hex(buf: ArrayBuffer | Uint8Array): string {
  const view = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return [...view].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(text: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

function randomId(): string {
  try { if (crypto.randomUUID) return crypto.randomUUID(); } catch {}
  return hex(crypto.getRandomValues(new Uint8Array(16)));
}

/// `openBytes` calls this after a successful open: the workbook now on screen
/// is these bytes.
export function noteOpenedBytes(raw: ArrayBuffer | ArrayBufferView | null | undefined): void {
  const instance = currentInstance();
  let bytes: Uint8Array<ArrayBuffer> | null = null;
  try {
    if (raw instanceof ArrayBuffer) {
      bytes = new Uint8Array(raw.slice(0));
    } else if (ArrayBuffer.isView(raw)) {
      const copy = new Uint8Array(new ArrayBuffer(raw.byteLength));
      copy.set(new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength));
      bytes = copy;
    }
  } catch { bytes = null; }
  // Not bytes (or none): this tab's own id, never a digest of nothing that
  // every such workbook would share.
  if (!bytes || bytes.byteLength === 0) { identities.set(instance, Promise.resolve(`tab:${randomId()}`)); return; }
  identities.set(
    instance,
    crypto.subtle.digest("SHA-256", bytes).then((d) => `file:${hex(d)}`, () => `tab:${randomId()}`),
  );
}

/// The id a grant for the workbook on screen is kept under.
export async function documentIdentity(): Promise<string> {
  const instance = currentInstance();
  let id = identities.get(instance);
  if (!id) {
    id = Promise.resolve(`tab:${randomId()}`);
    identities.set(instance, id);
  }
  return id;
}

// ---- Grants: this device only --------------------------------------------------

const GRANTS_KEY = "misty-sheets.network-grants.v1";
/// The page's own copy, which is all there is when storage is unavailable
/// (a private window, blocked site data): grants then last for this page.
let memoryGrants: StoredGrant[] = [];

function validGrant(g: unknown): g is StoredGrant {
  if (!g || typeof g !== "object") return false;
  const rec = g as Record<string, unknown>;
  return ["doc", "site", "hash", "kind", "who"].every((k) => typeof rec[k] === "string");
}

function readGrants(): StoredGrant[] {
  try {
    const raw = (localStorage.getItem(GRANTS_KEY) ?? localStorage.getItem("opencalc.network-grants.v1"));
    if (raw !== null) {
      const list: unknown = JSON.parse(raw);
      if (Array.isArray(list)) return list.filter(validGrant);
    }
  } catch {}
  return memoryGrants.slice();
}

function writeGrants(list: StoredGrant[]): void {
  memoryGrants = list.slice();
  try { localStorage.setItem(GRANTS_KEY, JSON.stringify(list)); } catch {}
}

const grantKey = (doc: string, site: string, hash: string): string => `${doc}\n${site}\n${hash}`;

function hasGrant(doc: string, site: string, hash: string): boolean {
  return readGrants().some((g) => g.doc === doc && g.site === site && g.hash === hash);
}

function addGrant(g: StoredGrant): void {
  const list = readGrants().filter((x) => !(x.doc === g.doc && x.site === g.site && x.hash === g.hash));
  list.push({ ...g, at: new Date().toISOString() });
  writeGrants(list);
}

/// Editing a source invalidates its grants: drop the grants this workbook holds
/// for the same asker (`kind`, and the macro's `guid`) under any other hash.
function pruneGrants(doc: string, kind: string, guid: string | undefined, hash: string): void {
  const list = readGrants();
  const kept = list.filter((g) => !(g.doc === doc && g.kind === kind && (g.guid || "") === (guid || "") && g.hash !== hash));
  if (kept.length !== list.length) writeGrants(kept);
}

/// For the Trust Center: `[{doc, site, kind, who, workbook, at}]`.
export function listNetworkGrants(): NetworkGrantInfo[] {
  return readGrants().map(({ doc, site, kind, who, workbook, at }) => ({ doc, site, kind, who, workbook: workbook || "", at: at || "" }));
}

export function removeNetworkGrant(index: number): boolean {
  const list = readGrants();
  if (index < 0 || index >= list.length) return false;
  list.splice(index, 1);
  writeGrants(list);
  return true;
}

// ---- Rate and concurrency ------------------------------------------------------

/// Document id → timestamps of its requests in the last minute.
const recent = new Map<string, number[]>();
let active = 0;
const queue: Array<() => void> = [];

function underRate(doc: string): boolean {
  const now = Date.now();
  const list = (recent.get(doc) || []).filter((t) => now - t < 60_000);
  if (list.length >= NET_LIMITS.perMinute) { recent.set(doc, list); return false; }
  list.push(now);
  recent.set(doc, list);
  return true;
}

function slot(): Promise<void> {
  if (active < NET_LIMITS.concurrent) { active++; return Promise.resolve(); }
  return new Promise<void>((r) => queue.push(r));
}

function release(): void {
  const next = queue.shift();
  if (next) next();
  else active--;
}

// ---- The request ---------------------------------------------------------------

class NetError extends Error {
  constructor(name: string, message: string) {
    super(message);
    this.name = name;
  }
}

/// Make the request with docs/99 §5a's fixed options and read at most 5 MB
/// of the reply as text. Resolves `{status, text}`; throws `NetError`.
async function perform(
  url: string,
  req: Extract<CheckRequestResult, { ok: true }>,
): Promise<{ status: number; text: string }> {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, NET_LIMITS.timeoutMs);
  try {
    let res: Response;
    try {
      res = await globalThis.fetch(url, {
        method: req.method,
        headers: req.headers,
        body: req.body,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
        mode: "cors",
        redirect: "error",
        signal: ctrl.signal,
      });
    } catch {
      if (timedOut) throw new NetError("NetworkError", `the site did not answer within ${NET_LIMITS.timeoutMs / 1000} s`);
      // The browser does not say which: the site refused this page (CORS), the
      // page's own policy refused the site (CSP), the site redirected, or the
      // network failed. None of them is worked around.
      throw new NetError("NetworkError", "the request failed (refused by the site or by this page's security policy, redirected, or the network is down)");
    }
    let text = "";
    if (res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let total = 0;
      for (;;) {
        let chunk: ReadableStreamReadResult<Uint8Array>;
        try {
          chunk = await reader.read();
        } catch {
          if (timedOut) throw new NetError("NetworkError", `the site did not answer within ${NET_LIMITS.timeoutMs / 1000} s`);
          throw new NetError("NetworkError", "the reply was cut off");
        }
        if (chunk.done) break;
        total += chunk.value.byteLength;
        if (total > NET_LIMITS.maxResponseBytes) {
          // Stop reading and stop the transfer: nothing past the cap is kept.
          ctrl.abort();
          try { reader.cancel(); } catch {}
          throw new NetError("NetworkError", "the reply is larger than 5 MB");
        }
        text += decoder.decode(chunk.value, { stream: true });
      }
      text += decoder.decode();
    }
    return { status: res.status, text };
  } finally {
    clearTimeout(timer);
  }
}

// ---- The clock -------------------------------------------------------------------

/// The longest a call's or a run's clock is stopped for requests in flight, in
/// total. Waiting for the person to answer the Security Notice is not counted:
/// that is the person's time, not the script's.
export const NETWORK_HOLD_CAP_MS = 60_000;

/// A time limit that stops while the script waits on the page: a custom
/// function has 2 s and a request may take 10, so without this a function
/// that fetches would be cut off by its own request.
export class CallClock {
  private onExpire: () => void;
  private timer: ReturnType<typeof setTimeout> | null;
  private deadline: number;
  private remaining: number;
  private holds: number;
  private heldNet: number;
  private heldSince: number;
  private netHolds: number;
  private stopped: boolean;

  constructor(onExpire: () => void) {
    this.onExpire = onExpire;
    this.timer = null;
    this.deadline = 0;
    this.remaining = 0;
    this.holds = 0;
    this.heldNet = 0;
    this.heldSince = 0;
    this.netHolds = 0;
    this.stopped = false;
  }
  arm(ms: number): void {
    if (this.stopped) return;
    if (this.timer !== null) clearTimeout(this.timer);
    this.remaining = ms;
    if (this.holds === 0) this.run();
  }
  run(): void {
    this.deadline = Date.now() + this.remaining;
    this.timer = setTimeout(() => { if (!this.stopped) this.onExpire(); }, this.remaining);
  }
  /// `kind` is "consent" or "net".
  hold(kind: "consent" | "net"): () => void {
    if (this.stopped) return () => {};
    if (this.holds === 0 && this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
      this.remaining = Math.max(0, this.deadline - Date.now());
    }
    this.holds++;
    if (kind === "net" && this.netHolds++ === 0) this.heldSince = Date.now();
    let released = false;
    return () => {
      if (released || this.stopped) return;
      released = true;
      if (kind === "net" && --this.netHolds === 0) this.heldNet += Date.now() - this.heldSince;
      if (--this.holds === 0) {
        if (this.heldNet > NETWORK_HOLD_CAP_MS) this.remaining = 0;
        this.run();
      }
    };
  }
  stop(): void {
    this.stopped = true;
    if (this.timer !== null) clearTimeout(this.timer);
  }
}

// ---- Serving a worker -----------------------------------------------------------

/// Answer a worker's network requests. `ctx`:
///
/// * `kind` — `"macro"` or `"functions"`;
/// * `sources` — `[{guid, name, source}]` this page loaded into the worker;
/// * `guid` — the macro's, for `"macro"`;
/// * `label(asker)` — what the Security Notice calls the asker, or `null`
///   when the asker is not one of `sources` (then nothing is asked);
/// * `clock()` — the `CallClock` running now, if any.
///
/// Returns a function that stops serving.
export function serveNetwork(worker: Worker, ctx: ServeNetworkContext): () => void {
  let hashPromise: Promise<string> | null = null;
  const hash = (): Promise<string> => (hashPromise ??= sha256(JSON.stringify(
    ctx.sources.map((s) => [String(s.guid ?? ""), String(s.source ?? "")]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)),
  )));
  let live = true;
  const onMessage = async (ev: MessageEvent<unknown>): Promise<void> => {
    const raw = ev.data;
    if (!raw || typeof raw !== "object" || (raw as { type?: unknown }).type !== "net") return;
    const m = raw as NetWorkerMessage;
    const reply = (msg: Record<string, unknown>): void => {
      if (live) { try { worker.postMessage({ type: "net-reply", id: m.id, ...msg }); } catch {} }
    };
    try {
      const res = await handle(m, ctx, hash);
      reply({ ok: true, status: res.status, text: res.text });
    } catch (err: unknown) {
      const name = err instanceof NetError ? err.name : "NetworkError";
      const message = err instanceof NetError ? err.message : "the request failed";
      if (live) status.textContent = `${ctx.kind === "macro" ? "macro" : "custom function"}: ${name}: ${message}`;
      reply({ ok: false, error: { name, message } });
    }
  };
  worker.addEventListener("message", onMessage);
  return () => {
    live = false;
    worker.removeEventListener("message", onMessage);
  };
}

async function handle(
  m: NetWorkerMessage,
  ctx: ServeNetworkContext,
  hash: () => Promise<string>,
): Promise<{ status: number; text: string }> {
  // From the moment the request reaches the page the script is waiting on
  // the page, not running: its clock stops now, not after the checks.
  let release1: (() => void) | null | undefined = ctx.clock()?.hold("consent");
  try {
    const target = await admit(m, ctx, hash);
    const releaseNet = ctx.clock()?.hold("net");
    release1?.();
    release1 = null;
    try {
      await slot();
      try {
        return await perform(target.url, target.req);
      } finally {
        release();
      }
    } finally {
      releaseNet?.();
    }
  } finally {
    release1?.();
  }
}

/// Everything before the request is made: host policy, the address, the
/// request's shape, the rate, and the person's answer. Resolves the request
/// to make; throws `NetworkBlocked`.
async function admit(
  m: NetWorkerMessage,
  ctx: ServeNetworkContext,
  hash: () => Promise<string>,
): Promise<{ url: string; req: Extract<CheckRequestResult, { ok: true }> }> {
  const blocked = (why: string): NetError => new NetError("NetworkBlocked", why);
  const policy = networkPolicy();
  if (!policy.ok) throw blocked(policy.reason);
  const who = ctx.label(String(m.asker ?? ""));
  if (!who) throw blocked("the request did not come from this workbook's code");
  const target = checkUrl(m.request?.url, { pageOrigin: location.origin, collabOrigins: [...collabOrigins], allowlist: policy.allowlist });
  if (!target.ok) throw blocked(target.reason);
  const req = checkRequest(m.request);
  if (!req.ok) throw blocked(req.reason);
  const doc = await documentIdentity();
  const h = await hash();
  pruneGrants(doc, ctx.kind, ctx.guid, h);
  if (!underRate(doc)) throw blocked(`more than ${NET_LIMITS.perMinute} requests a minute from this workbook`);
  if (!hasGrant(doc, target.site, h)) {
    const allowed = await askConsent({ doc, site: target.site, hash: h, kind: ctx.kind, guid: ctx.guid, who });
    if (!allowed) throw blocked(`network access to ${target.site} was disabled`);
    // The answer took as long as the person did; the policy may have moved.
    const again = networkPolicy();
    if (!again.ok) throw blocked(again.reason);
  }
  return { url: target.url, req };
}

// ---- Consent: the Security Warning bar and the Security Notice -------------------

/// `grantKey` → `{ ask, waiters: [resolve] }` for prompts not yet answered.
const pending = new Map<string, PendingConsent>();
/// Prompts in the order they arrived; the Security Notice shows the first.
const order: string[] = [];
/// What the person disabled in this tab, until Enable Content.
const disabled = new Map<string, NetworkAsk>();
let noticeOpen: { onKey: (e: KeyboardEvent) => void } | null = null;

function askConsent(ask: NetworkAsk): Promise<boolean> {
  const key = grantKey(ask.doc, ask.site, ask.hash);
  if (disabled.has(key)) return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    const p = pending.get(key);
    // Asks for the same site, from the same sources, are one prompt.
    if (p) { p.waiters.push(resolve); return; }
    pending.set(key, { ask, waiters: [resolve] });
    order.push(key);
    renderBar();
    showNextNotice();
  });
}

function answer(key: string, allowed: boolean): void {
  const p = pending.get(key);
  if (!p) return;
  pending.delete(key);
  const i = order.indexOf(key);
  if (i >= 0) order.splice(i, 1);
  if (allowed) {
    disabled.delete(key);
    addGrant({ doc: p.ask.doc, site: p.ask.site, hash: p.ask.hash, kind: p.ask.kind, guid: p.ask.guid || "", who: p.ask.who, workbook: documentName() || "" });
  } else {
    disabled.set(key, p.ask);
  }
  for (const w of p.waiters) w(allowed);
  renderBar();
}

/// Enable Content: everything this tab blocked or is asking about, as named on
/// the bar.
function enableAll(): void {
  for (const key of [...order]) answer(key, true);
  let functionsUnblocked = false;
  for (const [key, ask] of [...disabled]) {
    disabled.delete(key);
    if (ask.kind !== "macro") functionsUnblocked = true;
    addGrant({ doc: ask.doc, site: ask.site, hash: ask.hash, kind: ask.kind, guid: ask.guid || "", who: ask.who, workbook: documentName() || "" });
  }
  closeNotice();
  renderBar();
  // A custom function the person disabled answered #VALUE!, and that answer is
  // cached under the key a fresh call would use. Excel's Enable Content
  // refreshes what it unblocks, so ask every custom function again
  // (`MACRO-19`); a macro is simply run again by the person.
  if (functionsUnblocked) {
    try { wasm.session_refresh_custom_functions(); } catch { /* an older engine: the next recalculation answers */ }
    draw();
  }
}

/// "The custom function PRICE", "The macro "Fetch rates"" — the asker, as the
/// Security Notice and the bar name it. Untrusted text: it only ever reaches
/// the page as a text node.
function askerPhrase(ask: NetworkAsk): string {
  return ask.kind === "macro" ? `The macro "${ask.who}"` : `The custom function ${ask.who}`;
}

function barRoot(): HTMLElement | null { return elementOf(currentScope(), "misty-sheets-net-bar"); }

/// Excel's message bar: "SECURITY WARNING  External Data Connections have been
/// disabled  [Enable Content]", here naming what was blocked.
function renderBar(): void {
  const b = barRoot();
  if (!b) return;
  const asks = [...order.map((k) => pending.get(k)?.ask), ...disabled.values()].filter((a): a is NetworkAsk => Boolean(a));
  if (!asks.length) { b.hidden = true; b.replaceChildren(); return; }
  const row = el("div", "misty-sheets-recovery-row");
  const shield = el("span", "misty-sheets-net-bar-icon");
  // misty-sheets-safe-html: static markup, no interpolation.
  shield.innerHTML = '<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><use href="#fi-shield"/></svg>';
  row.appendChild(shield);
  row.appendChild(el("strong", "misty-sheets-net-bar-title", "SECURITY WARNING"));
  const first = asks[0];
  const more = asks.length > 1 ? ` (and ${asks.length - 1} more)` : "";
  const detail = el("span", "misty-sheets-recovery-detail", ` Network access has been disabled: ${askerPhrase(first)} wants to connect to ${first.site}${more}.`);
  detail.id = "misty-sheets-net-bar-text";
  row.appendChild(detail);
  const actions = el("span", "misty-sheets-recovery-actions");
  const enable = el("button", "misty-sheets-btn", "Enable Content") as HTMLButtonElement;
  enable.id = "misty-sheets-net-bar-enable";
  enable.addEventListener("click", enableAll);
  actions.appendChild(enable);
  const x = el("button", "misty-sheets-net-bar-x") as HTMLButtonElement;
  x.id = "misty-sheets-net-bar-close";
  x.setAttribute("aria-label", "Close");
  x.title = "Close";
  // misty-sheets-safe-html: static markup, no interpolation.
  x.innerHTML = '<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><use href="#fi-dismiss"/></svg>';
  // Closing the bar is not an answer, as in Excel: what is still being asked
  // is still asked in the Security Notice.
  x.addEventListener("click", () => { b.hidden = true; });
  actions.appendChild(x);
  row.appendChild(actions);
  b.replaceChildren(row);
  b.hidden = false;
}

function noticeRoot(): HTMLElement | null { return elementOf(currentScope(), "misty-sheets-net-notice"); }

function closeNotice(): void {
  const n = noticeRoot();
  if (!n) return;
  n.hidden = true;
  if (noticeOpen) {
    window.removeEventListener("keydown", noticeOpen.onKey, true);
    noticeOpen = null;
  }
  elementOf(currentScope(), "misty-sheets-net-notice-body")?.replaceChildren();
}

/// Excel's *Microsoft Excel Security Notice* (data connections): "Microsoft
/// Office has identified a potential security concern." then what was
/// blocked and the risk, then Enable and Disable, in that order. Over any
/// dialog that is open, as Excel's is over its own windows.
function showNextNotice(): void {
  if (noticeOpen) return;
  const key = order[0];
  const p = key ? pending.get(key) : undefined;
  const n = noticeRoot();
  const body = elementOf(currentScope(), "misty-sheets-net-notice-body");
  if (!p || !n || !body) return;
  const { ask } = p;
  const lead = el("p", "misty-sheets-net-notice-lead", "Misty Sheets has identified a potential security concern.");
  const what = el("p", "misty-sheets-confirm-text");
  what.id = "misty-sheets-net-notice-text";
  what.textContent = `Network access has been blocked. ${askerPhrase(ask)} wants to connect to ${ask.site}, and data from this workbook can be sent to it. If you choose to enable network access, data from this workbook may no longer be private. Do not enable this content unless you trust the source of this file.`;
  const row = el("div", "misty-sheets-confirm-actions");
  const enable = el("button", "misty-sheets-btn", "Enable") as HTMLButtonElement;
  enable.id = "misty-sheets-net-notice-enable";
  const disable = el("button", "misty-sheets-btn", "Disable") as HTMLButtonElement;
  disable.id = "misty-sheets-net-notice-disable";
  row.append(enable, disable);
  body.replaceChildren(lead, what, row);
  n.hidden = false;
  const decide = (allowed: boolean): void => {
    closeNotice();
    answer(key, allowed);
    showNextNotice();
  };
  enable.addEventListener("click", () => decide(true));
  disable.addEventListener("click", () => decide(false));
  // Escape is Disable; Enter presses the focused button, which starts on
  // Disable — the safe answer is the one a stray key gives.
  const onKey = (e: KeyboardEvent): void => {
    if (n.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); decide(false); }
    else if (e.key === "Enter") {
      e.preventDefault(); e.stopPropagation();
      const a = document.activeElement;
      if (a === enable || (a && a === elementOf(currentScope(), "misty-sheets-net-notice-enable"))) decide(true);
      else decide(false);
    } else if (e.key === "Tab") {
      e.preventDefault(); e.stopPropagation();
      (document.activeElement === enable ? disable : enable).focus();
    } else {
      // Modal: nothing behind it takes a key while it is up.
      e.stopPropagation();
    }
  };
  noticeOpen = { onKey };
  window.addEventListener("keydown", onKey, { capture: true, signal: editorSignal() });
  const noticeX = elementOf(currentScope(), "misty-sheets-net-notice-x");
  if (noticeX) noticeX.onclick = () => decide(false);
  disable.focus();
}

// ---- File ▸ Options ▸ Trust Center -------------------------------------------------

/// Excel: File ▸ Options ▸ Trust Center ▸ Trust Center Settings… opens the
/// Trust Center, a list of categories with a page each. The one Misty Sheets has
/// content for is External Content — Excel's page for data connections — and
/// it lists the network grants this device holds, each with Remove.
export async function openTrustCenter(): Promise<void> {
  const { modalFrame } = await import("./editor.dialogs");
  // Excel's Trust Center applies on OK and forgets on Cancel: a Remove is
  // staged until then.
  const staged = new Set<string>();
  const keyOf = (g: StoredGrant): string => grantKey(g.doc, g.site, g.hash);
  const commit = (): void => {
    const list = readGrants();
    const kept = list.filter((g) => !staged.has(keyOf(g)));
    if (kept.length !== list.length) writeGrants(kept);
    frame.close();
  };
  const frame = modalFrame("Trust Center", { onEnter: commit });
  const wrap = el("div", "misty-sheets-tc");
  const nav = el("div", "misty-sheets-tc-nav");
  nav.setAttribute("role", "tablist");
  const tab = el("button", "misty-sheets-tc-cat is-on", "External Content") as HTMLButtonElement;
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-selected", "true");
  nav.appendChild(tab);
  const page = el("div", "misty-sheets-tc-page");
  page.id = "misty-sheets-tc-external";
  wrap.append(nav, page);
  const render = (): void => {
    page.replaceChildren();
    page.appendChild(el("h3", "misty-sheets-tc-heading", "Security settings for network access by macros and custom functions"));
    page.appendChild(el("p", "misty-sheets-tc-note", "Sites you allowed a workbook's code to connect to. Kept on this device only; never saved in the workbook or shared."));
    const grants = readGrants().filter((g) => !staged.has(keyOf(g)));
    if (!grants.length) {
      const none = el("p", "misty-sheets-tc-empty", "No sites are allowed.");
      none.id = "misty-sheets-tc-none";
      page.appendChild(none);
      return;
    }
    const list = el("div", "misty-sheets-tc-list");
    list.id = "misty-sheets-tc-grants";
    grants.forEach((g) => {
      const item = el("div", "misty-sheets-tc-item");
      item.dataset.site = g.site;
      const text = el("div", "misty-sheets-tc-item-text");
      text.appendChild(el("div", "misty-sheets-tc-site", g.site));
      const by = g.kind === "macro" ? `Macro "${g.who}"` : `Custom function ${g.who}`;
      text.appendChild(el("div", "misty-sheets-tc-who", `${by}${g.workbook ? ` in ${g.workbook}` : ""}`));
      const remove = el("button", "misty-sheets-btn", "Remove") as HTMLButtonElement;
      remove.addEventListener("click", () => { staged.add(keyOf(g)); render(); });
      item.append(text, remove);
      list.appendChild(item);
    });
    page.appendChild(list);
  };
  render();
  const row = el("div", "misty-sheets-confirm-actions");
  const ok = el("button", "misty-sheets-btn primary", "OK") as HTMLButtonElement;
  ok.addEventListener("click", commit);
  const cancel = el("button", "misty-sheets-btn", "Cancel") as HTMLButtonElement;
  cancel.addEventListener("click", () => frame.close());
  row.append(ok, cancel);
  frame.body.append(wrap, row);
  ok.focus();
}

// ---- Test hooks -----------------------------------------------------------------

/// Forget this tab's answers and the page-only grants, as a new tab would.
export function resetNetworkForTest(): void {
  for (const key of [...order]) answer(key, false);
  disabled.clear();
  recent.clear();
  memoryGrants = [];
  closeNotice();
  renderBar();
}
