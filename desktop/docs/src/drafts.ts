// SPDX-License-Identifier: Apache-2.0

import { editorSignal } from "./domRoot";

export const DRAFT_DB_NAME = "misty-docs-drafts";

export const DRAFT_DB_VERSION = 3;
export const META_STORE = "meta";
export const BYTES_STORE = "bytes";
export const WORDS_STORE = "words";

export const DOCUMENTS_STORE = "documents";

export const VERSION_META_STORE = "version_meta";

export const CHECKPOINT_STORE = "checkpoint_blobs";

export const HISTORY_OPS_STORE = "history_ops";

export const VERSION_LINEAGE_INDEX = "by_lineage";
export const VERSION_CHECKPOINT_INDEX = "by_checkpoint";
export const DOCUMENTS_KEY_INDEX = "by_doc_key";

export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

export const LIVE_SLOT_MS = 30_000;

export const LIVE_PING_MS = 600;

export const DRAFT_CHANNEL_NAME = "misty-docs-drafts";

export const MAX_DRAFT_SLOTS = 8;

export const QUIESCE_MS = 5_000;
export const CEILING_MS = 60_000;

export const HEARTBEAT_MS = 10_000;

const SLOT_STORAGE_KEY = "misty-docs.draftSlot";

const DOCX_FORMAT = "org.openxmlformats.wordprocessingml.document";

const PROMOTED_SOURCE_FORMATS = new Set(["text.plain", "org.misty.normalized-json"]);

export function draftFormatFor(sourceFormat: string | null | undefined): string {
  if (!sourceFormat) return DOCX_FORMAT;
  return PROMOTED_SOURCE_FORMATS.has(sourceFormat) ? DOCX_FORMAT : sourceFormat;
}

export const DRAFT_EXPORT_MODES = Object.freeze([
  "exact_if_unchanged",
  "preserve_when_safe",
  "semantic",
]);

export const DRAFT_WRITE_REASONS = Object.freeze({
  QUIESCE: "quiesce",
  CEILING: "ceiling",
  HIDDEN: "hidden",
  PAGEHIDE: "pagehide",
  RESTORED: "restored",
});

export interface DraftFlushTargets {
  doc?: Document;
  win?: Window;
  signal?: AbortSignal;
}

export function bindDraftFlushOnExit(
  scheduler: { flush: (reason: string) => unknown },
  { doc = globalThis.document, win = globalThis.window, signal = editorSignal() }: DraftFlushTargets = {},
): void {
  doc?.addEventListener(
    "visibilitychange",
    () => {
      if (doc.visibilityState === "hidden") scheduler.flush(DRAFT_WRITE_REASONS.HIDDEN);
    },
    { signal },
  );
  win?.addEventListener("pagehide", () => scheduler.flush(DRAFT_WRITE_REASONS.PAGEHIDE), { signal });
}

export function draftSlotId(storage: Storage | null | undefined, randomId: () => string = defaultRandomId): string {
  try {
    const existing = storage?.getItem(SLOT_STORAGE_KEY);
    if (existing) return existing;
  } catch {
    return randomId();
  }
  const next = randomId();
  try {
    (storage as Storage).setItem(SLOT_STORAGE_KEY, next);
  } catch {
  }
  return next;
}

