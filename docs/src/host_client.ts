// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The `postMessage` transport, HOST side.
//
// `docs/126` phase 2. This is what a host across an iframe boundary holds, and
// its whole point is that it looks like the in-process session: the same four
// verbs, the same result shape, the same event names. Both come from
// `host_contract.mjs`, and the verbs are GENERATED from `PROTOCOL.requests`
// rather than written out, so a host cannot be handed a client that is missing
// something the editor serves.
//
// WHAT THIS ADDS OVER ONLYOFFICE'S HOST API, which is the same shape done without
// it: their `DocsAPI.DocEditor` sends `{command, data}` into the frame
// (`reference/web-apps/apps/api/documents/api.js:649-651`) and receives
// `{event, frameEditorId, data}` back (`:470-500`), with no correlation id
// anywhere. A command is therefore fire-and-forget: a host asks for something and
// finds out whether it happened by observing the document. `rid` here is what
// turns a command into a call with a RESULT — and a result that can carry a
// refusal, which is the property `docs/126` phase 2 turns on.
//
// The target origin is always explicit. `postMessage(msg, "*")` appears nowhere;
// a guard asserts that for this file and for the bridge.
//
// No English, and no DOM beyond the frame the host hands in.
import { HOST_EVENT_NAMES, PROTOCOL, isEditorEnvelope } from "./host_contract";
import type { EditorEnvelope } from "./host_contract";
import type { HostEvent, HostEventListener } from "./host_session";

export interface HostClientIo {
  frame: HTMLIFrameElement | Window | null | undefined;
  editorOrigin: string;
  view?: Pick<Window, "addEventListener" | "removeEventListener">;
  timeout?: number;
}

export interface DirectoryAnswer {
  people?: unknown[];
  more?: unknown;
}

export interface HostDirectory {
  search(query: unknown, options: { limit: unknown; signal: AbortSignal }): Promise<DirectoryAnswer | null | undefined> | DirectoryAnswer | null | undefined;
  notify?(notice: unknown): Promise<{ status?: string } | null | undefined> | { status?: string } | null | undefined;
}

export interface HostClient {
  on(name: string, listener: HostEventListener): () => void;
  off(name: string, listener: HostEventListener): void;
  dispose(): void;
  inFlight: () => number;
  describe: () => Promise<unknown>;
  execute: (id: unknown, args?: unknown) => Promise<unknown>;
  query: (id: unknown) => Promise<unknown>;
  ping: () => Promise<unknown>;
  identify: (identity: unknown) => Promise<unknown>;
  "directory.answer": (qid: unknown, people: unknown, more?: boolean) => Promise<unknown>;
  "mention.answer": (qid: unknown, status: unknown) => Promise<unknown>;
  serveDirectory: (directory: HostDirectory) => () => void;
}

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason: Error) => void;
  type: string;
  id: unknown;
  timer: ReturnType<typeof setTimeout>;
}

/** How long a request waits before it is abandoned, in milliseconds.
 *
 *  Generous, because the frame may still be booting a WebAssembly instance when
 *  the first `describe` goes out, and a host racing the editor's boot is the
 *  normal case rather than an error. Short enough that a wrong origin or a
 *  missing bridge is a failed promise rather than a hang — a host that waits
 *  forever has no way to tell a slow editor from a broken embed. */
export const DEFAULT_TIMEOUT_MS = 20_000;

/**
 * Creates a client for an embedded editor.
 *
 * @param {object} io
 * @param {HTMLIFrameElement|Window} io.frame the editor's frame, or its window.
 * @param {string} io.editorOrigin the origin to post to. REQUIRED: there is no
 *   default, because the only default that would always work is `"*"`, and that
 *   is the decision this contract refuses to make on a host's behalf. A host that
 *   mounted a same-origin embed passes `location.origin`.
 * @param {Window} [io.view] the host's own window, for the `message` listener.
 * @param {number} [io.timeout]
 */
