// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The editor's history calls (docs/15 §6, VH-01b), answered by the app.
import type { Diff } from "./changes";
import type { Version } from "./group";
import { apiFetch } from "../lib/api_fetch";

export interface HistoryList {
  source: "host" | "file" | null;
  versions: Version[];
  next?: string;
  recent?: Version[];
  hostName?: string;
}

export class HistoryError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 0,
  ) {
    super(message);
  }
}

async function call(url: string, init?: RequestInit): Promise<Response> {
  let r: Response;
  try {
    r = await apiFetch(url, init);
  } catch {
    throw new HistoryError("NETWORK", "We couldn't reach the canvas server. Check your connection and try again.");
  }
  if (r.ok) return r;
  let code = "HTTP_" + r.status;
  let msg = "";
  try {
    const j = await r.json();
    code = j?.error?.code ?? code;
    msg = j?.error?.message ?? "";
  } catch {
    /* not json */
  }
  throw new HistoryError(code, MESSAGES[code] ?? (msg ? msg.charAt(0).toUpperCase() + msg.slice(1) + "." : "Something went wrong. Try again."), r.status);
}

/** Plain words for the server's codes (docs/15 §6). */
const MESSAGES: Record<string, string> = {
  VERSION_GONE: "This version is no longer kept.",
  VERSION_TOO_LARGE: "This version is too large to open here.",
  DIFF_TOO_LARGE: "These versions differ too much to show the changes.",
  NOTHING_TO_UNDO: "This restore can't be undone any more: someone has edited the restored parts.",
  UNDO_EXPIRED: "The time to undo this restore has passed.",
  NAME_INVALID: "A name is 1 to 120 characters.",
};

export async function listVersions(cursor?: string): Promise<HistoryList> {
  return (await call(`/v1/history${cursor ? "?" + new URLSearchParams({ cursor }) : ""}`, { headers: { Accept: "application/json" } })).json();
}

/** The version's Yjs state (a v1 update), for the read-only preview. */
export async function versionState(v: string): Promise<Uint8Array> {
  return new Uint8Array(await (await call(`/v1/history/${encodeURIComponent(v)}`)).arrayBuffer());
}

export async function diff(from: string, to: string): Promise<Diff> {
  return (await call(`/v1/history/diff?${new URLSearchParams({ from, to })}`, { headers: { Accept: "application/json" } })).json();
}

const post = (url: string, body?: unknown) => call(url, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body ?? {}) });

export async function nameVersion(name: string): Promise<{ name: string; version?: string | null }> {
  return (await post(`/v1/history/name`, { name })).json();
}

export async function restoreVersion(v: string, label: string): Promise<{ restoreId: string; name: string; version?: string | null; changed?: number }> {
  return (await post(`/v1/history/${encodeURIComponent(v)}/restore`, { label })).json();
}

export async function undoRestore(restoreId: string): Promise<void> {
  await post(`/v1/history/restore/undo?${new URLSearchParams({ restoreId })}`);
}
