// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The @mention picker in a comment or reply composer (`docs/175` §7, `docs/109`
// HF-361) — Word's and Google Docs' people picker, over the HOST's directory.
//
// What it does, in the order a reader meets it:
//   * typing `@` and at least one more character after a space (or at the start)
//     asks the host who matches, after typing has settled for 150 ms; each
//     keystroke aborts the question before it, so a slow directory never paints
//     a stale list over a newer one;
//   * the answer is a listbox under the composer: ArrowUp/ArrowDown move, Enter
//     or Tab picks, Escape closes it (and only it — the composer stays open);
//   * picking replaces `@query` with `@Name ` and remembers the person, so the
//     posted comment links that span to their entry (`placeMentions`).
//
// With no host directory this attaches nothing at all: no listener, no element,
// and `@` is text. Avatars are not drawn here: a directory picture is a fetch the
// mount has not been asked to consent to in this surface, so the chip is initials.
//
// Complexity: O(limit) per answer, O(text) per keystroke for the query match.
import {
  DIRECTORY_DEBOUNCE_MS,
  DIRECTORY_LIMIT,
  mentionQuery,
  placeMentions,
} from "./directory";
import { defineLocal, defineSlice, type DocsScope } from "./scope";

export type MentionTranslate = (key: string, params?: Record<string, unknown>) => string;

export interface MentionPerson {
  readonly id: string;
  readonly name: string;
  readonly initials?: string;
  readonly link?: string | null;
  readonly avatar?: { readonly url: string };
}

export interface MentionAnswer {
  readonly people: readonly MentionPerson[];
  readonly more: boolean;
  readonly dropped: number;
}

export interface MentionPickerSeam {
  available?: () => boolean;
  search(query: string, options: { limit: number; signal: AbortSignal }): Promise<MentionAnswer>;
  dropped?: (count: number) => void;
}

export interface MentionPick {
  id: string;
  name: string;
  link: string | null;
}

export interface PlacedMention {
  start: number;
  end: number;
  link: string | null;
  id: string;
}

export type MentionTimer = ReturnType<typeof setTimeout>;

export interface MentionPickerIo {
  scope: DocsScope;
  textarea: HTMLTextAreaElement | null | undefined;
  mentions: MentionPickerSeam | null | undefined;
  t: MentionTranslate;
  setTimer?: (fn: () => void, ms: number) => MentionTimer;
  clearTimer?: (timer: MentionTimer) => void;
}

export interface MentionPicker {
  placed: () => PlacedMention[];
  picked: () => MentionPick[];
  detach(): void;
}

interface MentionAsk {
  start: number;
  query: string;
}

/** What one open picker's list shows: the composer it hangs under, its label, the people (or the no-match line),
 *  and the highlighted option. */
export interface MentionListView {
  readonly id: string;
  readonly textarea: HTMLTextAreaElement;
  readonly hidden: boolean;
  readonly label: string | null;
  readonly empty: string | null;
  readonly people: readonly MentionPerson[];
  readonly active: number;
}

/** Every attached picker's list, by its id (`MentionLists` renders them). */
export const mentionPickerSlice = defineSlice("mentionPicker", () => ({ lists: {} as Readonly<Record<string, MentionListView>> }));

/** Each list's pick handler, for the options it renders, and the count that names the lists. */
export const mentionPickerLocal = defineLocal("mentionPicker", () => ({
  count: 0,
  pick: new Map<string, (index: number) => void>(),
}));

export function initialsOf(name: unknown): string {
  const words = String(name).trim().split(/\s+/u).filter(Boolean);
  const first = [...(words[0] ?? "")][0] ?? "";
  const last = words.length > 1 ? [...words[words.length - 1]][0] ?? "" : "";
  return (first + last).toLocaleUpperCase();
}

/**
 * @param {object} io
 * @param {HTMLTextAreaElement} io.textarea the composer.
 * @param {object|null|undefined} io.mentions the session's `mentions` seam.
 * @param {(key: string, params?: object) => string} io.t
 * @returns {{placed: () => Array<{start:number,end:number,link:string|null,id:string}>, detach: () => void}}
 */
