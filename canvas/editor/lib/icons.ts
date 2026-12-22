// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Add your own icon (DGM-17, ADR-057): the editor's side of `POST /v1/icons`. The server cleans
// every file and writes the document's `icons` root; the editor never writes that root itself.
import { IconError, type IconApi, type IconCheck } from "../../ui/index";
import { apiFetch } from "./api_fetch";

const enc = encodeURIComponent;

async function call<T>(url: string, init: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await apiFetch(url, init);
  } catch {
    throw new IconError("network", "The server could not be reached. Check the connection and try again.");
  }
  const j = (await r.json().catch(() => null)) as Record<string, unknown> | null;
  if (!r.ok) {
    const err = (j?.error ?? {}) as { code?: string; message?: string };
    throw new IconError(String(j?.code ?? err.code ?? r.status), String(j?.message ?? err.message ?? "The server refused the file."));
  }
  return j as T;
}

const file = (f: Blob): RequestInit => ({ method: "POST", body: f, headers: { "Content-Type": "application/octet-stream" } });
const json = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } });

/** Icons through the app. */
export const serverIcons: IconApi = {
  check: (f) => call<IconCheck>("/v1/icons?dryRun=1", file(f)),
  add: (f, name, keywords) => call<{ id: string }>(`/v1/icons?name=${enc(name)}&keywords=${enc(keywords.join(","))}`, file(f)),
  replace: async (id, f) => void (await call(`/v1/icons?replace=${enc(id)}`, file(f))),
  rename: async (id, name, keywords) => void (await call(`/v1/icons/${enc(id)}`, json({ name, keywords }))),
  remove: async (id) => void (await call(`/v1/icons/${enc(id)}`, json({ remove: true }))),
};
