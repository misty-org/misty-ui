// SPDX-License-Identifier: Apache-2.0

import { MacroError } from "./macro.api";

export interface NetStubRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | { notString: true } | null;
}

export interface NetStubFetchInit {
  method?: unknown;
  headers?: Record<string, unknown> | null;
  body?: unknown;
}

export interface NetStubResponse {
  readonly status: number;
  readonly ok: boolean;
  readonly text: () => Promise<string>;
  readonly json: () => Promise<unknown>;
}

export type NetStubFetch = (input: unknown, init?: NetStubFetchInit | null) => Promise<NetStubResponse>;

export interface NetworkStubFactory {
  (asker: unknown): NetStubFetch;
  pending: () => number;
  idle: () => Promise<void>;
}

interface NetReplyMessage {
  type: "net-reply";
  id: number;
  ok?: boolean;
  status?: unknown;
  text?: unknown;
  error?: { name?: unknown; message?: unknown } | null;
}

function isNetReply(data: unknown): data is NetReplyMessage {
  return data !== null && typeof data === "object" && (data as { type?: unknown }).type === "net-reply";
}

export function networkStubs(
  post: (message: unknown) => void,
  listen: (type: "message", listener: (ev: MessageEvent) => void) => void,
): NetworkStubFactory {
  const waiting = new Map<number, { resolve: (value: NetStubResponse) => void; reject: (reason: unknown) => void }>();
  let next = 1;
  let quiet: Array<() => void> = [];
  listen("message", (ev) => {
    const m: unknown = ev.data;
    if (!isNetReply(m)) return;
    const w = waiting.get(m.id);
    if (!w) return;
    waiting.delete(m.id);
    if (m.ok) w.resolve(response(m.status, m.text));
    else w.reject(new MacroError(String(m.error?.name || "NetworkError"), String(m.error?.message || "the request failed")));
    if (waiting.size === 0) {
      const q = quiet;
      quiet = [];
      for (const r of q) r();
    }
  });
  stubFor.pending = (): number => waiting.size;
  stubFor.idle = (): Promise<void> => (waiting.size === 0 ? Promise.resolve() : new Promise((r) => quiet.push(r)));
  return stubFor;
  function stubFor(asker: unknown): NetStubFetch {
    const who = String(asker ?? "");
    return function fetch(input: unknown, init?: NetStubFetchInit | null): Promise<NetStubResponse> {
      let request: NetStubRequest;
      try {
        const o: NetStubFetchInit = init ?? {};
        const headers: Record<string, string> = {};
        if (o.headers !== undefined && o.headers !== null) {
          const rawHeaders = o.headers as Record<string, unknown>;
          for (const k of Object.keys(rawHeaders)) headers[String(k)] = String(rawHeaders[k]);
        }
        request = {
          url: String(input),
          method: o.method === undefined ? "GET" : String(o.method),
          headers,
          body: o.body === undefined || o.body === null ? null : typeof o.body === "string" ? o.body : { notString: true },
        };
      } catch (err) {
        const msg = err && typeof err === "object" && "message" in err ? (err as { message: unknown }).message : err;
        return Promise.reject(new MacroError("NetworkBlocked", `the request could not be read: ${msg}`));
      }
      const id = next++;
      return new Promise((resolve, reject) => {
        waiting.set(id, { resolve, reject });
        post({ type: "net", id, asker: who, request });
      });
    };
  }
}

function response(status: unknown, text: unknown): NetStubResponse {
  const body = String(text ?? "");
  const s = Number(status) | 0;
  return Object.freeze({
    status: s,
    ok: s >= 200 && s <= 299,
    text: () => Promise.resolve(body),
    json: () => {
      try { return Promise.resolve(JSON.parse(body) as unknown); } catch (err) { return Promise.reject(err); }
    },
  });
}
