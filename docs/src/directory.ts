// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The host directory seam for @mention (`docs/175` §7, `docs/109` HF-361).
//
// THE RULE. The editor never enumerates people. It asks the host one bounded
// question — "who matches what the reader typed after `@`" — and shows the
// answer. With no host directory there is no picker, no fetch and no message:
// `@Ada` is just text.
//
// The named pattern is TYPEAHEAD OVER A REMOTE INDEX: query-driven, bounded,
// cancellable, never enumerated. Contrast ONLYOFFICE's `onRequestUsers`, which
// asks the host for its whole list and filters it on the client (`docs/175` §9).
//
// Two transports, one schema (ADR-036):
//   * in-process — `window.misty-docs.directory = { search, notify }` (and the
//     `<misty-docs-editor>` element's `directory` property, which it relays);
//   * postMessage — with `?directory=1`, `search` is the `directory-query`
//     event answered by the `directory.answer` request, and `notify` is the
//     `mention` event answered by `mention.answer`, correlated by `qid`.
//
// What is sent is the query and nothing else: no document text, no title,
// nothing about other participants. Nothing is cached past the open picker.
//
// Complexity: O(limit) per answer; nothing here reads the document.

/** The most answers the editor reads for one query (`docs/175` §7.2). */
export const DIRECTORY_LIMIT = 20;
/** Typing settles this long before a query goes out. */
export const DIRECTORY_DEBOUNCE_MS = 150;
/** How long a `postMessage` host has to answer before the editor stops waiting. */
export const DIRECTORY_TIMEOUT_MS = 5000;
/** The URL flag a `postMessage` host (or the element) sets to say it serves a directory. */
export const DIRECTORY_PARAM = "directory";
/** The longest mention excerpt sent with a notice, in characters. */
export const EXCERPT_CHARS = 280;
/** Bounds one entry must keep, the identity's (`docs/175` §4.4). */
export const ENTRY_BOUNDS = Object.freeze({ idBytes: 128, nameBytes: 255, linkBytes: 2048, avatarUrlBytes: 1024, initialsChars: 8 });
/** What a `notify` may answer. */
export const MENTION_STATUSES: readonly string[] = Object.freeze(["notified", "needs-access", "declined"]);

export interface DirectoryEntry {
  id: string;
  name: string;
  initials?: string;
  link?: string;
  avatar?: { url: string };
}

export interface DirectoryAnswer {
  readonly people: readonly DirectoryEntry[];
  readonly more: boolean;
  readonly dropped: number;
}

export interface DirectorySearchOptions {
  limit?: number;
  signal?: AbortSignal;
}

export interface LocalDirectory {
  search(query: string, options: { limit: number; signal?: AbortSignal }): unknown;
  notify?(notice: unknown): unknown;
}

export interface PlacedMention {
  start: number;
  end: number;
  link: string | null;
  id: string;
}

export interface DirectoryChannelIo {
  emit: (name: string, detail: object) => void;
  remote?: boolean;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
  timeoutMs?: number;
}

const bytes = (value: string) => new TextEncoder().encode(value).length;

function linkAllowed(link: unknown): link is string {
  if (typeof link !== "string" || !link) return false;
  if (bytes(link) > ENTRY_BOUNDS.linkBytes || /\s/u.test(link)) return false;
  return link.startsWith("mailto:") || link.startsWith("https://");
}

