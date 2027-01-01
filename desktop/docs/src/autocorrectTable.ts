// SPDX-License-Identifier: Apache-2.0

import { ABBREVIATIONS, SYMBOLS, TYPOS } from "./inputRules";

const BUILT_IN_REPLACEMENTS: Readonly<Record<string, readonly (readonly [string, string])[]>> = Object.freeze({
  en: Object.freeze([...SYMBOLS, ...TYPOS]),
});

const BUILT_IN_EXCEPTIONS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  en: ABBREVIATIONS,
  de: Object.freeze(["z.b.", "usw.", "bzw.", "ca.", "evtl.", "ggf.", "vgl.", "nr.", "dr.", "str.", "abs.", "bzgl."]),
  fr: Object.freeze(["etc.", "cf.", "env.", "mme.", "mlle.", "dr.", "p.", "vol.", "ex."]),
  es: Object.freeze(["etc.", "sr.", "sra.", "srta.", "dr.", "dra.", "pág.", "núm.", "ej."]),
  ru: Object.freeze(["т.е.", "т.д.", "т.п.", "др.", "г.", "ул.", "стр.", "см."]),
});

export const BUILT_IN_LANGUAGES = Object.freeze(["en", "de", "fr", "es", "ru"]);

export const MAX_ENTRY = 255;
export const MAX_ENTRIES = 1000;

const LANGUAGES_PREF = "misty-docs.autocorrect.languages";
const replacePref = (language: string) => `misty-docs.autocorrect.replace.${language}`;
const exceptionsPref = (language: string) => `misty-docs.autocorrect.exceptions.${language}`;

export function languageKey(tag: unknown): string {
  const primary = String(tag ?? "").trim().split(/[-_]/)[0].toLowerCase();
  return /^[a-z]{2,8}$/.test(primary) ? primary : "en";
}

export interface AutoCorrectTablesIo {
  readPref: (key: string) => string | null;
  writePref: (key: string, value: string | null) => void;
}

