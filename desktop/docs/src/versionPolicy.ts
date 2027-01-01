// SPDX-License-Identifier: Apache-2.0

import { d, n, t } from "./i18n";
import { HISTORY_STATUS, VERSION_KIND, historyStatusKind } from "./versionHistory";

export interface VersionRow {
  versionId: string;
  formatId: string;
  sharedId?: string;
  checkpointId?: string;
  contentId?: string;
  createdAt?: number;
  name?: string;
  kind?: string;
  actor?: string;
  revision?: number | null;
  words?: number | null;
  bytes?: number;
  pinned?: boolean;
  findings?: number;
}

export interface GroupVersionsOptions {
  now?: number;
  namedOnly?: boolean;
}

export interface VersionGroup<R extends VersionRow = VersionRow> {
  key: string;
  label: string;
  rows: R[];
}

export interface VersionDelta {
  edits: number;
  words?: number | null;
  byteDelta: number;
  sameAs: string;
}

export interface VersionRowTextContext {
  isHead?: boolean;
  delta?: VersionDelta | null;
}

export interface VersionRowText {
  title: string;
  clock: string;
  timestamp: string;
  when: string;
  exact: string;
  kind: string;
  named: boolean;
  change: string;
  author: string;
  detail: string;
  label: string;
}

export interface RetentionStatus {
  versions?: number;
  bytes?: number;
  pinned?: number;
}

export interface RetentionLimits {
  maxCount?: number;
  maxAgeMs?: number;
  pinLimit?: number;
}

export interface RetentionSummary {
  kept: string;
  detail: string;
  policy: string;
}

export interface HistoryAvailability {
  hasDocument: boolean;
  autosaveOn: boolean;
  historyOn: boolean;
  storeReason?: string;
}

const STATUS_TEXT: Readonly<Record<string, () => string>> = Object.freeze({
  [HISTORY_STATUS.RECORDED]: () => t("history.status.recorded"),
  [HISTORY_STATUS.NOT_DUE]: () => t("history.status.notDue"),
  [HISTORY_STATUS.UNCHANGED]: () => t("history.status.unchanged"),
  [HISTORY_STATUS.PRUNED]: () => t("history.status.pruned"),
  [HISTORY_STATUS.RESTORE_PREPARED]: () => t("history.status.restorePrepared"),
  [HISTORY_STATUS.RESTORE_COMMITTED]: () => t("history.status.restoreCommitted"),
  [HISTORY_STATUS.FULL_PINNED]: () => t("history.status.fullPinned"),
  [HISTORY_STATUS.OVER_BUDGET]: () => t("history.status.overBudget"),
  [HISTORY_STATUS.QUOTA_EXHAUSTED]: () => t("history.status.quotaExhausted"),
  [HISTORY_STATUS.STORE_UNAVAILABLE]: () => t("history.status.storeUnavailable"),
  [HISTORY_STATUS.EVICTED]: () => t("history.status.evicted"),
  [HISTORY_STATUS.STALE_HEAD]: () => t("history.status.staleHead"),
  [HISTORY_STATUS.MISSING_CHECKPOINT]: () => t("history.status.missingCheckpoint"),
  [HISTORY_STATUS.CORRUPT_CHECKPOINT]: () => t("history.status.corruptCheckpoint"),
  [HISTORY_STATUS.NAME_REJECTED]: () => t("history.status.nameRejected"),
  [HISTORY_STATUS.PIN_LIMIT]: () => t("history.status.pinLimit"),
  [HISTORY_STATUS.UNKNOWN_VERSION]: () => t("history.status.unknownVersion"),
  [HISTORY_STATUS.UNKNOWN_OPERATION]: () => t("history.status.unknownOperation"),
});

export function historyMessage(status: string): string {
  return STATUS_TEXT[status]?.() ?? t("history.status.unknownFailure");
}

export function historyMessageKind(status: string): string {
  return historyStatusKind(status);
}

const KIND_TEXT: Readonly<Record<string, () => string>> = Object.freeze({
  [VERSION_KIND.IMPORT]: () => t("versionHistory.kind.import"),
  [VERSION_KIND.SAVED]: () => t("versionHistory.kind.saved"),
  [VERSION_KIND.NAMED]: () => t("versionHistory.kind.named"),
  [VERSION_KIND.AUTO]: () => t("versionHistory.kind.auto"),
  [VERSION_KIND.MANUAL]: () => t("versionHistory.kind.manual"),
  [VERSION_KIND.PRE_RESTORE]: () => t("versionHistory.kind.preRestore"),
  [VERSION_KIND.RESTORE]: () => t("versionHistory.kind.restore"),
  [VERSION_KIND.RECOVERY]: () => t("versionHistory.kind.recovery"),
});

export function versionKindLabel(kind: string | undefined): string {
  return (KIND_TEXT[String(kind)] ?? KIND_TEXT[VERSION_KIND.AUTO])();
}

const DAY_MS = 24 * 60 * 60 * 1000;

