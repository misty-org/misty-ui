// SPDX-License-Identifier: Apache-2.0

import { NET_LIMITS, checkRequest, checkUrl } from "./macro.net-policy";
import type { CheckRequestResult, RawNetRequest } from "./macro.net-policy";
import { draw, status, wasm } from "./editor.core";
import { documentName } from "./editor.sheets";
import { setSheetsUi } from "./sheetsUiStore";

export type NetworkPolicyResult =
  | { ok: true }
  | { ok: false; reason: string };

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

export function networkPolicy(): NetworkPolicyResult {
  let readOnly = false;
  try { readOnly = !!wasm.session_read_only(); } catch {}
  if (readOnly) return { ok: false, reason: "the workbook is open read-only" };
  return { ok: true };
}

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
  if (!bytes || bytes.byteLength === 0) { identities.set(instance, Promise.resolve(`tab:${randomId()}`)); return; }
  identities.set(
    instance,
    crypto.subtle.digest("SHA-256", bytes).then((d) => `file:${hex(d)}`, () => `tab:${randomId()}`),
  );
}

export async function documentIdentity(): Promise<string> {
  const instance = currentInstance();
  let id = identities.get(instance);
  if (!id) {
    id = Promise.resolve(`tab:${randomId()}`);
    identities.set(instance, id);
  }
  return id;
}

const GRANTS_KEY = "misty-sheets.network-grants.v1";
let memoryGrants: StoredGrant[] = [];

function validGrant(g: unknown): g is StoredGrant {
  if (!g || typeof g !== "object") return false;
  const rec = g as Record<string, unknown>;
  return ["doc", "site", "hash", "kind", "who"].every((k) => typeof rec[k] === "string");
}

function readGrants(): StoredGrant[] {
  try {
    const raw = localStorage.getItem(GRANTS_KEY);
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

function pruneGrants(doc: string, kind: string, guid: string | undefined, hash: string): void {
  const list = readGrants();
  const kept = list.filter((g) => !(g.doc === doc && g.kind === kind && (g.guid || "") === (guid || "") && g.hash !== hash));
  if (kept.length !== list.length) writeGrants(kept);
}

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

class NetError extends Error {
  constructor(name: string, message: string) {
    super(message);
    this.name = name;
  }
}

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

export const NETWORK_HOLD_CAP_MS = 60_000;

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
  const target = checkUrl(m.request?.url, { pageOrigin: location.origin });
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
    const again = networkPolicy();
    if (!again.ok) throw blocked(again.reason);
  }
  return { url: target.url, req };
}

const pending = new Map<string, PendingConsent>();
const order: string[] = [];
const disabled = new Map<string, NetworkAsk>();
let noticeOpen = false;

function askConsent(ask: NetworkAsk): Promise<boolean> {
  const key = grantKey(ask.doc, ask.site, ask.hash);
  if (disabled.has(key)) return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    const p = pending.get(key);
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
  if (functionsUnblocked) {
    try { wasm.session_refresh_custom_functions(); } catch { }
    draw();
  }
}

function askerPhrase(ask: NetworkAsk): string {
  return ask.kind === "macro" ? `The macro "${ask.who}"` : `The custom function ${ask.who}`;
}

function renderBar(): void {
  const asks = [...order.map((k) => pending.get(k)?.ask), ...disabled.values()].filter((a): a is NetworkAsk => Boolean(a));
  if (!asks.length) {
    setSheetsUi({ netBar: null });
    return;
  }
  const first = asks[0];
  const more = asks.length > 1 ? ` (and ${asks.length - 1} more)` : "";
  setSheetsUi({
    netBar: {
      message: `SECURITY WARNING — Network access disabled: ${askerPhrase(first)} wants to connect to ${first.site}${more}.`,
      actionLabel: "Enable Content",
      onAction: enableAll,
      onDismiss: () => setSheetsUi({ netBar: null }),
    },
  });
}

function closeNotice(): void {
  noticeOpen = false;
  setSheetsUi({ netNotice: null });
}

function showNextNotice(): void {
  if (noticeOpen) return;
  const key = order[0];
  const p = key ? pending.get(key) : undefined;
  if (!p) return;
  const { ask } = p;
  noticeOpen = true;
  const decide = (allowed: boolean): void => {
    closeNotice();
    answer(key, allowed);
    showNextNotice();
  };
  setSheetsUi({
    netNotice: {
      title: "Misty Sheets Security Notice",
      site: ask.site,
      who: askerPhrase(ask),
      detail: `Network access has been blocked. ${askerPhrase(ask)} wants to connect to ${ask.site}, and data from this workbook can be sent to it. Do not enable this content unless you trust the source of this file.`,
      onEnable: () => decide(true),
      onDisable: () => decide(false),
    },
  });
}

export async function openTrustCenter(): Promise<void> {
  const grants = readGrants();
  if (!grants.length) {
    status.textContent = "Trust Center: no sites are allowed";
    return;
  }
  const ok = await (await import("./editor.dialogs")).confirmModal(
    "Trust Center — External Content",
    `Currently allowed sites: ${grants.map((g) => g.site).join(", ")}. Clear all saved network permissions on this device?`,
    "Clear all",
  );
  if (ok) {
    writeGrants([]);
    status.textContent = "cleared network permissions";
  }
}

