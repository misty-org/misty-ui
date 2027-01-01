// SPDX-License-Identifier: Apache-2.0

import { INSERTABLE_IMAGE_TYPES } from "./pictureReplace";

export const MAX_PICTURE_URL_BYTES = 20 * 1024 * 1024;

export const MAX_PICTURE_URL_LENGTH = 2048;

export interface PictureUrlErrorDetail {
  status?: number;
}

export class PictureUrlError extends Error {
  code: string;
  detail: PictureUrlErrorDetail;
  constructor(code: string, detail: PictureUrlErrorDetail = {}) {
    super(code);
    this.name = "PictureUrlError";
    this.code = code;
    this.detail = detail;
  }
}

export type RemoteImagePolicy =
  | { mode: "direct" }
  | { mode: "deny"; invalid?: boolean }
  | { mode: "proxy"; template: string };

export function resolveRemoteImagePolicy(value: string | null | undefined): RemoteImagePolicy {
  if (value === null || value === undefined || value === "") return { mode: "direct" };
  const text = String(value).trim();
  const lower = text.toLowerCase();
  if (lower === "direct") return { mode: "direct" };
  if (lower === "deny") return { mode: "deny" };
  if (text.includes("{url}")) {
    let parsed: URL | null = null;
    try {
      parsed = new URL(text.replace("{url}", "x"));
    } catch {
      parsed = null;
    }
    if (parsed && (parsed.protocol === "https:" || parsed.protocol === "http:")) {
      return { mode: "proxy", template: text };
    }
  }
  return { mode: "deny", invalid: true };
}

export type PictureUrlCheck = { ok: true; url: string } | { ok: false; code: string };

export function validatePictureUrl(text: string | null | undefined): PictureUrlCheck {
  let raw = String(text ?? "").trim();
  if (!raw || raw.length > MAX_PICTURE_URL_LENGTH) return { ok: false, code: "invalid" };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = `https://${raw}`;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, code: "invalid" };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false, code: "invalid" };
  if (!url.hostname) return { ok: false, code: "invalid" };
  if (url.username || url.password) return { ok: false, code: "credentials" };
  return { ok: true, url: url.href };
}

export function sniffImageType(bytes: Uint8Array | null | undefined): string | null {
  const b = bytes ?? new Uint8Array();
  const at = (i: number, ...sig: number[]): boolean => sig.every((v, k) => b[i + k] === v);
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x47, 0x49, 0x46, 0x38) && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return "image/gif";
  if (at(0, 0x42, 0x4d) && b.length >= 26) return "image/bmp";
  if (at(0, 0x49, 0x49, 0x2a, 0x00) || at(0, 0x4d, 0x4d, 0x00, 0x2a)) return "image/tiff";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  const head = new TextDecoder("utf-8", { fatal: false }).decode(b.subarray(0, 512)).replace(/^﻿/, "");
  if (/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!doctype svg[^>]*>\s*)?<svg[\s>]/i.test(head)) return "image/svg+xml";
  return null;
}

function mediaType(header: string | null | undefined): string {
  return String(header ?? "").split(";")[0].trim().toLowerCase();
}

export interface FetchPictureOptions {
  policy?: RemoteImagePolicy;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  maxBytes?: number;
  onProgress?: (received: number, total: number | null) => void;
}

export interface FetchedPicture {
  bytes: Uint8Array;
  mime: string;
  finalUrl: string;
}

export async function fetchPictureFromUrl(url: string, options: FetchPictureOptions = {}): Promise<FetchedPicture> {
  const {
    policy = { mode: "direct" },
    fetchImpl = globalThis.fetch?.bind(globalThis),
    signal,
    maxBytes = MAX_PICTURE_URL_BYTES,
    onProgress,
  } = options;
  const checked = validatePictureUrl(url);
  if (!checked.ok) throw new PictureUrlError(checked.code);
  if (policy.mode === "deny" || typeof fetchImpl !== "function") throw new PictureUrlError("denied");
  const proxied = policy.mode === "proxy";
  const requestUrl = policy.mode === "proxy" ? policy.template.replace("{url}", encodeURIComponent(checked.url)) : checked.url;
  let response: Response;
  try {
    response = await fetchImpl(requestUrl, {
      method: "GET",
      credentials: proxied ? "same-origin" : "omit",
      referrerPolicy: "no-referrer",
      redirect: "follow",
      cache: "no-store",
      signal,
    });
  } catch (err) {
    if (signal?.aborted || (err as { name?: string } | null)?.name === "AbortError") throw new PictureUrlError("aborted");
    throw new PictureUrlError("network");
  }
  if (!response?.ok) throw new PictureUrlError("http", { status: response?.status ?? 0 });
  const declared = mediaType(response.headers?.get?.("content-type"));
  if (!declared.startsWith("image/")) throw new PictureUrlError("notImage");
  const lengthHeader = Number(response.headers?.get?.("content-length"));
  const total = Number.isFinite(lengthHeader) && lengthHeader > 0 ? lengthHeader : null;
  if (total !== null && total > maxBytes) throw new PictureUrlError("tooLarge");
  const bytes = await readBounded(response, { maxBytes, total, signal, onProgress });
  if (!bytes.length) throw new PictureUrlError("empty");
  const sniffed = sniffImageType(bytes);
  if (sniffed === null) throw new PictureUrlError("notImage");
  if (!INSERTABLE_IMAGE_TYPES.has(sniffed)) throw new PictureUrlError("unsupported");
  return { bytes, mime: sniffed, finalUrl: response.url || checked.url };
}

interface ReadBoundedOptions {
  maxBytes: number;
  total: number | null;
  signal?: AbortSignal;
  onProgress?: (received: number, total: number | null) => void;
}

async function readBounded(response: Response, { maxBytes, total, signal, onProgress }: ReadBoundedOptions): Promise<Uint8Array> {
  const reader = response.body?.getReader?.();
  if (!reader) {
    let buffer: Uint8Array;
    try {
      buffer = new Uint8Array(await response.arrayBuffer());
    } catch {
      throw new PictureUrlError(signal?.aborted ? "aborted" : "network");
    }
    if (buffer.length > maxBytes) throw new PictureUrlError("tooLarge");
    onProgress?.(buffer.length, total);
    return buffer;
  }
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    let step: ReadableStreamReadResult<Uint8Array>;
    try {
      step = await reader.read();
    } catch {
      throw new PictureUrlError(signal?.aborted ? "aborted" : "network");
    }
    if (step.done) break;
    received += step.value.length;
    if (received > maxBytes) {
      reader.cancel?.().catch?.(() => {});
      throw new PictureUrlError("tooLarge");
    }
    chunks.push(step.value);
    onProgress?.(received, total);
  }
  const out = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}