function defaultRandomId(): string {
  const cryptoObj: Crypto | undefined = globalThis.crypto;
  if (cryptoObj?.randomUUID) return `slot-${cryptoObj.randomUUID()}`;
  return `slot-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export function documentKey(name: string | null | undefined, bytes: Uint8Array | null | undefined): string {
  let hash = 0x811c9dc5;
  const mix = (byte: number): void => {
    hash ^= byte & 0xff;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  };
  for (const ch of String(name ?? "")) mix(ch.codePointAt(0) as number);
  const length = bytes?.length ?? 0;
  for (let shift = 0; shift < 32; shift += 8) mix((length >>> shift) & 0xff);
  if (bytes) {
    const window = Math.min(4096, length);
    for (let i = 0; i < window; i++) mix(bytes[i]);
    for (let i = Math.max(window, length - window); i < length; i++) mix(bytes[i]);
  }
  return `${(hash >>> 0).toString(16)}-${length.toString(16)}`;
}

export function describeDraftAge(ageMs: number): string {
  const ms = Math.max(0, Number(ageMs) || 0);
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "just now";
  if (minutes === 1) return "1 minute ago";
  if (minutes < 60) return `${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  if (hours === 1) return "1 hour ago";
  if (hours < 24) return `${hours} hours ago`;
  return "more than a day ago";
}

export function describeDraftSize(bytes: number): string {
  const n = Math.max(0, Number(bytes) || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export interface DraftMeta {
  slotId: string;
  name?: string;
  formatId: string;
  heartbeatAt?: number;
  savedAt?: number;
  bytes: number;
  [field: string]: unknown;
}

export function slotIsLive(meta: DraftMeta | null | undefined, now: number, ownSlotId: string): boolean {
  if (!meta) return false;
  if (meta.slotId === ownSlotId) return false;
  return now - (meta.heartbeatAt ?? 0) < LIVE_SLOT_MS;
}

export interface DraftPresenceMessage {
  channel?: string;
  type?: string;
  from?: string;
}

export interface DraftPresenceChannel {
  onmessage: ((event: MessageEvent) => void) | null;
  postMessage(message: DraftPresenceMessage): void;
  close?: () => void;
}

export interface DraftPresenceOptions {
  slotId?: string;
  channel?: DraftPresenceChannel | null;
  channelFactory?: (channelName: string) => DraftPresenceChannel | null;
  channelName?: string;
  wait?: (ms: number) => Promise<unknown>;
}

export class DraftPresence {
  slotId: string | undefined;
  wait: (ms: number) => Promise<unknown>;
  channel: DraftPresenceChannel | null;
  replies: Set<string>;

  constructor({
    slotId,
    channel = null,
    channelFactory = (channelName: string): DraftPresenceChannel | null =>
      globalThis.BroadcastChannel ? new globalThis.BroadcastChannel(channelName) : null,
    channelName = DRAFT_CHANNEL_NAME,
    wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms)),
  }: DraftPresenceOptions = {}) {
    this.slotId = slotId;
    this.wait = wait;
    this.channel = channel ?? channelFactory(channelName);
    this.replies = new Set();
    if (this.channel) {
      this.channel.onmessage = (event) => this.receive(event?.data as DraftPresenceMessage | null | undefined);
    }
  }

  get unavailable(): boolean {
    return !this.channel;
  }

  receive(message: DraftPresenceMessage | null | undefined): void {
    if (!message || message.channel !== DRAFT_CHANNEL_NAME) return;
    if (message.type === "ping" && message.from !== this.slotId) {
      (this.channel as DraftPresenceChannel).postMessage({
        channel: DRAFT_CHANNEL_NAME,
        type: "pong",
        from: this.slotId,
      });
    } else if (message.type === "pong" && message.from !== this.slotId) {
      this.replies.add(message.from as string);
    }
  }

  async liveSlots(candidateSlotIds: string[], { windowMs = LIVE_PING_MS }: { windowMs?: number } = {}): Promise<Set<string>> {
    if (this.unavailable || candidateSlotIds.length === 0) return new Set();
    this.replies = new Set();
    (this.channel as DraftPresenceChannel).postMessage({ channel: DRAFT_CHANNEL_NAME, type: "ping", from: this.slotId });
    await this.wait(windowMs);
    const candidates = new Set(candidateSlotIds);
    return new Set([...this.replies].filter((slotId) => candidates.has(slotId)));
  }

  close(): void {
    this.channel?.close?.();
    this.channel = null;
  }
}

/** A draft kept as a PDF, from when a PDF could be edited here. It can't be restored any more, so only the person
 *  deletes it. */
export const isPdfDraft = (meta: DraftMeta | null | undefined): boolean => meta?.formatId === "application.pdf";

export function draftIsExpired(meta: DraftMeta | null | undefined, now: number, ttlMs: number = DRAFT_TTL_MS): boolean {
  if (isPdfDraft(meta)) return false;
  return now - (meta?.savedAt ?? 0) >= ttlMs;
}

export interface OfferableDraftsOptions {
  now?: number;
  ownSlotId?: string;
  ttlMs?: number;
  liveSlotIds?: Set<string> | null;
  heartbeatFallback?: boolean;
}

export function offerableDrafts(
  metas: (DraftMeta | null | undefined)[] | null | undefined,
  { now, ownSlotId, ttlMs = DRAFT_TTL_MS, liveSlotIds = null, heartbeatFallback = false }: OfferableDraftsOptions = {},
): DraftMeta[] {
  const live = liveSlotIds ?? new Set<string>();
  return (metas ?? [])
    .filter((meta): meta is DraftMeta => !!meta && meta.bytes > 0)
    .filter((meta) => !draftIsExpired(meta, now as number, ttlMs))
    .filter((meta) => !live.has(meta.slotId))
    .filter((meta) => !(heartbeatFallback && slotIsLive(meta, now as number, ownSlotId as string)))
    .sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0));
}