function readJson<T>(io: AutoCorrectTablesIo, key: string, fallback: T): T {
  try {
    const raw = io.readPref(key);
    const value: unknown = raw ? JSON.parse(raw) : null;
    return value && typeof value === "object" ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

export function admissibleEntry(text: unknown): boolean {
  const value = String(text ?? "");
  return value.trim().length > 0 && value.length <= MAX_ENTRY && !/[\r\n]/.test(value);
}

interface StoredDifference {
  add?: unknown;
  remove?: unknown;
}

interface Difference<T> {
  add: T[];
  remove: string[];
}

interface LanguageLists {
  replace: Map<string, string>;
  exceptions: Set<string>;
}

export interface AutoCorrectTables {
  replacements(tag: unknown): Map<string, string>;
  exceptions(tag: unknown): Set<string>;
  languages(): string[];
  setReplacement(tag: unknown, from: string, to: unknown): boolean;
  deleteReplacement(tag: unknown, from: string): void;
  addException(tag: unknown, word: unknown): boolean;
  deleteException(tag: unknown, word: unknown): void;
  reset(tag: unknown): void;
  customised(tag: unknown): boolean;
}

export function createAutoCorrectTables(io: AutoCorrectTablesIo): AutoCorrectTables {
  const cache = new Map<string, LanguageLists>();

  function difference<T>(key: string): Difference<T> {
    const stored = readJson<StoredDifference>(io, key, {});
    return {
      add: Array.isArray(stored.add) ? (stored.add.slice(0, MAX_ENTRIES) as T[]) : [],
      remove: Array.isArray(stored.remove) ? (stored.remove.slice(0, MAX_ENTRIES) as string[]) : [],
    };
  }

  function remember(language: string) {
    const known = new Set<string>(readJson<string[]>(io, LANGUAGES_PREF, []));
    if (known.has(language)) return;
    known.add(language);
    io.writePref(LANGUAGES_PREF, JSON.stringify([...known].sort()));
  }

  function store<T>(key: string, language: string, diff: Difference<T>) {
    if (!diff.add.length && !diff.remove.length) io.writePref(key, "");
    else {
      io.writePref(key, JSON.stringify(diff));
      remember(language);
    }
    cache.delete(language);
  }

  function lists(tag: unknown): LanguageLists {
    const language = languageKey(tag);
    let entry = cache.get(language);
    if (entry) return entry;
    const replace = new Map<string, string>(BUILT_IN_REPLACEMENTS[language] ?? SYMBOLS);
    const replaceDiff = difference<unknown>(replacePref(language));
    for (const from of replaceDiff.remove) replace.delete(from);
    for (const pair of replaceDiff.add) {
      if (Array.isArray(pair) && admissibleEntry(pair[0]) && typeof pair[1] === "string") replace.set(pair[0] as string, pair[1]);
    }
    const exceptions = new Set<string>(BUILT_IN_EXCEPTIONS[language] ?? []);
    const exceptionDiff = difference<unknown>(exceptionsPref(language));
    for (const word of exceptionDiff.remove) exceptions.delete(word);
    for (const word of exceptionDiff.add) if (admissibleEntry(word)) exceptions.add(String(word).toLowerCase());
    entry = { replace, exceptions };
    cache.set(language, entry);
    return entry;
  }

  return {
    replacements: (tag) => lists(tag).replace,
    exceptions: (tag) => lists(tag).exceptions,
    languages() {
      return [...new Set<string>([...BUILT_IN_LANGUAGES, ...readJson<string[]>(io, LANGUAGES_PREF, [])])].filter((l) => /^[a-z]{2,8}$/.test(l));
    },
    setReplacement(tag, from, to) {
      if (!admissibleEntry(from) || String(to ?? "").length > MAX_ENTRY || /[\r\n]/.test(String(to ?? ""))) return false;
      const language = languageKey(tag);
      const diff = difference<[string, string]>(replacePref(language));
      diff.add = diff.add.filter((pair) => pair[0] !== from).concat([[from, String(to)]]);
      diff.remove = diff.remove.filter((entry) => entry !== from);
      if (diff.add.length > MAX_ENTRIES) return false;
      store(replacePref(language), language, diff);
      return true;
    },
    deleteReplacement(tag, from) {
      const language = languageKey(tag);
      const diff = difference<[string, string]>(replacePref(language));
      diff.add = diff.add.filter((pair) => pair[0] !== from);
      const builtIn = new Map<string, string>(BUILT_IN_REPLACEMENTS[language] ?? SYMBOLS);
      if (builtIn.has(from) && !diff.remove.includes(from)) diff.remove.push(from);
      store(replacePref(language), language, diff);
    },
    addException(tag, word) {
      if (!admissibleEntry(word) || /\s/.test(String(word).trim())) return false;
      const value = String(word).trim().toLowerCase();
      const language = languageKey(tag);
      const diff = difference<string>(exceptionsPref(language));
      diff.remove = diff.remove.filter((entry) => entry !== value);
      if (!(BUILT_IN_EXCEPTIONS[language] ?? []).includes(value) && !diff.add.includes(value)) diff.add.push(value);
      store(exceptionsPref(language), language, diff);
      return true;
    },
    deleteException(tag, word) {
      const value = String(word).toLowerCase();
      const language = languageKey(tag);
      const diff = difference<string>(exceptionsPref(language));
      diff.add = diff.add.filter((entry) => entry !== value);
      if ((BUILT_IN_EXCEPTIONS[language] ?? []).includes(value) && !diff.remove.includes(value)) diff.remove.push(value);
      store(exceptionsPref(language), language, diff);
    },
    reset(tag) {
      const language = languageKey(tag);
      io.writePref(replacePref(language), "");
      io.writePref(exceptionsPref(language), "");
      cache.delete(language);
    },
    customised(tag) {
      const language = languageKey(tag);
      const r = difference<unknown>(replacePref(language));
      const e = difference<unknown>(exceptionsPref(language));
      return r.add.length + r.remove.length + e.add.length + e.remove.length > 0;
    },
  };
}
