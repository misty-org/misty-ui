// SPDX-License-Identifier: Apache-2.0

import {
  CHECKPOINT_STORE,
  DOCUMENTS_KEY_INDEX,
  DOCUMENTS_STORE,
  HISTORY_OPS_STORE,
  VERSION_CHECKPOINT_INDEX,
  VERSION_LINEAGE_INDEX,
  VERSION_META_STORE,
  idbCommitted,
  idbRequest,
  openDraftDatabase,
} from "./drafts";
import type { VersionRow } from "./versionPolicy";

export interface VersionRecord extends VersionRow {
  schema: number;
  versionId: string;
  lineageId: string;
  checkpointId: string;
  contentId?: string;
  words?: number | null;
  parentVersionId: string | null;
  restoredFromVersionId?: string;
  createdAt: number;
  kind: string;
  name: string;
  pinned: boolean;
  namedAt?: number;
  formatId: string;
  exportMode: string;
  findings: number;
  revision: number | null;
  bytes: number;
  engine: string;
  actor: string;
}

export interface LineageRow {
  schema: number;
  lineageId: string;
  docKey: string;
  name: string;
  headVersionId: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface HistoryOperation {
  opId: string;
  kind: string;
  state: string;
  lineageId: string;
  targetVersionId: string;
  targetCheckpointId: string;
  preRestoreVersionId: string | null;
  expectedHead: string | null;
  idempotencyKey: string;
  actor: string;
  createdAt: number;
  resultVersionId: string | null;
  completedAt?: number;
  reason?: string;
}

export interface HistoryResult {
  ok: boolean;
  status: string;
  kind: "" | "error";
  version?: VersionRecord;
  bytes?: Uint8Array;
  checkpointId?: string;
  actual?: string;
  pruned?: string[];
  pinned?: number;
  limit?: number;
  lineageId?: string;
  versionId?: string;
  head?: string | null;
  operation?: HistoryOperation;
  target?: VersionRecord;
  error?: string;
  freedCheckpoint?: boolean;
  opId?: string;
  state?: string;
  resumable?: HistoryOperation[];
  versions?: number;
  freed?: number;
}

export interface HistoryStorageStatus extends Omit<HistoryResult, "bytes" | "versions" | "pinned"> {
  versions: number;
  pinned: number;
  lineages: number;
  bytes: number;
  usage: number | null;
  quota: number | null;
}

export interface HistorySettings {
  versionHistory?: unknown;
  versionRetentionCount?: unknown;
  versionRetentionDays?: unknown;
  versionRetentionFloor?: unknown;
  versionRetentionMegabytes?: unknown;
  versionIntervalMinutes?: unknown;
  versionNamedLimit?: unknown;
}

export interface HistoryRetention {
  enabled: boolean;
  maxCount: number;
  maxAgeMs: number;
  keepFloor: number;
  maxBytes: number;
  intervalMs: number;
  pinLimit: number;
}

export interface PlanRetentionOptions {
  retention: HistoryRetention;
  now: number;
  protectedIds?: ReadonlySet<string> | null;
  incomingBytes?: number;
  incoming?: boolean;
}

export interface RetentionPlan {
  prune: string[];
  wedged: boolean;
  reason: string;
}

export type SanitisedVersionName = { ok: true; name: string } | { ok: false; reason: string };

export interface ShouldCaptureInput {
  reason: string;
  revision?: number | null;
  now: number;
  enabled?: boolean;
}

export interface CaptureDecision {
  capture: boolean;
  kind: string | null;
  why: string;
}

export interface CaptureVersionInput {
  lineageId: string;
  bytes: Uint8Array;
  formatId?: string;
  exportMode?: string;
  findings?: number;
  revision?: number | null;
  engine?: string;
  actor?: string;
  kind?: string;
  name?: string;
  now?: number;
  retention: HistoryRetention;
  protectedIds?: Iterable<string> | null;
  expectedHead?: string | null;
  skipIfUnchanged?: boolean;
  contentId?: string;
  words?: number | null;
}

export type PreRestoreCapture = Omit<
  CaptureVersionInput,
  "lineageId" | "kind" | "retention" | "now" | "actor" | "protectedIds"
>;

export interface OpenLineageInput {
  docKey?: string;
  name?: string;
  now?: number;
  fresh?: boolean;
}

export interface OpenedLineage {
  lineageId: string;
  headVersionId: string | null;
  versions: VersionRecord[];
}

export interface PrepareRestoreInput {
  lineageId: string;
  versionId: string;
  idempotencyKey?: string;
  current?: PreRestoreCapture | null;
  retention: HistoryRetention;
  now?: number;
  actor?: string;
}

export interface OpenHistoryStoreOptions {
  indexedDB?: IDBFactory;
  name?: string;
  subtle?: SubtleCrypto;
  storage?: StorageManager;
}

export interface HistoryStore {
  openLineage(input?: OpenLineageInput): Promise<OpenedLineage>;
  listVersions(lineageId: string): Promise<VersionRecord[]>;
  readCheckpoint(checkpointId: string): Promise<HistoryResult>;
  captureVersion(input: CaptureVersionInput): Promise<HistoryResult>;
  oldestEligible(lineageId: string, protectedIds?: Iterable<string> | null): Promise<string | null>;
  nameVersion(
    versionId: string,
    name: unknown,
    options?: { now?: number; pinLimit?: number },
  ): Promise<HistoryResult>;
  setPinned(versionId: string, pinned: boolean, options?: { pinLimit?: number }): Promise<HistoryResult>;
  deleteVersion(versionId: string): Promise<HistoryResult>;
  sweep(input: {
    lineageId: string;
    retention: HistoryRetention;
    now?: number;
    protectedIds?: Iterable<string> | null;
  }): Promise<HistoryResult>;
  prepareRestore(input: PrepareRestoreInput): Promise<HistoryResult>;
  commitRestore(input: { opId: string; now?: number; retention: HistoryRetention }): Promise<HistoryResult>;
  abandonRestore(opId: string, options?: { now?: number; reason?: string }): Promise<HistoryResult>;
  resolvePendingRestores(options?: { now?: number }): Promise<HistoryResult>;
  getVersion(versionId: string): Promise<VersionRecord | null>;
  findOperation(idempotencyKey: string): Promise<HistoryOperation | null>;
  head(lineageId: string): Promise<string | null>;
  storageStatus(options?: {
    expectVersions?: number;
    lineageId?: string | null;
  }): Promise<HistoryStorageStatus>;
  clearHistory(options?: { lineageId?: string | null }): Promise<HistoryResult>;
  close(): void;
}

export const HISTORY_LIMITS = Object.freeze({
  MAX_VERSIONS: 200,
  MAX_PINNED: 100,
  MAX_BYTES: 512 * 1024 * 1024,
  MAX_NAME_CHARS: 120,
  MIN_INTERVAL_MS: 60_000,
  MAX_INTERVAL_MS: 24 * 60 * 60 * 1000,
  MAX_AGE_MS: 365 * 24 * 60 * 60 * 1000,
  PREPARED_OP_TTL_MS: 24 * 60 * 60 * 1000,
});

export const VERSION_KIND = Object.freeze({
  IMPORT: "import",
  SAVED: "saved",
  NAMED: "named",
  AUTO: "auto",
  MANUAL: "manual",
  PRE_RESTORE: "pre_restore",
  RESTORE: "restore",
  RECOVERY: "recovery",
});

export const HISTORY_STATUS = Object.freeze({
  RECORDED: "history.recorded",
  NOT_DUE: "history.notDue",
  UNCHANGED: "history.unchanged",
  PRUNED: "history.pruned",
  RESTORE_PREPARED: "history.restorePrepared",
  RESTORE_COMMITTED: "history.restoreCommitted",
  FULL_PINNED: "history.fullPinned",
  OVER_BUDGET: "history.overBudget",
  QUOTA_EXHAUSTED: "history.quotaExhausted",
  STORE_UNAVAILABLE: "history.storeUnavailable",
  EVICTED: "history.evicted",
  STALE_HEAD: "history.staleHead",
  MISSING_CHECKPOINT: "history.missingCheckpoint",
  CORRUPT_CHECKPOINT: "history.corruptCheckpoint",
  NAME_REJECTED: "history.nameRejected",
  PIN_LIMIT: "history.pinLimit",
  UNKNOWN_VERSION: "history.unknownVersion",
  UNKNOWN_OPERATION: "history.unknownOperation",
});

const REFUSAL_CODES = new Set<string>([
  HISTORY_STATUS.FULL_PINNED,
  HISTORY_STATUS.OVER_BUDGET,
  HISTORY_STATUS.QUOTA_EXHAUSTED,
  HISTORY_STATUS.STORE_UNAVAILABLE,
  HISTORY_STATUS.EVICTED,
  HISTORY_STATUS.STALE_HEAD,
  HISTORY_STATUS.MISSING_CHECKPOINT,
  HISTORY_STATUS.CORRUPT_CHECKPOINT,
  HISTORY_STATUS.NAME_REJECTED,
  HISTORY_STATUS.PIN_LIMIT,
  HISTORY_STATUS.UNKNOWN_VERSION,
  HISTORY_STATUS.UNKNOWN_OPERATION,
]);

const INFORMATIONAL_CODES = new Set<string>([
  HISTORY_STATUS.RECORDED,
  HISTORY_STATUS.NOT_DUE,
  HISTORY_STATUS.UNCHANGED,
  HISTORY_STATUS.PRUNED,
  HISTORY_STATUS.RESTORE_PREPARED,
  HISTORY_STATUS.RESTORE_COMMITTED,
]);

export function isHistoryRefusal(code: string): boolean {
  return REFUSAL_CODES.has(code);
}

export function historyStatusKind(code: string): "" | "error" {
  return INFORMATIONAL_CODES.has(code) ? "" : "error";
}

const MINUTE = 60_000;
const DAY = 24 * 60 * 60 * 1000;

function clamp(value: unknown, low: number, high: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(high, Math.max(low, Math.trunc(n)));
}

export function resolveRetention(settings: HistorySettings = {}): HistoryRetention {
  const maxCount = clamp(settings.versionRetentionCount, 1, HISTORY_LIMITS.MAX_VERSIONS, 25);
  return Object.freeze({
    enabled: settings.versionHistory !== false,
    maxCount,
    maxAgeMs: clamp(settings.versionRetentionDays, 1, HISTORY_LIMITS.MAX_AGE_MS / DAY, 7) * DAY,
    keepFloor: Math.min(maxCount, clamp(settings.versionRetentionFloor, 1, maxCount, 3)),
    maxBytes:
      clamp(
        settings.versionRetentionMegabytes,
        1,
        HISTORY_LIMITS.MAX_BYTES / (1024 * 1024),
        120,
      ) *
      1024 *
      1024,
    intervalMs: clamp(
      Number(settings.versionIntervalMinutes) * MINUTE,
      HISTORY_LIMITS.MIN_INTERVAL_MS,
      HISTORY_LIMITS.MAX_INTERVAL_MS,
      10 * MINUTE,
    ),
    pinLimit: Math.min(
      HISTORY_LIMITS.MAX_PINNED,
      clamp(settings.versionNamedLimit, 1, HISTORY_LIMITS.MAX_PINNED, 15),
    ),
  });
}

/** A version kept as a PDF, from when a PDF could be edited here. It can't be opened any more, so no sweep counts or
 *  deletes it. */
const isPdfVersion = (row: VersionRecord): boolean => row.formatId === "application.pdf";

export function planRetention(
  versions: readonly VersionRecord[] | null | undefined,
  {
    retention,
    now,
    protectedIds,
    incomingBytes = 0,
    incoming = incomingBytes > 0,
  }: PlanRetentionOptions = {} as PlanRetentionOptions,
): RetentionPlan {
  const guarded: ReadonlySet<string> = protectedIds ?? new Set<string>();
  const rows = (versions ?? []).filter((row) => row && !isPdfVersion(row));
  const eligible = rows
    .filter((row) => !row.pinned && !guarded.has(row.versionId))
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));

  const prune = new Set<string>();
  const floorExempt = new Set(
    [...rows]
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
      .slice(0, retention.keepFloor)
      .map((row) => row.versionId),
  );
  for (const row of eligible) {
    if (floorExempt.has(row.versionId)) continue;
    if (now - (row.createdAt ?? 0) >= retention.maxAgeMs) prune.add(row.versionId);
  }

  const sacrificial = [...eligible].reverse().filter((row) => !prune.has(row.versionId));

  const liveCount = () =>
    rows.filter((row) => !prune.has(row.versionId)).length + (incoming ? 1 : 0);
  const liveBytes = () =>
    rows.reduce((sum, row) => (prune.has(row.versionId) ? sum : sum + (row.bytes ?? 0)), 0) +
    incomingBytes;

  while (liveCount() > retention.maxCount) {
    const next = sacrificial.find((row) => !prune.has(row.versionId));
    if (!next) return { prune: [...prune], wedged: true, reason: HISTORY_STATUS.FULL_PINNED };
    prune.add(next.versionId);
  }

  while (liveBytes() > retention.maxBytes) {
    const next = sacrificial.find((row) => !prune.has(row.versionId));
    if (!next) {
      const reason =
        incomingBytes > retention.maxBytes
          ? HISTORY_STATUS.OVER_BUDGET
          : HISTORY_STATUS.FULL_PINNED;
      return { prune: [...prune], wedged: true, reason };
    }
    prune.add(next.versionId);
  }

  return { prune: [...prune], wedged: false, reason: HISTORY_STATUS.RECORDED };
}