function avatarAllowed(url: unknown): url is string {
  if (typeof url !== "string" || !url || bytes(url) > ENTRY_BOUNDS.avatarUrlBytes) return false;
  if (url.startsWith("https://")) {
    const authority = url.slice(8).split(/[/?#]/u)[0];
    return Boolean(authority) && !authority.includes("@");
  }
  return /^data:image\/(png|jpeg|webp)[;,]/u.test(url);
}

/** One directory entry, checked: `{id, name, initials?, avatar?, link?}` back,
 *  or null for an entry outside its bounds. Unknown fields are dropped. */
export function checkEntry(raw: unknown): Readonly<DirectoryEntry> | null {
  if (!raw || typeof raw !== "object") return null;
  const fields = raw as Record<string, unknown>;
  const id = typeof fields.id === "string" ? fields.id : "";
  const name = typeof fields.name === "string" ? fields.name.trim() : "";
  if (!id || bytes(id) > ENTRY_BOUNDS.idBytes || !name || bytes(name) > ENTRY_BOUNDS.nameBytes) return null;
  const entry: DirectoryEntry = { id, name };
  if (fields.initials != null) {
    const initials = String(fields.initials).trim();
    if (!initials || [...initials].length > ENTRY_BOUNDS.initialsChars) return null;
    entry.initials = initials;
  }
  if (fields.link != null) {
    if (!linkAllowed(fields.link)) return null;
    entry.link = fields.link;
  }
  if (fields.avatar != null) {
    const avatarUrl = (fields.avatar as { url?: unknown } | null)?.url;
    if (!avatarAllowed(avatarUrl)) return null;
    entry.avatar = { url: avatarUrl };
  }
  return Object.freeze(entry);
}

/** A host's answer, bounded: at most `limit` entries, each in bounds. What was
 *  dropped is COUNTED and returned so the caller reports it — over-limit
 *  results and out-of-bounds entries are never trimmed silently. */
export function checkAnswer(raw: unknown, limit: number = DIRECTORY_LIMIT): DirectoryAnswer {
  const answer = raw as { people?: unknown; more?: unknown } | null | undefined;
  const list: unknown[] = Array.isArray(answer?.people) ? answer.people : [];
  const people: Readonly<DirectoryEntry>[] = [];
  let dropped = 0;
  for (const candidate of list) {
    if (people.length >= limit) { dropped += 1; continue; }
    const entry = checkEntry(candidate);
    if (entry) people.push(entry); else dropped += 1;
  }
  return Object.freeze({ people: Object.freeze(people), more: Boolean(answer?.more) || dropped > 0, dropped });
}

/** The query the text before the caret is asking, or null when there is none.
 *
 *  A query is `@` at the start of the text or after whitespace, then at least ONE
 *  character that is not whitespace or `@`: a bare `@` sends nothing, so the
 *  host is never asked for "everyone". Returns `{start, query}`, where `start`
 *  is the `@`'s offset in UTF-16 units (what `selectionStart` measures). */
export function mentionQuery(text: string | null | undefined, caret: number | null | undefined): { start: number; query: string } | null {
  const before = String(text ?? "").slice(0, Math.max(0, caret ?? 0));
  const match = /(^|\s)@([^\s@]{1,64})$/u.exec(before);
  if (!match) return null;
  return { start: before.length - match[2].length - 1, query: match[2] };
}

/** Where each picked mention sits in `text` when the comment is posted.
 *
 *  Picked mentions are remembered by how they read (`@Name`), not by an offset,
 *  because the reader keeps typing after picking one. Each is found left to
 *  right, never overlapping the one before, so two mentions of one person are
 *  two spans and a label the reader has since deleted is simply not a mention.
 *  Offsets are UTF-16 units, which is what the engine's `addCommentMentioning`
 *  takes. O(text × mentions). */
export function placeMentions(text: string, picked: readonly { name: string; link?: string | null; id: string }[]): PlacedMention[] {
  const out: PlacedMention[] = [];
  let from = 0;
  for (const pick of picked) {
    const spelled = `@${pick.name}`;
    const at = text.indexOf(spelled, from);
    if (at < 0) continue;
    out.push({ start: at, end: at + spelled.length, link: pick.link ?? null, id: pick.id });
    from = at + spelled.length;
  }
  return out;
}

/** A notice's excerpt: the comment's text, at most `EXCERPT_CHARS` characters. */
export function excerptOf(text: string | null | undefined): string {
  const chars = [...String(text ?? "")];
  return chars.length <= EXCERPT_CHARS ? chars.join("") : `${chars.slice(0, EXCERPT_CHARS - 1).join("")}…`;
}

/**
 * The editor's side of the seam: one object the chrome asks, whichever
 * transport the host chose.
 *
 * @param {object} io
 * @param {(name: string, detail: object) => void} io.emit the session's event emitter.
 * @param {boolean} [io.remote] whether a `postMessage` host serves the directory.
 * @param {(fn: () => void, ms: number) => unknown} [io.setTimer]
 * @param {(handle: unknown) => void} [io.clearTimer]
 */
export function createDirectoryChannel({
  emit,
  remote = false,
  setTimer = setTimeout,
  clearTimer = (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  timeoutMs = DIRECTORY_TIMEOUT_MS,
}: DirectoryChannelIo) {
  let local: LocalDirectory | null = null;
  let counter = 0;
  /** qid -> {resolve, timer}. Bounded by the picker: one query in flight per keystroke, each aborted by the next. */
  const waiting = new Map<string, { resolve: (value: unknown) => void; timer: unknown }>();

  function ask(event: string, detail: object, signal?: AbortSignal): Promise<unknown> {
    const qid = `${event}:${(counter += 1)}`;
    return new Promise((resolve, reject) => {
      const timer = setTimer(() => { waiting.delete(qid); reject(new Error("timeout")); }, timeoutMs);
      waiting.set(qid, { resolve, timer });
      signal?.addEventListener?.("abort", () => {
        if (!waiting.delete(qid)) return;
        clearTimer(timer);
        reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
      }, { once: true });
      emit(event, { qid, ...detail });
    });
  }

  function settle(qid: unknown, value: unknown) {
    const waiter = waiting.get(String(qid ?? ""));
    if (!waiter) return false;
    waiting.delete(String(qid));
    clearTimer(waiter.timer);
    waiter.resolve(value);
    return true;
  }

  return {
    /** Whether a host serves a directory at all. False means: no picker. */
    available: () => Boolean(local) || remote,
    /** The in-process directory (`window.misty-docs.directory = {...}`). */
    get directory(): LocalDirectory | null { return local; },
    set directory(value: LocalDirectory | null | undefined) {
      local = value && typeof value.search === "function" ? value : null;
    },
    /** Who matches `query`. Resolves to a checked answer; rejects on abort. */
    async search(query: string, { limit = DIRECTORY_LIMIT, signal }: DirectorySearchOptions = {}): Promise<DirectoryAnswer> {
      const bounded = Math.min(DIRECTORY_LIMIT, Math.max(1, Number(limit) || DIRECTORY_LIMIT));
      if (local) return checkAnswer(await local.search(String(query), { limit: bounded, signal }), bounded);
      if (!remote) return checkAnswer(null, bounded);
      return checkAnswer(await ask("directory-query", { query: String(query), limit: bounded }, signal), bounded);
    },
    /** Tells the host who was mentioned. Resolves to one of `MENTION_STATUSES`, or
     *  `null` when the host offers no notifier (the mention is then text only). */
    async notify(notice: object): Promise<string | null> {
      if (local) {
        if (typeof local.notify !== "function") return null;
        const answer = (await local.notify(notice)) as { status?: unknown } | null | undefined;
        return typeof answer?.status === "string" && MENTION_STATUSES.includes(answer.status) ? answer.status : "declined";
      }
      if (!remote) return null;
      const answer = (await ask("mention", notice)) as { status?: unknown } | null | undefined;
      return typeof answer?.status === "string" && MENTION_STATUSES.includes(answer.status) ? answer.status : "declined";
    },
    /** The `directory.answer` request: `{qid, people, more}`. */
    answerDirectory(message: { qid?: unknown; people?: unknown; more?: unknown } | null | undefined) {
      return settle(message?.qid, { people: message?.people, more: message?.more });
    },
    /** The `mention.answer` request: `{qid, status}`. */
    answerMention(message: { qid?: unknown; status?: unknown } | null | undefined) {
      return settle(message?.qid, { status: message?.status });
    },
  };
}
