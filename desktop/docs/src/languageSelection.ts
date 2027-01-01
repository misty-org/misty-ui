// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { t } from "./i18n";
import { defineModal } from "./modal";
import { currentScope, defineLocal, defineSlice } from "./scope";
import { orderedSelectionEnds } from "./caretNavigation";
import { languageName } from "./proofLanguages";
import { dictionaryForLanguage } from "./spelling";

export interface LanguageSpan {
  start: number;
  end: number;
  language: string;
}

export interface LanguageSelectionPoint {
  node: string;
  offset: number;
}

export interface LanguageSelectionRange {
  anchor: LanguageSelectionPoint;
  focus: LanguageSelectionPoint;
}

export interface SelectionLanguageState {
  tag: string;
  mixed: boolean;
}

export interface LanguageChoice {
  tag: string;
  name: string;
}

export interface LanguagePendingFormat {
  character?: Record<string, unknown> & { language?: string | null };
  [key: string]: unknown;
}

export interface LanguageSelectionEd {
  readonly doc: WasmDocument | null;
  readonly selection: LanguageSelectionRange | null;
  readonly reviewMode: string;
  pendingFormat: unknown;
  readonly settings?: { spellLanguage?: string } | null;
  readonly pagesEl: HTMLElement | null;
  runEdit(fn: () => unknown, options?: { keepSelection?: boolean }): unknown;
  setStatus(text: string, kind?: string): void;
  updateToolbar(): void;
  blockMutationInViewing(): boolean;
}

export interface LanguageSelectionOptions {
  locale?: () => string;
}

export interface LanguageSelection {
  open(): void;
  apply(tag: string): Promise<unknown>;
  reflect(): void;
}

export const LANGUAGE_CHOICES = Object.freeze([
  "en-US", "en-GB", "en-AU", "en-CA", "en-IN", "en-IE", "en-NZ", "en-ZA",
  "de-DE", "de-AT", "de-CH", "fr-FR", "fr-CA", "fr-BE", "fr-CH",
  "es-ES", "es-MX", "es-419", "it-IT", "pt-PT", "pt-BR", "nl-NL", "nl-BE",
  "da-DK", "sv-SE", "nb-NO", "nn-NO", "fi-FI", "is-IS",
  "pl-PL", "cs-CZ", "sk-SK", "sl-SI", "hr-HR", "sr-Latn-RS", "sr-Cyrl-RS", "bs-BA",
  "hu-HU", "ro-RO", "bg-BG", "el-GR", "ru-RU", "uk-UA", "be-BY",
  "lt-LT", "lv-LV", "et-EE", "tr-TR", "az-Latn-AZ", "ka-GE", "hy-AM",
  "ar-SA", "ar-EG", "he-IL", "fa-IR", "ur-PK",
  "hi-IN", "bn-IN", "ta-IN", "te-IN", "mr-IN", "gu-IN", "kn-IN", "ml-IN", "pa-IN",
  "th-TH", "vi-VN", "id-ID", "ms-MY", "fil-PH",
  "zh-CN", "zh-TW", "zh-HK", "ja-JP", "ko-KR",
  "sw-KE", "af-ZA", "ca-ES", "eu-ES", "gl-ES", "cy-GB", "ga-IE", "mt-MT", "sq-AL", "mk-MK",
]);

export function spanLanguageAt(spans: LanguageSpan[], offset: number): string {
  if (!Array.isArray(spans) || !spans.length) return "";
  const hit = offset <= 0 ? spans[0] : spans.find((span) => span.start < offset && offset <= span.end);
  return String(hit?.language ?? spans.at(-1)?.language ?? "");
}

export function selectionLanguage(doc: WasmDocument | null | undefined, selection: LanguageSelectionRange | null | undefined): SelectionLanguageState {
  if (!doc || !selection) return { tag: "", mixed: false };
  const [start, end] = orderedSelectionEnds(selection, doc);
  const spansOf = (node: string): LanguageSpan[] => {
    try {
      return JSON.parse(doc.languageSpans(node)) as LanguageSpan[];
    } catch {
      return [];
    }
  };
  if (start.node === end.node) {
    const spans = spansOf(start.node);
    if (start.offset === end.offset) return { tag: spanLanguageAt(spans, start.offset), mixed: false };
    const covered = spans.filter((span) => span.end > start.offset && span.start < end.offset);
    const tags = new Set(covered.map((span) => span.language));
    return tags.size > 1 ? { tag: "", mixed: true } : { tag: [...tags][0] ?? "", mixed: false };
  }
  try {
    const state = JSON.parse(doc.selectionCharacterFormat(start.node, start.offset, end.node, end.offset)) as { mixed?: string[]; values?: { language?: unknown } };
    if (state.mixed?.includes("language")) return { tag: "", mixed: true };
    return { tag: String(state.values?.language ?? ""), mixed: false };
  } catch {
    return { tag: "", mixed: false };
  }
}

export function languageChoices(extra: readonly string[] = [], locale = "en"): LanguageChoice[] {
  const tags = [...new Set([...LANGUAGE_CHOICES, ...extra.filter(Boolean)])];
  const named = tags.map((tag) => ({ tag, name: languageName(tag, locale) }));
  return named.sort((a, b) => a.name.localeCompare(b.name, locale));
}

export function choiceMatches(choice: LanguageChoice, query: unknown): boolean {
  const q = String(query ?? "").trim().toLocaleLowerCase();
  return !q || choice.name.toLocaleLowerCase().includes(q) || choice.tag.toLowerCase().includes(q);
}

const SETTLE_MS = 120;

export interface LanguageOption {
  value: string;
  text: string;
}