export function sanitiseVersionName(name: unknown): SanitisedVersionName {
  if (typeof name !== "string") return { ok: false, reason: HISTORY_STATUS.NAME_REJECTED };
  const cleaned = name
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
  if (cleaned.length === 0) return { ok: false, reason: HISTORY_STATUS.NAME_REJECTED };
  if (cleaned.length > HISTORY_LIMITS.MAX_NAME_CHARS) {
    return { ok: false, reason: HISTORY_STATUS.NAME_REJECTED };
  }
  return { ok: true, name: cleaned };
}

export const CAPTURE_REASON = Object.freeze({
  QUIESCE: "quiesce",
  CEILING: "ceiling",
  HIDDEN: "hidden",
  PAGEHIDE: "pagehide",
  RESTORED: "restored",
  RENAME: "rename",
  OPEN: "open",
  SAVE: "save",
  NAME: "name",
  MANUAL: "manual",
  PRE_RESTORE: "pre_restore",
  RESTORE: "restore",
  RECOVERY: "recovery",
});

const ALWAYS_CAPTURE = new Map<string, string>([
  [CAPTURE_REASON.OPEN, VERSION_KIND.IMPORT],
  [CAPTURE_REASON.SAVE, VERSION_KIND.SAVED],
  [CAPTURE_REASON.NAME, VERSION_KIND.NAMED],
  [CAPTURE_REASON.MANUAL, VERSION_KIND.MANUAL],
  [CAPTURE_REASON.PRE_RESTORE, VERSION_KIND.PRE_RESTORE],
  [CAPTURE_REASON.RESTORE, VERSION_KIND.RESTORE],
  [CAPTURE_REASON.RECOVERY, VERSION_KIND.RECOVERY],
]);