export interface EvictableSlotsOptions {
  now?: number;
  keepSlotId?: string;
  ttlMs?: number;
  maxSlots?: number;
}

export function evictableSlots(
  metas: (DraftMeta | null | undefined)[] | null | undefined,
  { now, keepSlotId, ttlMs = DRAFT_TTL_MS, maxSlots = MAX_DRAFT_SLOTS }: EvictableSlotsOptions = {},
): string[] {
  const rows = (metas ?? []).filter((meta): meta is DraftMeta => !!meta && meta.slotId !== keepSlotId && !isPdfDraft(meta));
  const expired = rows.filter((meta) => draftIsExpired(meta, now as number, ttlMs));
  const expiredIds = new Set(expired.map((meta) => meta.slotId));
  const survivors = rows
    .filter((meta) => !expiredIds.has(meta.slotId))
    .sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0));
  const overflow = survivors.slice(Math.max(0, maxSlots - 1));
  return [...expiredIds, ...overflow.map((meta) => meta.slotId)];
}

export type DraftTimerHandle = ReturnType<typeof setTimeout>;

export interface DraftSchedulerOptions {
  write: (reason: string) => unknown;
  quiesceMs?: number;
  ceilingMs?: number;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => DraftTimerHandle;
  clearTimer?: (handle: DraftTimerHandle) => void;
}

export class DraftScheduler {
  write: (reason: string) => unknown;
  quiesceMs: number;
  ceilingMs: number;
  now: () => number;
  setTimer: (fn: () => void, ms: number) => DraftTimerHandle;
  clearTimer: (handle: DraftTimerHandle) => void;
  quiesceHandle: DraftTimerHandle | null;
  ceilingHandle: DraftTimerHandle | null;
  dirty: boolean;

  constructor({
    write,
    quiesceMs = QUIESCE_MS,
    ceilingMs = CEILING_MS,
    now = () => Date.now(),
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = (handle) => clearTimeout(handle),
  }: DraftSchedulerOptions) {
    this.write = write;
    this.quiesceMs = quiesceMs;
    this.ceilingMs = ceilingMs;
    this.now = now;
    this.setTimer = setTimer;
    this.clearTimer = clearTimer;
    this.quiesceHandle = null;
    this.ceilingHandle = null;
    this.dirty = false;
  }

