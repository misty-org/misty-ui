// SPDX-License-Identifier: Apache-2.0

export const NET_LIMITS = Object.freeze({
  methods: Object.freeze(["GET", "HEAD", "POST"] as readonly string[]),
  headers: Object.freeze(["accept", "content-type"] as readonly string[]),
  maxRequestBytes: 1024 * 1024,
  maxResponseBytes: 5 * 1024 * 1024,
  timeoutMs: 10_000,
  concurrent: 4,
  perMinute: 60,
  maxHeaderValue: 1024,
  maxUrlLength: 8 * 1024,
});

const LOCAL_SUFFIXES = [".local", ".localhost", ".internal", ".lan", ".home.arpa", ".test"];

export interface CheckUrlOptions {
  pageOrigin?: string | null;
}

export type CheckUrlResult =
  | { ok: true; url: string; site: string }
  | { ok: false; reason: string };

export interface RawNetRequest {
  method?: unknown;
  headers?: unknown;
  body?: unknown;
}

export type CheckRequestResult =
  | { ok: true; method: string; headers: Record<string, string>; body: string | null }
  | { ok: false; reason: string };

export function normalHost(host: unknown): string {
  return String(host ?? "").toLowerCase().replace(/\.+$/, "");
}

export function isIpLiteral(hostname: unknown): boolean {
  const h = normalHost(hostname);
  if (h.startsWith("[") || h.includes(":")) return true;
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(h);
}

function hostOf(origin: unknown): string | null {
  if (!origin) return null;
  try { return normalHost(new URL(String(origin)).hostname); } catch { return null; }
}

export function checkUrl(raw: unknown, opts: CheckUrlOptions = {}): CheckUrlResult {
  const text = String(raw ?? "");
  if (text.length > NET_LIMITS.maxUrlLength) return { ok: false, reason: "the address is too long" };
  let u: URL;
  try { u = new URL(text); } catch { return { ok: false, reason: "not an absolute address" }; }
  if (u.protocol !== "https:") return { ok: false, reason: "only https: addresses can be reached" };
  if (u.username || u.password) return { ok: false, reason: "an address may not carry a user name or password" };
  if (u.port !== "") return { ok: false, reason: "only the default port can be reached" };
  const host = normalHost(u.hostname);
  if (!host) return { ok: false, reason: "the address has no host" };
  if (isIpLiteral(host)) return { ok: false, reason: "IP addresses cannot be reached; use a site name" };
  if (!host.includes(".")) return { ok: false, reason: "single-label hosts cannot be reached" };
  if (host === "localhost" || LOCAL_SUFFIXES.some((s) => host.endsWith(s))) {
    return { ok: false, reason: "local-network names cannot be reached" };
  }
  const own = [opts.pageOrigin].map(hostOf).filter((h): h is string => Boolean(h));
  if (own.includes(host)) return { ok: false, reason: "Misty Sheets's own servers cannot be reached from a workbook" };
  const site = `https://${host}`;
  u.hostname = host;
  return { ok: true, url: u.href, site };
}

export function checkRequest(req: RawNetRequest | null | undefined): CheckRequestResult {
  const method = String(req?.method ?? "GET").toUpperCase();
  if (!NET_LIMITS.methods.includes(method)) return { ok: false, reason: `method ${method} is not allowed (GET, HEAD or POST)` };
  const headers: Record<string, string> = {};
  const given = req?.headers;
  if (given !== undefined && given !== null) {
    if (typeof given !== "object" || Array.isArray(given)) return { ok: false, reason: "headers must be an object" };
    for (const [k, v] of Object.entries(given)) {
      const name = String(k).toLowerCase();
      if (!NET_LIMITS.headers.includes(name)) return { ok: false, reason: `header ${k} is not allowed (only Accept and Content-Type)` };
      const value = String(v);
      if (value.length > NET_LIMITS.maxHeaderValue || /[\r\n\0]/.test(value)) return { ok: false, reason: `header ${k} is not a valid value` };
      headers[name] = value;
    }
  }
  let body: string | null = null;
  if (req?.body !== undefined && req?.body !== null) {
    if (typeof req.body !== "string") return { ok: false, reason: "a body must be a string (use JSON.stringify)" };
    if (method !== "POST") return { ok: false, reason: `a ${method} request cannot carry a body` };
    if (utf8Length(req.body) > NET_LIMITS.maxRequestBytes) return { ok: false, reason: "the body is larger than 1 MB" };
    body = req.body;
  }
  return { ok: true, method, headers, body };
}

export function utf8Length(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) { n += 4; i++; }
    else n += 3;
  }
  return n;
}