export const KEEP_UNCHANGED = Object.freeze([
  CAPTURE_REASON.NAME,
  CAPTURE_REASON.PRE_RESTORE,
  CAPTURE_REASON.RESTORE,
  CAPTURE_REASON.RECOVERY,
]);

export function suppressesUnchanged(reason: string): boolean {
  return !(KEEP_UNCHANGED as readonly string[]).includes(reason);
}

export class VersionCapturePolicy {
  intervalMs: number;
  lastAt: number;
  lastRevision: number | null | undefined;
  captured: number;

  constructor({ intervalMs = 10 * MINUTE }: { intervalMs?: number } = {}) {
    this.intervalMs = intervalMs;
    this.lastAt = 0;
    this.lastRevision = null;
    this.captured = 0;
  }

  noteCaptured(at: number, revision: number | null | undefined): void {
    this.lastAt = at;
    this.lastRevision = revision;
    this.captured += 1;
  }

  shouldCapture(
    { reason, revision, now, enabled = true }: ShouldCaptureInput = {} as ShouldCaptureInput,
  ): CaptureDecision {
    if (!enabled) return { capture: false, kind: null, why: HISTORY_STATUS.NOT_DUE };
    const forced = ALWAYS_CAPTURE.get(reason);
    if (forced) {
      return { capture: true, kind: forced, why: HISTORY_STATUS.RECORDED };
    }
    if (revision === this.lastRevision) {
      return { capture: false, kind: null, why: HISTORY_STATUS.UNCHANGED };
    }
    if (reason === CAPTURE_REASON.PAGEHIDE) {
      return { capture: true, kind: VERSION_KIND.AUTO, why: HISTORY_STATUS.RECORDED };
    }
    if (this.lastAt !== 0 && now - this.lastAt < this.intervalMs) {
      return { capture: false, kind: null, why: HISTORY_STATUS.NOT_DUE };
    }
    return { capture: true, kind: VERSION_KIND.AUTO, why: HISTORY_STATUS.RECORDED };
  }
}

