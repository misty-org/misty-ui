// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The browser half of collaboration: a socket, and the protocol over it.
//
// Copied from Misty Sheets's `webapp/collab.js` at `b23c67c` (webapp/README.md) and
// changed only where slides need it (`COL-04`):
// - The engine runs in a worker here, so every engine call is asynchronous;
//   messages are handled one at a time, in arrival order, through `serial`.
// - A join carries the deck as `seed` (base64) for a room nobody is in yet, and
//   every welcome hands back the room's seed and its log, which the engine opens
//   and replays, so all copies start from the same reading of the same bytes.
// - No resume (`COL-05`): a dropped connection joins again from the room's seed
//   and log, and an edit that was never acknowledged is reported as lost, as
//   Misty Sheets's first join path does.
// - No redirect between nodes, no recalculation budget: there is one server and no
//   formula.
//
// Everything under this file is Rust — the transform, the client session, the
// wire format, the server. This carries messages between them, and owns exactly
// what the engine deliberately does not: the socket, the reconnect, the backoff.

/// How long to wait before the first reconnect, and the ceiling it doubles to.
const RETRY_FLOOR_MS = 250;
const RETRY_CEILING_MS = 15_000;

/// How often to send an application heartbeat: presence expires on silence, and a
/// participant reading rather than typing is still present.
const HEARTBEAT_MS = 10_000;

/// How often to ask the server whether this connection is still alive, and how
/// long to wait for the answer: the only way to notice a half-open socket.
const PING_MS = 15_000;
const PONG_DEADLINE_MS = 10_000;

/// How long local edits accumulate before being sent. Not zero: a submission per
/// keystroke is a submission per keystroke for everyone else to apply.
const FLUSH_MS = 120;

export interface CollabEngine {
  call(fn: string, ...args: unknown[]): Promise<unknown>;
  load(bytes: Uint8Array): Promise<void>;
}

export type CollabStatusState =
  | "connecting"
  | "live"
  | "reconnecting"
  | "desynced"
  | "lost"
  | "refused"
  | "stopped"
  | "stale";

export interface CollabStatusEvent {
  state: CollabStatusState;
  detail?: string | number;
}

export type CollabDocumentEvent =
  | { reason: "joined"; client: number; colour: string; revision: number }
  | { reason: "remote"; revision: number; touched: number[] };

export type CollabPresenceEvent =
  | { kind: "here"; [key: string]: unknown }
  | { kind: "gone"; client: number };

export interface CollabCaret {
  node: number;
  offset: number;
  anchor: number;
}

export interface CollabOptions {
  url: string;
  room: string;
  name: string;
  seed: () => Promise<Uint8Array | null> | Uint8Array | null;
  engine: CollabEngine;
  onStatus: (event: CollabStatusEvent) => void;
  onDocument: (event: CollabDocumentEvent) => void;
  onPresence: (event: CollabPresenceEvent) => void;
}

export interface CollabSession {
  present(slide: number, shapes: number[], caret?: CollabCaret | null): Promise<void>;
  close(): void;
  flush(): void;
}

type ServerMessage =
  | { type: "welcome"; protocol: number; snapshot: string; ops: unknown[]; client: number; colour: string; revision: number }
  | { type: "pong"; nonce: number }
  | { type: "ack"; through: number; revision: number }
  | { type: "apply"; ops: unknown[]; revision: number }
  | { type: "presence"; [key: string]: unknown }
  | { type: "departed"; client: number }
  | { type: "refused"; reason: string }
  | { type: "stopped"; reason: string }
  | { type: string };

function isServerMessage(v: unknown): v is ServerMessage {
  return typeof v === "object" && v !== null && "type" in v && typeof (v as { type: unknown }).type === "string";
}

function errorMessage(err: unknown): string {
  if (err && typeof err === "object" && "message" in err && typeof (err as { message: unknown }).message === "string") {
    return (err as { message: string }).message;
  }
  return String(err);
}

/// Bytes to base64, in slices, since a deck is too large for one `fromCharCode`.
export function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(s);
}