export function attachMentionPicker({ scope, textarea: maybeTextarea, mentions: maybeMentions, t, setTimer = setTimeout, clearTimer = clearTimeout }: MentionPickerIo): MentionPicker {
  const picked: MentionPick[] = [];
  const none: MentionPicker = { placed: () => [], picked: () => [], detach() {} };
  if (!maybeTextarea || !maybeMentions?.available?.()) return none;
  const textarea = maybeTextarea;
  const mentions = maybeMentions;

  const local = mentionPickerLocal(scope);
  const id = `mention-list-${(local.count += 1)}`;
  const blank: MentionListView = { id, textarea, hidden: true, label: null, empty: null, people: [], active: -1 };
  const write = (patch: Partial<MentionListView>, show = false) =>
    mentionPickerSlice.set(scope, (state) => {
      const current = state.lists[id];
      if (!current && !show) return {};
      const lists: Record<string, MentionListView> = {};
      for (const [key, view] of Object.entries(state.lists)) {
        if (key === id || view.textarea.isConnected) lists[key] = view;
        else local.pick.delete(key);
      }
      lists[id] = { ...(current ?? blank), ...patch };
      return { lists };
    });
  let listHidden = true;
  textarea.setAttribute("aria-autocomplete", "list");
  textarea.setAttribute("aria-controls", id);
  textarea.setAttribute("aria-expanded", "false");
  // Placed beside the composer when it first shows: a composer is usually built
  // before it is put in the page, and an element cannot sit after a parentless one.

  let timer: MentionTimer | null = null;
  let controller: AbortController | null = null;
  let query: MentionAsk | null = null;
  /** The entries the options stand for, index for index. */
  let shown: MentionPerson[] = [];
  let active = -1;

  function close() {
    if (timer !== null) clearTimer(timer);
    timer = null;
    controller?.abort();
    controller = null;
    query = null;
    shown = [];
    active = -1;
    listHidden = true;
    write({ hidden: true, people: [], empty: null, active: -1 });
    textarea.setAttribute("aria-expanded", "false");
    textarea.removeAttribute("aria-activedescendant");
  }

  function highlight(index: number) {
    active = index;
    write({ active: index });
    if (index >= 0) textarea.setAttribute("aria-activedescendant", `${id}-${index}`);
    else textarea.removeAttribute("aria-activedescendant");
  }

  function render(asked: MentionAsk, answer: MentionAnswer) {
    shown = answer.people.slice();
    local.pick.set(id, (index) => {
      const person = shown[index];
      if (person) pick(asked, person);
    });
    listHidden = false;
    write({
      hidden: false,
      label: t("mention.listLabel", { query: asked.query }),
      empty: answer.people.length ? null : t("mention.noMatch", { query: asked.query }),
      people: shown,
    }, true);
    textarea.setAttribute("aria-expanded", "true");
    highlight(shown.length ? 0 : -1);
  }

  async function ask(asked: MentionAsk) {
    controller?.abort();
    controller = new AbortController();
    const mine = controller;
    let answer: MentionAnswer;
    try {
      answer = await mentions.search(asked.query, { limit: DIRECTORY_LIMIT, signal: mine.signal });
    } catch {
      if (mine.signal.aborted) return;
      answer = { people: [], more: false, dropped: 0 };
    }
    if (mine.signal.aborted || query?.query !== asked.query) return;
    if (answer.dropped) mentions.dropped?.(answer.dropped);
    render(asked, answer);
  }

  function pick(asked: MentionAsk, person: MentionPerson) {
    const spelled = `@${person.name} `;
    const caret = textarea.selectionStart ?? textarea.value.length;
    textarea.setRangeText(spelled, asked.start, caret, "end");
    picked.push({ id: person.id, name: person.name, link: person.link ?? null });
    close();
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    textarea.focus();
  }

  function onInput() {
    const next = mentionQuery(textarea.value, textarea.selectionStart);
    if (!next) { close(); return; }
    if (query && next.query === query.query && next.start === query.start) return;
    query = next;
    if (timer !== null) clearTimer(timer);
    timer = setTimer(() => { timer = null; void ask(next); }, DIRECTORY_DEBOUNCE_MS);
  }

  function onKey(event: KeyboardEvent) {
    if (listHidden) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!shown.length) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const step = event.key === "ArrowDown" ? 1 : -1;
      highlight((active + step + shown.length) % shown.length);
    } else if ((event.key === "Enter" || event.key === "Tab") && active >= 0 && !event.shiftKey) {
      event.preventDefault();
      event.stopImmediatePropagation();
      // The answer is already on screen; a keyboard pick asks no second question.
      pick(query!, shown[active]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    }
  }

  textarea.addEventListener("input", onInput);
  textarea.addEventListener("keydown", onKey);
  textarea.addEventListener("blur", close);

  return {
    /** The picked mentions where they now sit in the composer's text. */
    placed: () => placeMentions(textarea.value, picked),
    picked: () => picked.slice(),
    detach() {
      close();
      textarea.removeEventListener("input", onInput);
      textarea.removeEventListener("keydown", onKey);
      textarea.removeEventListener("blur", close);
      local.pick.delete(id);
      mentionPickerSlice.set(scope, (state) => {
        const lists = { ...state.lists };
        delete lists[id];
        return { lists };
      });
    },
  };
}