function randomId(prefix: string): string {
  const cryptoObj = globalThis.crypto;
  const tail = cryptoObj?.randomUUID
    ? cryptoObj.randomUUID()
    : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  return `${prefix}-${tail}`;
}

export const newLineageId = (): string => randomId("lin");
export const newVersionId = (): string => randomId("ver");
export const newOperationId = (): string => randomId("op");

function fnv1aHex(bytes: Uint8Array): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `fnv1a-${(hash >>> 0).toString(16)}-${bytes.length.toString(16)}`;
}

export function isSameDocument(
  row: Partial<VersionRecord> | null | undefined,
  candidate: { checkpointId?: string; contentId?: string } | null | undefined,
): boolean {
  if (candidate?.contentId && row?.contentId === candidate.contentId) return true;
  return Boolean(row?.checkpointId) && row?.checkpointId === candidate?.checkpointId;
}

export async function checkpointIdFor(
  bytes: Uint8Array,
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<string> {
  if (!subtle?.digest) return fnv1aHex(bytes);
  const digest = await subtle.digest("SHA-256", bytes as Uint8Array<ArrayBuffer>);
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `sha256-${hex}`;
}

const HISTORY_STORES = [
  DOCUMENTS_STORE,
  VERSION_META_STORE,
  CHECKPOINT_STORE,
  HISTORY_OPS_STORE,
];

function isQuotaError(err: unknown): boolean {
  const e = err as { name?: unknown } | null | undefined;
  return e?.name === "QuotaExceededError" || e?.name === "QuotaExceeded";
}

function result(code: string, extra: Partial<HistoryResult> = {}): HistoryResult {
  return { ok: !isHistoryRefusal(code), status: code, kind: historyStatusKind(code), ...extra };
}

export async function openHistoryStore({
  indexedDB = globalThis.indexedDB,
  name = undefined,
  subtle = globalThis.crypto?.subtle,
  storage = globalThis.navigator?.storage,
}: OpenHistoryStoreOptions = {}): Promise<HistoryStore> {
  const db = (name
    ? await openDraftDatabase(indexedDB, name)
    : await openDraftDatabase(indexedDB)) as IDBDatabase;

  async function readLineageVersions(store: IDBObjectStore, lineageId: string): Promise<VersionRecord[]> {
    const rows = (await idbRequest(store.index(VERSION_LINEAGE_INDEX).getAll(lineageId))) as VersionRecord[];
    return rows.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  }

  async function freeCheckpointIfUnreferenced(
    versions: IDBObjectStore,
    blobs: IDBObjectStore,
    checkpointId: string | null | undefined,
  ): Promise<boolean> {
    if (!checkpointId) return false;
    const refs = (await idbRequest(
      versions.index(VERSION_CHECKPOINT_INDEX).getAllKeys(checkpointId),
    )) as IDBValidKey[];
    if (refs.length > 0) return false;
    blobs.delete(checkpointId);
    return true;
  }

  async function readDocument(store: IDBObjectStore, lineageId: string): Promise<LineageRow | undefined> {
    return (await idbRequest(store.get(lineageId))) as LineageRow | undefined;
  }

  async function leasedVersionIds(ops: IDBObjectStore, lineageId: string): Promise<Set<string>> {
    const all = (await idbRequest(ops.getAll())) as HistoryOperation[];
    const leased = new Set<string>();
    for (const op of all) {
      if (op.state !== "prepared" || op.lineageId !== lineageId) continue;
      if (op.targetVersionId) leased.add(op.targetVersionId);
      if (op.preRestoreVersionId) leased.add(op.preRestoreVersionId);
    }
    return leased;
  }

  async function getVersionRow(versionId: string): Promise<VersionRecord | null> {
    const tx = db.transaction(VERSION_META_STORE, "readonly");
    return (
      ((await idbRequest(tx.objectStore(VERSION_META_STORE).get(versionId))) as VersionRecord | undefined) ??
      null
    );
  }

  async function headOf(lineageId: string): Promise<string | null> {
    const tx = db.transaction(DOCUMENTS_STORE, "readonly");
    const row = await readDocument(tx.objectStore(DOCUMENTS_STORE), lineageId);
    return row?.headVersionId ?? null;
  }

  async function operationForKey(idempotencyKey: string): Promise<HistoryOperation | null> {
    const tx = db.transaction(HISTORY_OPS_STORE, "readonly");
    const all = (await idbRequest(tx.objectStore(HISTORY_OPS_STORE).getAll())) as HistoryOperation[];
    return all.find((op) => op.idempotencyKey && op.idempotencyKey === idempotencyKey) ?? null;
  }

  async function oldestEligibleIn(
    lineageId: string,
    protectedIds: Iterable<string> | null = null,
  ): Promise<string | null> {
    const guarded = new Set(protectedIds ?? []);
    const tx = db.transaction(VERSION_META_STORE, "readonly");
    const rows = await readLineageVersions(tx.objectStore(VERSION_META_STORE), lineageId);
    const candidate = [...rows].reverse().find((row) => !row.pinned && !guarded.has(row.versionId) && !isPdfVersion(row));
    return candidate?.versionId ?? null;
  }

  async function loadCheckpoint(checkpointId: string): Promise<HistoryResult> {
    const tx = db.transaction(CHECKPOINT_STORE, "readonly");
    const bytes = (await idbRequest(tx.objectStore(CHECKPOINT_STORE).get(checkpointId))) as
      | Uint8Array
      | undefined;
    if (!bytes) return result(HISTORY_STATUS.MISSING_CHECKPOINT, { checkpointId });
    const actual = await checkpointIdFor(bytes, subtle);
    if (actual !== checkpointId) {
      return result(HISTORY_STATUS.CORRUPT_CHECKPOINT, { checkpointId, actual });
    }
    return result(HISTORY_STATUS.RECORDED, { bytes, checkpointId });
  }

  const api: HistoryStore = {
    async openLineage({ docKey, name: docName = "", now = Date.now(), fresh = false } = {}) {
      const tx = db.transaction([DOCUMENTS_STORE, VERSION_META_STORE], "readwrite");
      const documents = tx.objectStore(DOCUMENTS_STORE);
      let row: LineageRow | null = null;
      if (!fresh && docKey) {
        const candidates = (await idbRequest(
          documents.index(DOCUMENTS_KEY_INDEX).getAll(docKey),
        )) as LineageRow[];
        row =
          candidates
            .filter((c) => (c.name ?? "") === docName)
            .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))[0] ?? null;
      }
      if (!row) {
        row = {
          schema: 1,
          lineageId: newLineageId(),
          docKey: docKey ?? "",
          name: docName,
          headVersionId: null,
          createdAt: now,
          updatedAt: now,
        };
      }
      documents.put({ ...row, updatedAt: now });
      const versions = await readLineageVersions(tx.objectStore(VERSION_META_STORE), row.lineageId);
      await idbCommitted(tx);
      return { lineageId: row.lineageId, headVersionId: row.headVersionId, versions };
    },

    async listVersions(lineageId) {
      const tx = db.transaction(VERSION_META_STORE, "readonly");
      return readLineageVersions(tx.objectStore(VERSION_META_STORE), lineageId);
    },

    readCheckpoint: loadCheckpoint,

    async captureVersion({
      lineageId,
      bytes,
      formatId,
      exportMode = "",
      findings = 0,
      revision = null,
      engine = "",
      actor = "",
      kind = VERSION_KIND.AUTO,
      name = "",
      now = Date.now(),
      retention,
      protectedIds = null,
      expectedHead = undefined,
      skipIfUnchanged = false,
      contentId = "",
      words = null,
    }) {
      if (!bytes || bytes.length === 0) return result(HISTORY_STATUS.MISSING_CHECKPOINT);
      const named = sanitiseVersionName(name);
      if (name !== "" && !named.ok) return result(HISTORY_STATUS.NAME_REJECTED);

      const checkpointId = await checkpointIdFor(bytes, subtle);

      const write = async (extraSacrifice: string[] | null): Promise<HistoryResult> => {
        const tx = db.transaction(HISTORY_STORES, "readwrite");
        const documents = tx.objectStore(DOCUMENTS_STORE);
        const metas = tx.objectStore(VERSION_META_STORE);
        const blobs = tx.objectStore(CHECKPOINT_STORE);

        const lineage = await readDocument(documents, lineageId);
        if (!lineage) return result(HISTORY_STATUS.UNKNOWN_VERSION, { lineageId });
        if (expectedHead !== undefined && (lineage.headVersionId ?? null) !== expectedHead) {
          return result(HISTORY_STATUS.STALE_HEAD, { head: lineage.headVersionId ?? null });
        }

        const existing = await readLineageVersions(metas, lineageId);
        if (skipIfUnchanged) {
          const twins = existing.filter((row) => isSameDocument(row, { checkpointId, contentId }));
          if (twins.length > 0) {
            const atHead = twins.find((row) => row.versionId === lineage.headVersionId);
            const holder =
              atHead ??
              twins.reduce((best, row) => ((row.createdAt ?? 0) >= (best.createdAt ?? 0) ? row : best));
            if (!atHead) {
              documents.put({ ...lineage, headVersionId: holder.versionId, updatedAt: now });
              await idbCommitted(tx);
            }
            return result(HISTORY_STATUS.UNCHANGED, { version: holder });
          }
        }
        const pinned = existing.filter((row) => row.pinned).length;
        const wantsPin = Boolean(named.ok && named.name);
        if (wantsPin && pinned >= retention.pinLimit) {
          return result(HISTORY_STATUS.PIN_LIMIT, { pinned, limit: retention.pinLimit });
        }

        const guarded = new Set(protectedIds ?? []);
        for (const id of await leasedVersionIds(tx.objectStore(HISTORY_OPS_STORE), lineageId)) {
          guarded.add(id);
        }
        const plan = planRetention(existing, {
          retention,
          now,
          protectedIds: guarded,
          incomingBytes: bytes.length,
        });
        if (plan.wedged) return result(plan.reason, { pruned: plan.prune });

        const doomed = new Set(plan.prune);
        for (const id of extraSacrifice ?? []) doomed.add(id);
        const freedCheckpoints = new Set<string>();
        for (const id of doomed) {
          const row = existing.find((r) => r.versionId === id);
          metas.delete(id);
          if (row?.checkpointId && row.checkpointId !== checkpointId) {
            freedCheckpoints.add(row.checkpointId);
          }
        }
        for (const id of freedCheckpoints) {
          await freeCheckpointIfUnreferenced(metas, blobs, id);
        }

        const version: VersionRecord = {
          schema: 1,
          versionId: newVersionId(),
          lineageId,
          checkpointId,
          contentId,
          words: Number.isFinite(words) ? words : null,
          parentVersionId: lineage.headVersionId ?? null,
          createdAt: now,
          kind,
          name: named.ok ? named.name : "",
          pinned: wantsPin,
          formatId: formatId ?? "",
          exportMode,
          findings,
          revision,
          bytes: bytes.length,
          engine,
          actor,
        };
        blobs.put(bytes, checkpointId);
        metas.put(version);
        documents.put({ ...lineage, headVersionId: version.versionId, updatedAt: now });
        await idbCommitted(tx);
        return result(HISTORY_STATUS.RECORDED, { version, pruned: [...doomed] });
      };

      try {
        return await write(null);
      } catch (err) {
        if (!isQuotaError(err)) return result(HISTORY_STATUS.STORE_UNAVAILABLE, { error: String(err) });
        const spare = await oldestEligibleIn(lineageId, protectedIds);
        if (!spare) return result(HISTORY_STATUS.QUOTA_EXHAUSTED);
        try {
          return await write([spare]);
        } catch (retryErr) {
          return result(HISTORY_STATUS.QUOTA_EXHAUSTED, { error: String(retryErr) });
        }
      }
    },

    oldestEligible: oldestEligibleIn,

    async nameVersion(
      versionId,
      name,
      { now = Date.now(), pinLimit = HISTORY_LIMITS.MAX_PINNED } = {},
    ) {
      const named = sanitiseVersionName(name);
      if (!named.ok) return result(named.reason);
      const tx = db.transaction(VERSION_META_STORE, "readwrite");
      const metas = tx.objectStore(VERSION_META_STORE);
      const row = (await idbRequest(metas.get(versionId))) as VersionRecord | undefined;
      if (!row) return result(HISTORY_STATUS.UNKNOWN_VERSION, { versionId });
      if (!row.pinned) {
        const siblings = await readLineageVersions(metas, row.lineageId);
        const pinned = siblings.filter((other) => other.pinned).length;
        if (pinned >= pinLimit) return result(HISTORY_STATUS.PIN_LIMIT, { pinned });
      }
      const updated = { ...row, name: named.name, pinned: true, namedAt: now };
      metas.put(updated);
      await idbCommitted(tx);
      return result(HISTORY_STATUS.RECORDED, { version: updated });
    },

    async setPinned(versionId, pinned, { pinLimit = HISTORY_LIMITS.MAX_PINNED } = {}) {
      const tx = db.transaction(VERSION_META_STORE, "readwrite");
      const metas = tx.objectStore(VERSION_META_STORE);
      const row = (await idbRequest(metas.get(versionId))) as VersionRecord | undefined;
      if (!row) return result(HISTORY_STATUS.UNKNOWN_VERSION, { versionId });
      if (pinned && !row.pinned) {
        const siblings = await readLineageVersions(metas, row.lineageId);
        if (siblings.filter((other) => other.pinned).length >= pinLimit) {
          return result(HISTORY_STATUS.PIN_LIMIT);
        }
      }
      const updated = { ...row, pinned: Boolean(pinned) };
      metas.put(updated);
      await idbCommitted(tx);
      return result(HISTORY_STATUS.RECORDED, { version: updated });
    },

    async deleteVersion(versionId) {
      const tx = db.transaction(HISTORY_STORES, "readwrite");
      const metas = tx.objectStore(VERSION_META_STORE);
      const blobs = tx.objectStore(CHECKPOINT_STORE);
      const documents = tx.objectStore(DOCUMENTS_STORE);
      const row = (await idbRequest(metas.get(versionId))) as VersionRecord | undefined;
      if (!row) return result(HISTORY_STATUS.UNKNOWN_VERSION, { versionId });
      const lineage = await readDocument(documents, row.lineageId);
      if (lineage?.headVersionId === versionId) {
        return result(HISTORY_STATUS.STALE_HEAD, { versionId });
      }
      metas.delete(versionId);
      const freed = await freeCheckpointIfUnreferenced(metas, blobs, row.checkpointId);
      await idbCommitted(tx);
      return result(HISTORY_STATUS.PRUNED, { versionId, freedCheckpoint: freed });
    },

    async sweep({ lineageId, retention, now = Date.now(), protectedIds = null }) {
      const tx = db.transaction(HISTORY_STORES, "readwrite");
      const documents = tx.objectStore(DOCUMENTS_STORE);
      const metas = tx.objectStore(VERSION_META_STORE);
      const blobs = tx.objectStore(CHECKPOINT_STORE);
      const lineage = await readDocument(documents, lineageId);
      const rows = await readLineageVersions(metas, lineageId);
      const guarded = new Set(protectedIds ?? []);
      if (lineage?.headVersionId) guarded.add(lineage.headVersionId);
      for (const id of await leasedVersionIds(tx.objectStore(HISTORY_OPS_STORE), lineageId)) {
        guarded.add(id);
      }
      const plan = planRetention(rows, { retention, now, protectedIds: guarded });
      const freedCheckpoints = new Set<string>();
      for (const id of plan.prune) {
        const row = rows.find((r) => r.versionId === id);
        metas.delete(id);
        if (row?.checkpointId) freedCheckpoints.add(row.checkpointId);
      }
      for (const id of freedCheckpoints) await freeCheckpointIfUnreferenced(metas, blobs, id);
      await idbCommitted(tx);
      return result(plan.wedged ? plan.reason : HISTORY_STATUS.PRUNED, { pruned: plan.prune });
    },

    async prepareRestore({
      lineageId,
      versionId,
      idempotencyKey,
      current = null,
      retention,
      now = Date.now(),
      actor = "",
    }) {
      if (idempotencyKey) {
        const done = await operationForKey(idempotencyKey);
        if (done?.state === "committed") {
          return result(HISTORY_STATUS.RESTORE_COMMITTED, { operation: done });
        }
        if (done?.state === "prepared") {
          return result(HISTORY_STATUS.RESTORE_PREPARED, { operation: done });
        }
      }

      const target = await getVersionRow(versionId);
      if (!target) return result(HISTORY_STATUS.UNKNOWN_VERSION, { versionId });
      const loaded = await loadCheckpoint(target.checkpointId);
      if (!loaded.ok) return loaded;

      let preRestore: VersionRecord | null | undefined = null;
      if (current?.bytes) {
        const captured = await api.captureVersion({
          ...current,
          lineageId,
          kind: VERSION_KIND.PRE_RESTORE,
          retention,
          now,
          actor,
          protectedIds: [versionId],
        });
        if (!captured.ok) return captured;
        preRestore = captured.version;
      }

      const head = await headOf(lineageId);
      const operation: HistoryOperation = {
        opId: newOperationId(),
        kind: "restore",
        state: "prepared",
        lineageId,
        targetVersionId: versionId,
        targetCheckpointId: target.checkpointId,
        preRestoreVersionId: preRestore?.versionId ?? null,
        expectedHead: head,
        idempotencyKey: idempotencyKey ?? "",
        actor,
        createdAt: now,
        resultVersionId: null,
      };
      const tx = db.transaction(HISTORY_OPS_STORE, "readwrite");
      tx.objectStore(HISTORY_OPS_STORE).put(operation);
      await idbCommitted(tx);
      return result(HISTORY_STATUS.RESTORE_PREPARED, { operation, bytes: loaded.bytes, target });
    },

    async commitRestore({ opId, now = Date.now(), retention }) {
      const tx = db.transaction(HISTORY_STORES, "readwrite");
      const ops = tx.objectStore(HISTORY_OPS_STORE);
      const documents = tx.objectStore(DOCUMENTS_STORE);
      const metas = tx.objectStore(VERSION_META_STORE);
      const blobs = tx.objectStore(CHECKPOINT_STORE);

      const operation = (await idbRequest(ops.get(opId))) as HistoryOperation | undefined;
      if (!operation) return result(HISTORY_STATUS.UNKNOWN_OPERATION, { opId });
      if (operation.state === "committed") {
        const already = (await idbRequest(metas.get(operation.resultVersionId as string))) as
          | VersionRecord
          | undefined;
        return result(HISTORY_STATUS.RESTORE_COMMITTED, { operation, version: already });
      }
      if (operation.state !== "prepared") {
        return result(HISTORY_STATUS.UNKNOWN_OPERATION, { opId, state: operation.state });
      }

      const lineage = await readDocument(documents, operation.lineageId);
      if (!lineage) return result(HISTORY_STATUS.UNKNOWN_VERSION, { lineageId: operation.lineageId });
      if ((lineage.headVersionId ?? null) !== (operation.expectedHead ?? null)) {
        return result(HISTORY_STATUS.STALE_HEAD, { head: lineage.headVersionId ?? null });
      }

      const bytes = (await idbRequest(blobs.get(operation.targetCheckpointId))) as Uint8Array | undefined;
      if (!bytes) return result(HISTORY_STATUS.MISSING_CHECKPOINT, { operation });
      const source = (await idbRequest(metas.get(operation.targetVersionId))) as VersionRecord | undefined;

      const rows = await readLineageVersions(metas, operation.lineageId);
      const guarded = new Set(
        [operation.targetVersionId, operation.preRestoreVersionId].filter((id): id is string => Boolean(id)),
      );
      if (lineage.headVersionId) guarded.add(lineage.headVersionId);
      const plan = planRetention(rows, {
        retention,
        now,
        protectedIds: guarded,
        incoming: true,
        incomingBytes: 0,
      });
      if (plan.wedged) return result(plan.reason);

      const version: VersionRecord = {
        schema: 1,
        versionId: newVersionId(),
        lineageId: operation.lineageId,
        checkpointId: operation.targetCheckpointId,
        contentId: source?.contentId ?? "",
        words: source?.words ?? null,
        parentVersionId: lineage.headVersionId ?? null,
        restoredFromVersionId: operation.targetVersionId,
        createdAt: now,
        kind: VERSION_KIND.RESTORE,
        name: "",
        pinned: false,
        formatId: source?.formatId ?? "",
        exportMode: source?.exportMode ?? "",
        findings: source?.findings ?? 0,
        revision: null,
        bytes: bytes.length,
        engine: source?.engine ?? "",
        actor: operation.actor ?? "",
      };
      const orphaned = new Set<string>();
      for (const id of plan.prune) {
        metas.delete(id);
        const row = rows.find((r) => r.versionId === id);
        if (row?.checkpointId && row.checkpointId !== operation.targetCheckpointId) {
          orphaned.add(row.checkpointId);
        }
      }
      metas.put(version);
      for (const id of orphaned) await freeCheckpointIfUnreferenced(metas, blobs, id);
      documents.put({ ...lineage, headVersionId: version.versionId, updatedAt: now });
      ops.put({ ...operation, state: "committed", completedAt: now, resultVersionId: version.versionId });
      await idbCommitted(tx);
      return result(HISTORY_STATUS.RESTORE_COMMITTED, { version, bytes, operation });
    },

    async abandonRestore(opId, { now = Date.now(), reason = "" } = {}) {
      const tx = db.transaction(HISTORY_OPS_STORE, "readwrite");
      const ops = tx.objectStore(HISTORY_OPS_STORE);
      const operation = (await idbRequest(ops.get(opId))) as HistoryOperation | undefined;
      if (!operation) return result(HISTORY_STATUS.UNKNOWN_OPERATION, { opId });
      ops.put({ ...operation, state: "abandoned", completedAt: now, reason });
      await idbCommitted(tx);
      return result(HISTORY_STATUS.PRUNED, { opId });
    },

    async resolvePendingRestores({ now = Date.now() } = {}) {
      const tx = db.transaction([HISTORY_OPS_STORE, DOCUMENTS_STORE], "readwrite");
      const ops = tx.objectStore(HISTORY_OPS_STORE);
      const documents = tx.objectStore(DOCUMENTS_STORE);
      const all = (await idbRequest(ops.getAll())) as HistoryOperation[];
      const resumable: HistoryOperation[] = [];
      for (const operation of all.filter((op) => op.state === "prepared")) {
        const lineage = await readDocument(documents, operation.lineageId);
        const head = lineage?.headVersionId ?? null;
        if (operation.resultVersionId && head === operation.resultVersionId) {
          ops.put({ ...operation, state: "committed", completedAt: now });
        } else if (head === (operation.expectedHead ?? null)) {
          if (now - (operation.createdAt ?? 0) >= HISTORY_LIMITS.PREPARED_OP_TTL_MS) {
            ops.put({ ...operation, state: "abandoned", completedAt: now, reason: "expired" });
          } else {
            resumable.push(operation);
          }
        } else {
          ops.put({ ...operation, state: "abandoned", completedAt: now, reason: "head_moved" });
        }
      }
      await idbCommitted(tx);
      return result(HISTORY_STATUS.RECORDED, { resumable });
    },

    getVersion: getVersionRow,

    findOperation: operationForKey,

    head: headOf,

    async storageStatus({ expectVersions = 0, lineageId = null } = {}) {
      const tx = db.transaction([VERSION_META_STORE, DOCUMENTS_STORE], "readonly");
      const all = (await idbRequest(tx.objectStore(VERSION_META_STORE).getAll())) as VersionRecord[];
      const rows = lineageId ? all.filter((row) => row.lineageId === lineageId) : all;
      const lineages = (await idbRequest(tx.objectStore(DOCUMENTS_STORE).count())) as number;
      let usage: number | null = null;
      let quota: number | null = null;
      try {
        const estimate = await storage?.estimate?.();
        usage = estimate?.usage ?? null;
        quota = estimate?.quota ?? null;
      } catch {
      }
      const bytes = rows.reduce((sum, row) => sum + (row.bytes ?? 0), 0);
      const evicted = expectVersions > 0 && rows.length === 0;
      return {
        ...result(evicted ? HISTORY_STATUS.EVICTED : HISTORY_STATUS.RECORDED),
        versions: rows.length,
        pinned: rows.filter((row) => row.pinned).length,
        lineages,
        bytes,
        usage,
        quota,
      };
    },

    async clearHistory({ lineageId = null } = {}) {
      const tx = db.transaction(HISTORY_STORES, "readwrite");
      const metas = tx.objectStore(VERSION_META_STORE);
      const blobs = tx.objectStore(CHECKPOINT_STORE);
      const documents = tx.objectStore(DOCUMENTS_STORE);
      const ops = tx.objectStore(HISTORY_OPS_STORE);
      const rows = lineageId
        ? await readLineageVersions(metas, lineageId)
        : ((await idbRequest(metas.getAll())) as VersionRecord[]);
      let freed = 0;
      for (const row of rows) {
        freed += row.bytes ?? 0;
        metas.delete(row.versionId);
      }
      const checkpoints = new Set(rows.map((row) => row.checkpointId).filter(Boolean));
      for (const id of checkpoints) await freeCheckpointIfUnreferenced(metas, blobs, id);
      if (lineageId) {
        const lineage = await readDocument(documents, lineageId);
        if (lineage) documents.put({ ...lineage, headVersionId: null });
        const all = (await idbRequest(ops.getAll())) as HistoryOperation[];
        for (const op of all.filter((o) => o.lineageId === lineageId)) ops.delete(op.opId);
      } else {
        documents.clear();
        ops.clear();
        blobs.clear();
      }
      await idbCommitted(tx);
      return result(HISTORY_STATUS.PRUNED, { versions: rows.length, freed });
    },

    close() {
      db.close();
    },
  };

  return api;
}