function dayKeyOf(at: number): string {
  const date = new Date(at);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

export function dayLabel(at: number, now: number): string {
  const today = dayKeyOf(now);
  const key = dayKeyOf(at);
  if (key === today) return t("versionHistory.day.today");
  if (key === dayKeyOf(now - DAY_MS)) return t("versionHistory.day.yesterday");
  return d(at, { dateStyle: "long" });
}

export function groupVersions<R extends VersionRow>(
  versions: ReadonlyArray<R | null | undefined> | null | undefined,
  { now = Date.now(), namedOnly = false }: GroupVersionsOptions = {},
): VersionGroup<R>[] {
  const rows = (versions ?? [])
    .filter((row): row is R => Boolean(row))
    .filter((row) => !namedOnly || Boolean(row.name))
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  const groups: VersionGroup<R>[] = [];
  let current: VersionGroup<R> | null = null;
  for (const row of rows) {
    const key = dayKeyOf(row.createdAt ?? 0);
    if (!current || current.key !== key) {
      current = { key, label: dayLabel(row.createdAt ?? 0, now), rows: [] };
      groups.push(current);
    }
    current.rows.push(row);
  }
  return groups;
}

export function versionRowRef(row: VersionRow | null | undefined): string {
  return row?.name ? row.name : d(row?.createdAt ?? 0, { timeStyle: "short" });
}

export function versionRowDeltas(rows: ReadonlyArray<VersionRow | null | undefined> | null | undefined): Map<string, VersionDelta> {
  const list: ReadonlyArray<VersionRow | null | undefined> = Array.isArray(rows) ? rows : [];
  const deltas = new Map<string, VersionDelta>();
  const firstByContent = new Map<string, VersionRow>();
  const firstByBytes = new Map<string, VersionRow>();
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const row = list[i];
    if (!row?.versionId) continue;
    const previous = list[i + 1] ?? null;
    const twin =
      (row.contentId ? firstByContent.get(row.contentId) : undefined) ??
      (row.checkpointId ? firstByBytes.get(row.checkpointId) : undefined);
    if (row.contentId && !firstByContent.has(row.contentId)) {
      firstByContent.set(row.contentId, row);
    }
    if (row.checkpointId && !firstByBytes.has(row.checkpointId)) {
      firstByBytes.set(row.checkpointId, row);
    }
    const here = Number(row.revision);
    const there = Number(previous?.revision);
    const edits =
      previous && Number.isFinite(here) && Number.isFinite(there) && here > there
        ? here - there
        : 0;
    const words =
      previous && Number.isFinite(row.words) && Number.isFinite(previous.words)
        ? Number(row.words) - Number(previous.words)
        : null;
    deltas.set(row.versionId, {
      edits,
      words,
      byteDelta: previous ? (row.bytes ?? 0) - (previous.bytes ?? 0) : 0,
      sameAs: twin ? versionRowRef(twin) : "",
    });
  }
  return deltas;
}

export function versionRowText(
  row: VersionRow | null | undefined,
  { isHead = false, delta = null }: VersionRowTextContext = {},
): VersionRowText {
  const at = row?.createdAt ?? 0;
  const named = Boolean(row?.name);
  const clock = d(at, { timeStyle: "short" });
  const timestamp = d(at, { dateStyle: "full", timeStyle: "medium" });
  const when = d(at, { dateStyle: "medium", timeStyle: "short" });
  const kind = versionKindLabel(row?.kind);
  const change = versionChangeText(delta);
  const author = String(row?.actor ?? "").trim();
  const parts = [named ? String(row?.name) : clock, timestamp, kind];
  if (change) parts.push(change);
  if (author) parts.push(t("versionHistory.row.by", { name: author }));
  if (isHead) parts.push(t("versionHistory.current"));
  if (named) parts.push(t("versionHistory.isNamed"));
  const detailParts = [kind];
  if (change) detailParts.push(change);
  if (author) detailParts.push(t("versionHistory.row.by", { name: author }));
  return {
    title: named ? String(row?.name) : clock,
    clock,
    timestamp,
    when,
    exact: Number.isFinite(at) && at > 0 ? new Date(at).toISOString() : "",
    kind,
    named,
    change,
    author,
    detail: detailParts.join(" · "),
    label: parts.join(", "),
  };
}

export function versionChangeText(delta: VersionDelta | null | undefined): string {
  if (!delta) return "";
  if (delta.sameAs) return t("versionHistory.row.sameAs", { name: delta.sameAs });
  const words = Number(delta.words);
  if (Number.isFinite(words) && delta.words !== null && words !== 0) {
    return words > 0
      ? t("versionHistory.row.wordsAdded", { count: n(words) })
      : t("versionHistory.row.wordsRemoved", { count: n(-words) });
  }
  return delta.edits > 0 ? t("versionHistory.row.edits", { count: delta.edits }) : "";
}

export function retentionSummary(
  status: RetentionStatus | null | undefined,
  retention: RetentionLimits | null | undefined,
  describeSize: (bytes: number) => string,
): RetentionSummary {
  const days = Math.max(1, Math.round((retention?.maxAgeMs ?? 0) / DAY_MS));
  return {
    kept: t("versionHistory.kept", { count: status?.versions ?? 0 }),
    detail: t("versionHistory.footerDetail", {
      size: describeSize(status?.bytes ?? 0),
      named: n(status?.pinned ?? 0),
      limit: n(retention?.pinLimit ?? 0),
    }),
    policy: t("versionHistory.retention", { days: n(days), count: n(retention?.maxCount ?? 0) }),
  };
}

export function historyUnavailableReason(state: HistoryAvailability | null | undefined): string {
  if (!state) return t("versionHistory.disabled.noDocument");
  if (state.storeReason) return state.storeReason;
  if (!state.historyOn) return t("versionHistory.disabled.setting");
  if (!state.autosaveOn) return t("versionHistory.disabled.autosave");
  if (!state.hasDocument) return t("versionHistory.disabled.noDocument");
  return "";
}