function fromBase64(text: string): Uint8Array {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/// Join a collaborative session.
///
/// `engine` is `{ call(fn, ...args), load(bytes) }` over the worker. `seed` is a
/// function giving the deck's bytes, asked for only when this participant may be
/// the room's first. `onStatus`, `onDocument` and `onPresence` are how the host
/// learns what happened; none is optional, because a caller that ignores a status
/// is a caller that shows a stale document forever.
export function collaborate({ url, room, name, seed, engine, onStatus, onDocument, onPresence }: CollabOptions): CollabSession {
  let socket: WebSocket | null = null;
  let closed = false;
  let retryMs = RETRY_FLOOR_MS;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let flusher: ReturnType<typeof setInterval> | null = null;
  let pinger: ReturnType<typeof setInterval> | null = null;
  let joined = false;
  let everJoined = false;
  let generation = 0;
  let nonce = 0;
  let awaiting: { nonce: number; sentAt: number } | null = null;
  let flushing = false;
  let queue: Promise<void> = Promise.resolve();

  const status = (state: CollabStatusState, detail?: string | number): void => onStatus({ state, detail });
  const serial = (fn: () => Promise<void>): Promise<void> => { queue = queue.then(fn, fn); return queue; };

  async function open(): Promise<void> {
    if (closed) return;
    const mine = ++generation;
    const current = (): boolean => mine === generation;
    const target = new URL(url);
    target.searchParams.set("room", room);
    socket = new WebSocket(target);

    socket.onopen = async () => {
      status("connecting");
      const protocol = await engine.call("protocol_version");
      // The deck goes along in case the room is new (or ended while this one was
      // away); the server ignores it otherwise.
      const bytes = await seed();
      send({ type: "join", protocol, name, seed: bytes ? toBase64(bytes) : null });
    };

    socket.onmessage = (event: MessageEvent) => {
      let message: unknown;
      try {
        message = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (!isServerMessage(message)) return;
      const parsed = message;
      serial(async () => {
        if (!current()) return;
        try {
          await receive(parsed);
        } catch (err) {
          // An arrival that does not apply: this copy no longer agrees, so it joins
          // again from the room's seed and log.
          status("desynced", errorMessage(err));
          rejoin();
        }
      });
    };

    socket.onclose = () => {
      if (!current()) return;
      stopTimers();
      joined = false;
      if (closed) return;
      const wait = Math.random() * retryMs;
      retryMs = Math.min(retryMs * 2, RETRY_CEILING_MS);
      status("reconnecting", Math.round(wait));
      setTimeout(open, wait);
    };

    socket.onerror = () => {};
  }

  async function receive(message: ServerMessage): Promise<void> {
    switch (message.type) {
      case "welcome": {
        const m = message as Extract<ServerMessage, { type: "welcome" }>;
        if (m.protocol !== (await engine.call("protocol_version"))) {
          status("stopped", "protocolVersion");
          close();
          break;
        }
        const losing = everJoined && Boolean(await engine.call("collab_unacknowledged"));
        // Every participant, the first included, starts from the room's own bytes.
        await engine.load(fromBase64(m.snapshot));
        await engine.call("collab_replay", JSON.stringify(m.ops));
        await engine.call("collab_begin", m.client, m.revision);
        joined = true;
        everJoined = true;
        retryMs = RETRY_FLOOR_MS;
        if (losing) status("lost", "unsentEdits");
        onDocument({ reason: "joined", client: m.client, colour: m.colour, revision: m.revision });
        if (!losing) status("live");
        startTimers();
        break;
      }
      case "pong": {
        const m = message as Extract<ServerMessage, { type: "pong" }>;
        if (awaiting?.nonce === m.nonce) awaiting = null;
        break;
      }
      case "ack": {
        const m = message as Extract<ServerMessage, { type: "ack" }>;
        await engine.call("collab_acknowledge", m.through, m.revision);
        break;
      }
      case "apply": {
        const m = message as Extract<ServerMessage, { type: "apply" }>;
        const touched = (await engine.call("collab_receive", JSON.stringify(m.ops), m.revision)) as number[];
        onDocument({ reason: "remote", revision: m.revision, touched });
        break;
      }
      case "presence":
        onPresence({ kind: "here", ...message });
        break;
      case "departed": {
        const m = message as Extract<ServerMessage, { type: "departed" }>;
        onPresence({ kind: "gone", client: m.client });
        break;
      }
      case "refused": {
        const m = message as Extract<ServerMessage, { type: "refused" }>;
        status("refused", m.reason);
        break;
      }
      case "stopped": {
        const m = message as Extract<ServerMessage, { type: "stopped" }>;
        status("stopped", m.reason);
        close();
        break;
      }
      default:
        break;
    }
  }

  function startTimers(): void {
    stopTimers();
    heartbeat = setInterval(() => send({ type: "heartbeat" }), HEARTBEAT_MS);
    flusher = setInterval(flush, FLUSH_MS);
    pinger = setInterval(ping, PING_MS);
  }

  function stopTimers(): void {
    if (heartbeat !== null) clearInterval(heartbeat);
    if (flusher !== null) clearInterval(flusher);
    if (pinger !== null) clearInterval(pinger);
    heartbeat = flusher = pinger = null;
    awaiting = null;
  }

  function ping(): void {
    if (socket?.readyState !== WebSocket.OPEN) return;
    if (awaiting && Date.now() - awaiting.sentAt > PONG_DEADLINE_MS) {
      status("stale");
      awaiting = null;
      socket.close();
      return;
    }
    if (awaiting) return;
    nonce += 1;
    awaiting = { nonce, sentAt: Date.now() };
    send({ type: "ping", nonce });
  }

  /// Send what has been edited since the last flush. Ordered with arrivals, so an
  /// arrival is never rebased over half a flush.
  function flush(): void {
    if (!joined || flushing || socket?.readyState !== WebSocket.OPEN) return;
    flushing = true;
    serial(async () => {
      try {
        const submission = await engine.call("collab_flush");
        if (typeof submission === "string" && submission && socket?.readyState === WebSocket.OPEN) socket.send(submission);
      } catch (err) {
        status("refused", errorMessage(err));
      } finally {
        flushing = false;
      }
    });
  }

  function send(message: Record<string, unknown>): void {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  }

  /// Say where this participant is: the slide, the selected shapes, the caret.
  async function present(slide: number, shapes: number[], caret?: CollabCaret | null): Promise<void> {
    if (!joined || socket?.readyState !== WebSocket.OPEN) return;
    const c = caret || { node: 0, offset: 0, anchor: 0 };
    const text = await engine.call("collab_presence", slide, shapes, c.node, c.offset, c.anchor);
    if (typeof text === "string" && socket?.readyState === WebSocket.OPEN) socket.send(text);
  }

  function close(): void {
    closed = true;
    stopTimers();
    send({ type: "leave" });
    engine.call("collab_end").catch(() => {});
    socket?.close();
    socket = null;
  }

  function rejoin(): void {
    if (closed) return;
    joined = false;
    stopTimers();
    socket?.close();
  }

  open();
  return { present, close, flush };
}