  noteDirty(): void {
    this.dirty = true;
    if (this.quiesceHandle !== null) this.clearTimer(this.quiesceHandle);
    this.quiesceHandle = this.setTimer(() => {
      this.quiesceHandle = null;
      this.fire(DRAFT_WRITE_REASONS.QUIESCE);
    }, this.quiesceMs);
    if (this.ceilingHandle === null) {
      this.ceilingHandle = this.setTimer(() => {
        this.ceilingHandle = null;
        this.fire(DRAFT_WRITE_REASONS.CEILING);
      }, this.ceilingMs);
    }
  }

  flush(reason: string): unknown {
    if (!this.dirty) return null;
    return this.fire(reason);
  }

  reset(): void {
    this.dirty = false;
    this.cancelTimers();
  }

  stop(): void {
    this.reset();
  }

  cancelTimers(): void {
    if (this.quiesceHandle !== null) this.clearTimer(this.quiesceHandle);
    if (this.ceilingHandle !== null) this.clearTimer(this.ceilingHandle);
    this.quiesceHandle = null;
    this.ceilingHandle = null;
  }

  fire(reason: string): unknown {
    this.dirty = false;
    this.cancelTimers();
    return this.write(reason);
  }
}

export function idbRequest<T>(rq: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    rq.onsuccess = () => resolve(rq.result);
    rq.onerror = () => reject(rq.error);
  });
}

export function idbCommitted(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("draft transaction aborted"));
  });
}

function upgradeDraftDatabase(database: IDBDatabase): void {
  if (!database.objectStoreNames.contains(META_STORE)) {
    database.createObjectStore(META_STORE, { keyPath: "slotId" });
  }
  if (!database.objectStoreNames.contains(BYTES_STORE)) {
    database.createObjectStore(BYTES_STORE);
  }
  if (!database.objectStoreNames.contains(WORDS_STORE)) {
    database.createObjectStore(WORDS_STORE);
  }
  if (!database.objectStoreNames.contains(DOCUMENTS_STORE)) {
    const documents = database.createObjectStore(DOCUMENTS_STORE, { keyPath: "lineageId" });
    documents.createIndex(DOCUMENTS_KEY_INDEX, "docKey", { unique: false });
  }
  if (!database.objectStoreNames.contains(VERSION_META_STORE)) {
    const versions = database.createObjectStore(VERSION_META_STORE, { keyPath: "versionId" });
    versions.createIndex(VERSION_LINEAGE_INDEX, "lineageId", { unique: false });
    versions.createIndex(VERSION_CHECKPOINT_INDEX, "checkpointId", { unique: false });
  }
  if (!database.objectStoreNames.contains(CHECKPOINT_STORE)) {
    database.createObjectStore(CHECKPOINT_STORE);
  }
  if (!database.objectStoreNames.contains(HISTORY_OPS_STORE)) {
    database.createObjectStore(HISTORY_OPS_STORE, { keyPath: "opId" });
  }
}

export function openDraftDatabase(indexedDB: IDBFactory | undefined = globalThis.indexedDB, name: string = DRAFT_DB_NAME): Promise<IDBDatabase> {
  return openDatabase(indexedDB, name);
}

async function openDatabase(indexedDB: IDBFactory | undefined, name: string): Promise<IDBDatabase> {
  if (!indexedDB) throw new Error("this browser has no IndexedDB");
  return new Promise<IDBDatabase>((resolve, reject) => {
    const rq = indexedDB.open(name, DRAFT_DB_VERSION);
    rq.onupgradeneeded = () => upgradeDraftDatabase(rq.result);
    rq.onsuccess = () => resolve(rq.result);
    rq.onerror = () => reject(rq.error);
    rq.onblocked = () => reject(new Error("the draft database is blocked by another tab"));
  });
}

export interface DraftDatabaseOptions {
  indexedDB?: IDBFactory;
  name?: string;
}

export interface WordStore {
  list(): Promise<string[]>;
  add(word: string, addedAt?: number): Promise<void>;
  remove(word: string): Promise<void>;
  clear(): Promise<void>;
  close(): void;
}