export function createHostClient({ frame, editorOrigin, view = globalThis, timeout = DEFAULT_TIMEOUT_MS }: HostClientIo): HostClient {
  if (typeof editorOrigin !== "string" || !editorOrigin || editorOrigin === "*") {
    // Loud, and at construction rather than on the first silent non-answer: a
    // host that passes no origin has not made the decision, and guessing one for
    // them is how document content ends up posted to a wildcard.
    throw new TypeError("createHostClient needs an explicit editorOrigin — never \"*\"");
  }
  /** rid -> {resolve, reject, type, id, timer}. */
  const pending = new Map<string, PendingRequest>();
  /** event name -> listeners. */
  const listeners = new Map<string, Set<HostEventListener>>(HOST_EVENT_NAMES.map((name) => [name, new Set<HostEventListener>()]));
  let counter = 0;

  /** The editor's window, resolved late: a frame's `contentWindow` is null until
   *  it is in the document, and a host may build the client first. */
  function target(): Window | null {
    return (frame as HTMLIFrameElement | null | undefined)?.contentWindow ?? (frame as Window | null | undefined) ?? null;
  }

  function settle(rid: string | undefined, message: EditorEnvelope) {
    const waiter = pending.get(rid as string);
    if (!waiter) return;
    pending.delete(rid as string);
    clearTimeout(waiter.timer);
    if (waiter.type === "execute" || waiter.type === "identify") {
      // `execute` and `identify` resolve whatever came back, refusal included:
      // "a refused command must say so in its RESULT" means a host branches on
      // the value, never on a rejection.
      const { [PROTOCOL.marker]: _marker, kind: _kind, rid: _rid, ...result } = message;
      waiter.resolve(Object.freeze(result));
      return;
    }
    if (message.ok === false) {
      waiter.reject(new Error(message.refusal?.message || message.refusal?.code || "refused"));
      return;
    }
    waiter.resolve(message.value);
  }

  function onMessage(event: MessageEvent) {
    // The host's half of the origin contract: only the editor's origin may
    // resolve this host's requests or deliver it events.
    if (event.origin !== editorOrigin) return;
    const message: unknown = event.data;
    if (!isEditorEnvelope(message)) return;
    if (message.kind === "result") {
      settle(message.rid, message);
      return;
    }
    for (const listener of listeners.get(message.event as string) ?? []) {
      try {
        listener(Object.freeze({ event: message.event as string, detail: message.detail }));
      } catch (err) {
        console.warn(`misty-docs: a ${message.event} listener threw`, err);
      }
    }
  }

  view.addEventListener("message", onMessage);

  /** Sends one request and waits for the result with that `rid`. */
  function send(type: string, body: Record<string, unknown> = {}): Promise<unknown> {
    const rid = `${type}:${(counter += 1)}`;
    const envelope = { [PROTOCOL.marker]: PROTOCOL.version, kind: "request", rid, type, ...body };
    return new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(rid);
        if (type === "execute" || type === "identify") {
          const command = type === "identify" ? "identify" : (body.id ?? null);
          resolve(
            Object.freeze({
              ok: false,
              command,
              revision: null,
              refusal: Object.freeze({
                code: "timeout",
                command,
                requires: null,
                message: "",
              }),
            }),
          );
        } else {
          reject(new Error(`misty-docs: ${type} timed out after ${timeout}ms`));
        }
      }, timeout);
      pending.set(rid, { resolve, reject, type, id: body.id ?? null, timer });
      const window_ = target();
      if (!window_) {
        clearTimeout(timer);
        pending.delete(rid);
        reject(new Error("misty-docs: the editor frame has no window yet"));
        return;
      }
      window_.postMessage(envelope, editorOrigin);
    });
  }

  /** The verbs, generated from the schema. A host gets `client.execute(...)`,
   *  `client.query(...)`, `client.describe()`, `client.ping()` and
   *  `client.identify(identity)` because those are the verbs the schema declares
   *  — not because the methods were typed out here. */
  const client = {
    /** Subscribes to one of the contract's events; returns an unsubscribe. */
    on(name: string, listener: HostEventListener) {
      const set = listeners.get(name);
      if (!set || typeof listener !== "function") return () => {};
      set.add(listener);
      return () => set.delete(listener);
    },
    off(name: string, listener: HostEventListener) {
      listeners.get(name)?.delete(listener);
    },
    /** Stops listening and fails every request still in flight, so a host that
     *  tears down an embed does not leave awaited promises hanging forever. */
    dispose() {
      view.removeEventListener("message", onMessage);
      for (const [rid, waiter] of pending) {
        clearTimeout(waiter.timer);
        pending.delete(rid);
        waiter.reject(new Error("misty-docs: the client was disposed"));
      }
      for (const set of listeners.values()) set.clear();
    },
    /** How many requests are awaiting a result. For tests and for a host that
     *  wants to know whether the editor has gone quiet. */
    inFlight: () => pending.size,
  } as HostClient;
  const verbs = client as unknown as Record<string, unknown>;
  for (const type of PROTOCOL.requests) {
    verbs[type] =
      type === "execute"
        ? (id: unknown, args: unknown = []) => send("execute", { id, args })
        : type === "query"
          ? (id: unknown) => send("query", { id })
          : type === "identify"
            ? (identity: unknown) => send("identify", { identity })
            : type === "directory.answer"
              ? (qid: unknown, people: unknown, more = false) => send(type, { qid, people, more })
              : type === "mention.answer"
                ? (qid: unknown, status: unknown) => send(type, { qid, status })
                : () => send(type);
  }
  /** Serves a host directory (`docs/175` §7.2) over this client: answers every
   *  `directory-query` with `directory.search` and every `mention` with
   *  `directory.notify`. What the `<misty-docs-editor>` element does with its
   *  `directory` property, and what a raw `postMessage` host can call too.
   *  Each query aborts the one before it, as the editor's own picker does.
   *  Returns a function that stops serving. */
  client.serveDirectory = (directory: HostDirectory) => {
    let current: AbortController | null = null;
    const offQuery = client.on("directory-query", async ({ detail: raw }: HostEvent) => {
      const detail = raw as { qid?: unknown; query?: unknown; limit?: unknown };
      current?.abort();
      const controller = new AbortController();
      current = controller;
      let answer: DirectoryAnswer = { people: [], more: false };
      try {
        answer = (await directory.search(detail.query, { limit: detail.limit, signal: controller.signal })) ?? answer;
      } catch {
        if (controller.signal.aborted) return;
      }
      void client["directory.answer"](detail.qid, answer.people ?? [], Boolean(answer.more)).catch(() => {});
    });
    const offMention = client.on("mention", async ({ detail: raw }: HostEvent) => {
      const detail = raw as { qid?: unknown };
      let status: unknown = "declined";
      try {
        if (typeof directory.notify === "function") status = (await directory.notify(raw))?.status ?? "declined";
      } catch {
        status = "declined";
      }
      void client["mention.answer"](detail.qid, status).catch(() => {});
    });
    return () => { current?.abort(); offQuery(); offMention(); };
  };
  return client;
}