export const languageSelectionSlice = defineSlice("languageSelection", () => ({
  query: "",
  options: [] as readonly LanguageOption[],
  value: "",
  note: "",
  statusHidden: true,
  statusLabel: "",
  statusTip: null as string | null,
}));

export interface LanguageSelectionHooks {
  open(): void;
  search(query: string): void;
  step(by: number): void;
  pick(value: string): void;
  submit(): void;
  cancel(): void;
}

export const languageSelectionHooks = defineLocal("languageSelection", () => ({ hooks: null as LanguageSelectionHooks | null }));

export function createLanguageSelection(ed: LanguageSelectionEd, { locale = () => "en" }: LanguageSelectionOptions = {}): LanguageSelection {
  const scope = currentScope();
  const view = () => languageSelectionSlice.get(scope);
  const set = (patch: Partial<ReturnType<typeof view>>) => languageSelectionSlice.set(scope, patch);
  const modal = defineModal("textLanguage", {
    fallbackFocus: () => ed.pagesEl,
  });

  const defaultLanguage = () => ed.settings?.spellLanguage || "en-US";
  const nameOf = (tag: string): string => languageName(tag || defaultLanguage(), locale());

  let choices: LanguageChoice[] = [];
  let current: SelectionLanguageState = { tag: "", mixed: false };

  function proofingNote(tag: string): string {
    const checked = dictionaryForLanguage(tag || defaultLanguage()) !== null;
    return t(checked ? "language.checked" : "language.notChecked", { language: nameOf(tag) });
  }

  function renderList() {
    const query = view().query;
    const options: LanguageOption[] = [{ value: "", text: t("language.none", { language: nameOf("") }) }];
    for (const choice of choices) {
      if (!choiceMatches(choice, query)) continue;
      const unchecked = dictionaryForLanguage(choice.tag) === null;
      options.push({ value: choice.tag, text: unchecked ? choice.name : t("language.withSpelling", { language: choice.name }) });
    }
    const wanted = current.mixed ? null : current.tag;
    const value = wanted !== null && options.some((o) => o.value === wanted) ? wanted : (options[1]?.value ?? "");
    set({ options, value, note: proofingNote(value) });
  }

  function open() {
    if (!ed.doc || !ed.selection) {
      ed.setStatus(t("command.needsDocument"), "error");
      return;
    }
    if (ed.blockMutationInViewing()) return;
    current = selectionLanguage(ed.doc, ed.selection);
    choices = languageChoices(current.tag ? [current.tag] : [], locale());
    set({ query: "" });
    renderList();
    modal.open();
  }

  languageSelectionHooks(scope).hooks = {
    open,
    search: (query) => {
      set({ query });
      renderList();
    },
    step: (by) => {
      const { options, value } = view();
      const at = options.findIndex((o) => o.value === value);
      const next = options[Math.min(options.length - 1, Math.max(0, at + by))]?.value ?? "";
      set({ value: next, note: proofingNote(next) });
    },
    pick: (value) => set({ value, note: proofingNote(value) }),
    submit: () => {
      const tag = view().value;
      modal.close("apply");
      void apply(tag);
    },
    cancel: () => modal.close("cancel"),
  };

  async function apply(tag: string): Promise<unknown> {
    const doc = ed.doc;
    if (!doc || !ed.selection || ed.blockMutationInViewing()) return false;
    const json = JSON.stringify({ language: tag || null });
    const suggesting = ed.reviewMode === "suggesting";
    const write = (sn: string, so: number, en: string, eo: number) => (suggesting
      ? doc.suggestCharacterFormat(sn, so, en, eo, json, new Date().toISOString())
      : doc.setCharacterFormat(sn, so, en, eo, json));
    const [start, end] = orderedSelectionEnds(ed.selection, doc);
    let landed: unknown;
    if (start.node !== end.node || start.offset !== end.offset) {
      landed = await ed.runEdit(() => write(start.node, start.offset, end.node, end.offset), { keepSelection: true });
    } else {
      const word = Array.from(doc.wordAt(start.node, start.offset) ?? []);
      if (word.length === 2 && word[0] < word[1]) {
        landed = await ed.runEdit(() => write(start.node, word[0], start.node, word[1]), { keepSelection: true });
      } else {
        const pending = (ed.pendingFormat ?? {}) as LanguagePendingFormat;
        ed.pendingFormat = { ...pending, character: { ...pending.character, language: tag || null } };
        ed.updateToolbar();
        landed = true;
      }
    }
    if (landed) {
      ed.setStatus(tag ? t("language.applied", { language: nameOf(tag) }) : t("language.cleared", { language: nameOf("") }));
      reflectNow();
    }
    return landed;
  }

  let timer: ReturnType<typeof setTimeout> | 0 = 0;

  function reflectNow() {
    timer = 0;
    const doc = ed.doc;
    set({ statusHidden: !doc });
    if (!doc || !ed.selection) return;
    const pendingTag = (ed.pendingFormat as LanguagePendingFormat | null | undefined)?.character?.language;
    const state = pendingTag !== undefined ? { tag: pendingTag ?? "", mixed: false } : selectionLanguage(doc, ed.selection);
    const label = state.mixed ? t("language.mixed") : nameOf(state.tag);
    set({ statusLabel: label, statusTip: t("language.statusTip", { language: label }) });
  }

  function reflect() {
    if (timer) clearTimeout(timer);
    timer = 0;
    const selection = ed.selection;
    if (selection && selection.anchor.node !== selection.focus.node) timer = setTimeout(reflectNow, SETTLE_MS);
    else reflectNow();
  }

  return { open, apply, reflect };
}