export async function openWordStore({
  indexedDB = globalThis.indexedDB,
  name = DRAFT_DB_NAME,
}: DraftDatabaseOptions = {}): Promise<WordStore> {
  const db = await openDatabase(indexedDB, name);
  return {
    async list() {
      const tx = db.transaction(WORDS_STORE, "readonly");
      const keys = await idbRequest(tx.objectStore(WORDS_STORE).getAllKeys());
      return keys.map(String);
    },

    async add(word: string, addedAt: number = Date.now()) {
      const tx = db.transaction(WORDS_STORE, "readwrite");
      tx.objectStore(WORDS_STORE).put({ word, addedAt }, word);
      await idbCommitted(tx);
    },

    async remove(word: string) {
      const tx = db.transaction(WORDS_STORE, "readwrite");
      tx.objectStore(WORDS_STORE).delete(word);
      await idbCommitted(tx);
    },

    async clear() {
      const tx = db.transaction(WORDS_STORE, "readwrite");
      tx.objectStore(WORDS_STORE).clear();
      await idbCommitted(tx);
    },

    close() {
      db.close();
    },
  };
}

export interface DraftStore {
  listMeta(): Promise<DraftMeta[]>;
  readMeta(slotId: string): Promise<DraftMeta | undefined>;
  readBytes(slotId: string): Promise<Uint8Array | undefined>;
  putDraft(meta: DraftMeta, bytes: Uint8Array): Promise<void>;
  touch(slotId: string, heartbeatAt: number): Promise<void>;
  deleteSlot(slotId: string): Promise<void>;
  clear(): Promise<void>;
  close(): void;
}

export async function openDraftStore({
  indexedDB = globalThis.indexedDB,
  name = DRAFT_DB_NAME,
}: DraftDatabaseOptions = {}): Promise<DraftStore> {
  const db = await openDatabase(indexedDB, name);

  return {
    async listMeta() {
      const tx = db.transaction(META_STORE, "readonly");
      return idbRequest(tx.objectStore(META_STORE).getAll()) as Promise<DraftMeta[]>;
    },

    async readMeta(slotId: string) {
      const tx = db.transaction(META_STORE, "readonly");
      return idbRequest(tx.objectStore(META_STORE).get(slotId)) as Promise<DraftMeta | undefined>;
    },

    async readBytes(slotId: string) {
      const tx = db.transaction(BYTES_STORE, "readonly");
      return idbRequest(tx.objectStore(BYTES_STORE).get(slotId)) as Promise<Uint8Array | undefined>;
    },

    async putDraft(meta: DraftMeta, bytes: Uint8Array) {
      const tx = db.transaction([META_STORE, BYTES_STORE], "readwrite");
      tx.objectStore(META_STORE).put(meta);
      tx.objectStore(BYTES_STORE).put(bytes, meta.slotId);
      await idbCommitted(tx);
    },

    async touch(slotId: string, heartbeatAt: number) {
      const tx = db.transaction(META_STORE, "readwrite");
      const store = tx.objectStore(META_STORE);
      const meta = (await idbRequest(store.get(slotId))) as DraftMeta | undefined;
      if (meta) store.put({ ...meta, heartbeatAt });
      await idbCommitted(tx);
    },

    async deleteSlot(slotId: string) {
      const tx = db.transaction([META_STORE, BYTES_STORE], "readwrite");
      tx.objectStore(META_STORE).delete(slotId);
      tx.objectStore(BYTES_STORE).delete(slotId);
      await idbCommitted(tx);
    },

    async clear() {
      const tx = db.transaction([META_STORE, BYTES_STORE], "readwrite");
      tx.objectStore(META_STORE).clear();
      tx.objectStore(BYTES_STORE).clear();
      await idbCommitted(tx);
    },

    close() {
      db.close();
    },
  };
}
