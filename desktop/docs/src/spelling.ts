// SPDX-License-Identifier: Apache-2.0

export const SECTION_SEPARATOR = "---";

export const DEFAULT_SPELL_LANGUAGE = "en-US";

export const SPELL_LANGUAGES = Object.freeze(["en-US", "en-GB"]);

export const GLOSSARY_FILE = "glossary";

export function parseGlossary(text: string | null | undefined): Set<string> {
  return new Set(
    String(text ?? "")
      .replace(/\r\n/g, "\n")
      .split("\n")
      .filter((line) => line.length > 0),
  );
}

export function dictionaryForLanguage(tag: string | null | undefined): string | null {
  const normalized = String(tag ?? "").trim().replace(/_/g, "-");
  if (!normalized) return DEFAULT_SPELL_LANGUAGE;
  const [primary, ...rest] = normalized.split("-");
  if (primary.toLowerCase() !== "en") return null;
  const region = (rest.at(-1) ?? "").toUpperCase();
  if (region === "GB" || region === "UK") return "en-GB";
  if (["CA", "AU", "NZ", "IE", "ZA", "IN"].includes(region)) return "en-GB";
  return "en-US";
}

export function unsupportedLanguageMessage(tag: string): string {
  return `No spelling dictionary for ${tag}`;
}

export interface SpellDictionary {
  common: Set<string>;
  all: Set<string>;
}

export function parseDictionary(text: string | null | undefined): SpellDictionary {
  const body = String(text ?? "").replace(/\r\n/g, "\n");
  const marker = `\n${SECTION_SEPARATOR}\n`;
  const at = body.startsWith(`${SECTION_SEPARATOR}\n`) ? 0 : body.indexOf(marker);
  const split = (chunk: string): string[] => chunk.split("\n").filter((line) => line.length > 0);
  if (at < 0) {
    const all = new Set(split(body));
    return { common: new Set<string>(), all };
  }
  const head = at === 0 ? "" : body.slice(0, at);
  const tail = body.slice(at === 0 ? SECTION_SEPARATOR.length + 1 : at + marker.length);
  const common = new Set(split(head));
  const all = new Set([...common, ...split(tail)]);
  return { common, all };
}

const PLAIN_APOSTROPHE = "'";
const TYPOGRAPHIC_APOSTROPHE = "’";
const APOSTROPHE_CLASS = PLAIN_APOSTROPHE + TYPOGRAPHIC_APOSTROPHE;

const CONNECTOR = new RegExp(`[${APOSTROPHE_CLASS}-]`, "u");

const WORD_BODY = new RegExp(`[\\p{L}\\p{M}\\p{Nd}${APOSTROPHE_CLASS}-]`, "u");

const CLUSTER_JOINER = /[\u200d\ufe00-\ufe0f]/u;

function isWordChar(ch: string): boolean {
  return WORD_BODY.test(ch) && !CLUSTER_JOINER.test(ch);
}

export function addressSpans(text: string | null | undefined): [number, number][] {
  const source = String(text ?? "");
  const patterns = [
    /[A-Za-z][A-Za-z0-9+.-]*:\/\/\S+/gu,
    /\b(?:mailto|tel|file|data):\S+/gu,
    /[^\s@<>()[\]]+@[^\s@<>()[\]]+\.[A-Za-z]{2,}/gu,
    /\b(?:[\p{L}\p{Nd}_-]+\.)+[A-Za-z]{2,}\b/gu,
    /\b[\p{L}\p{Nd}_.-]*(?:[/\\][\p{L}\p{Nd}_.-]+)+/gu,
  ];
  const spans: [number, number][] = [];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      spans.push([match.index as number, (match.index as number) + match[0].length]);
    }
  }
  return spans.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

export interface WordToken {
  start: number;
  end: number;
  word: string;
}

export function tokenizeWords(text: string | null | undefined): WordToken[] {
  const source = String(text ?? "");
  const tokens: WordToken[] = [];
  let start = -1;
  for (let i = 0; i <= source.length; i += 1) {
    const inWord = i < source.length && isWordChar(source[i]);
    if (inWord && start < 0) start = i;
    if (!inWord && start >= 0) {
      let from = start;
      let to = i;
      while (from < to && CONNECTOR.test(source[from])) from += 1;
      while (to > from && CONNECTOR.test(source[to - 1])) to -= 1;
      if (to > from) tokens.push({ start: from, end: to, word: source.slice(from, to) });
      start = -1;
    }
  }
  return tokens;
}

export interface SkipOptions {
  ignoreNumbers?: boolean;
  ignoreUpper?: boolean;
}

export function skipReason(word: string, { ignoreNumbers = true, ignoreUpper = true }: SkipOptions = {}): string {
  if (word.length <= 1) return "single character";
  if (/:\/\//.test(word) || word.includes("@")) return "address";
  if (/\p{L}\.\p{L}/u.test(word)) return "address";
  if (ignoreNumbers && /\p{Nd}/u.test(word)) return "contains a digit";
  if (ignoreUpper && word === word.toUpperCase() && /\p{L}/u.test(word)) return "all caps";
  if (!/\p{L}/u.test(word)) return "no letters";
  return "";
}

function matchesWithCase(word: string, dictionary: Set<string>): boolean {
  if (dictionary.has(word)) return true;
  const lower = word.toLowerCase();
  if (word !== lower && dictionary.has(lower)) {
    const upper = word.toUpperCase();
    const title = word[0].toUpperCase() + lower.slice(1);
    if (word === upper || word === title) return true;
  }
  if (word === word.toUpperCase()) {
    const title = word[0] + word.slice(1).toLowerCase();
    if (dictionary.has(title)) return true;
  }
  return false;
}

function foldApostrophes(word: string): string {
  return word.includes(TYPOGRAPHIC_APOSTROPHE)
    ? word.replaceAll(TYPOGRAPHIC_APOSTROPHE, PLAIN_APOSTROPHE)
    : word;
}

const POSSESSIVE = new RegExp(`^(.*\\p{L})[${APOSTROPHE_CLASS}]s$`, "u");

function possessiveStem(word: string): string | null {
  const match = word.match(POSSESSIVE);
  return match ? match[1] : null;
}

export interface WordTiers {
  personal?: Set<string> | null;
  ignored?: Set<string> | null;
  glossary?: Set<string> | null;
  supplement?: Set<string> | null;
}

export function isKnownWord(
  rawWord: string | null | undefined,
  dictionary: Set<string>,
  { personal, ignored, glossary, supplement }: WordTiers = {},
): boolean {
  if (!rawWord) return true;
  const typed = rawWord.normalize("NFC");
  const word = foldApostrophes(typed);
  const mine = (set: Set<string>, candidate: string): boolean => set.has(candidate) || set.has(candidate.toLowerCase());
  if (personal && (mine(personal, word) || mine(personal, typed))) return true;
  if (ignored && (mine(ignored, word) || mine(ignored, typed))) return true;
  if (glossary && matchesWithCase(word, glossary)) return true;
  if (supplement && matchesWithCase(word, supplement)) return true;
  if (matchesWithCase(word, dictionary)) return true;
  const stem = possessiveStem(word);
  if (stem && matchesWithCase(stem, dictionary)) return true;
  if (stem && glossary && matchesWithCase(stem, glossary)) return true;
  if (stem && supplement && matchesWithCase(stem, supplement)) return true;
  if (stem && personal && personal.has(stem)) return true;
  if (word.includes("-")) {
    const parts = word.split("-").filter((part) => part.length > 0);
    if (
      parts.length > 1 &&
      parts.every((part) =>
        isKnownWord(part, dictionary, { personal, ignored, glossary, supplement }),
      )
    )
      return true;
  }
  return false;
}

export interface MisspellingOptions extends WordTiers, SkipOptions {
  caretOffset?: number | null;
}

export function findMisspellings(text: string, dictionary: Set<string>, options: MisspellingOptions = {}): WordToken[] {
  const { caretOffset = null, personal, ignored, glossary, supplement, ...skipOptions } = options;
  const spans = addressSpans(text);
  const inAddress = (token: WordToken): boolean =>
    spans.some(([from, to]) => token.start < to && token.end > from);
  const found: WordToken[] = [];
  for (const token of tokenizeWords(text)) {
    if (caretOffset !== null && caretOffset >= token.start && caretOffset <= token.end) continue;
    if (skipReason(token.word, skipOptions)) continue;
    if (inAddress(token)) continue;
    if (isKnownWord(token.word, dictionary, { personal, ignored, glossary, supplement })) continue;
    found.push(token);
  }
  return found;
}

const EDIT_ALPHABET = "abcdefghijklmnopqrstuvwxyz'";

function edits1(word: string): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i < word.length; i += 1) {
    out.add(word.slice(0, i) + word.slice(i + 1));
    if (i + 1 < word.length) {
      out.add(word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2));
    }
    for (const c of EDIT_ALPHABET) {
      out.add(word.slice(0, i) + c + word.slice(i + 1));
      out.add(word.slice(0, i) + c + word.slice(i));
    }
  }
  for (const c of EDIT_ALPHABET) out.add(word + c);
  out.delete(word);
  return out;
}

function matchCase(candidate: string, like: string): string {
  if (like === like.toUpperCase() && like !== like.toLowerCase()) return candidate.toUpperCase();
  if (like[0] === like[0].toUpperCase()) return candidate[0].toUpperCase() + candidate.slice(1);
  return candidate;
}

const EDIT_TRANSPOSE = 0;
const EDIT_EXTRA = 1;
const EDIT_SUBSTITUTE = 2;
const EDIT_MISSING = 3;

function editKind(word: string, candidate: string): number {
  if (candidate.length < word.length) return EDIT_EXTRA;
  if (candidate.length > word.length) return EDIT_MISSING;
  let first = -1;
  let differences = 0;
  for (let i = 0; i < word.length; i += 1) {
    if (word[i] === candidate[i]) continue;
    differences += 1;
    if (first < 0) first = i;
    if (differences > 2) return EDIT_SUBSTITUTE;
  }
  if (
    differences === 2 &&
    word[first] === candidate[first + 1] &&
    word[first + 1] === candidate[first]
  )
    return EDIT_TRANSPOSE;
  return EDIT_SUBSTITUTE;
}

const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const KEY_NEIGHBOURS = (() => {
  const near = new Map<string, Set<string>>();
  const add = (a: string | undefined, b: string | undefined): void => {
    if (!a || !b) return;
    if (!near.has(a)) near.set(a, new Set());
    (near.get(a) as Set<string>).add(b);
  };
  KEY_ROWS.forEach((row, r) => {
    for (let i = 0; i < row.length; i += 1) {
      add(row[i], row[i - 1]);
      add(row[i], row[i + 1]);
      const below = KEY_ROWS[r + 1];
      if (below) {
        add(row[i], below[i - 1]);
        add(row[i], below[i]);
        add(below[i - 1], row[i]);
        add(below[i], row[i]);
      }
    }
  });
  return near;
})();
const VOWELS = new Set("aeiouy");

function substitutionCost(a: string, b: string): number {
  if (a === b) return 0;
  if (KEY_NEIGHBOURS.get(a)?.has(b)) return 0.6;
  if (VOWELS.has(a) && VOWELS.has(b)) return 0.7;
  return 1;
}

export function weightedEditDistance(typed: string, candidate: string): number {
  const n = typed.length;
  const m = candidate.length;
  const d = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const insertCost = (j: number): number =>
    candidate[j - 1] === candidate[j - 2] || candidate[j - 1] === candidate[j] ? 0.5 : 1;
  const deleteCost = (i: number): number =>
    typed[i - 1] === typed[i - 2] || typed[i - 1] === typed[i] ? 0.5 : 1;
  for (let i = 1; i <= n; i += 1) d[i][0] = d[i - 1][0] + deleteCost(i);
  for (let j = 1; j <= m; j += 1) d[0][j] = d[0][j - 1] + insertCost(j);
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      let value = Math.min(
        d[i - 1][j] + deleteCost(i),
        d[i][j - 1] + insertCost(j),
        d[i - 1][j - 1] + substitutionCost(typed[i - 1], candidate[j - 1]),
      );
      if (i > 1 && j > 1 && typed[i - 1] === candidate[j - 2] && typed[i - 2] === candidate[j - 1]) {
        value = Math.min(value, d[i - 2][j - 2] + 0.5);
      }
      d[i][j] = value;
    }
  }
  return d[n][m];
}

function doublings2(word: string): Set<string> {
  const once = new Set<string>();
  for (let i = 0; i < word.length; i += 1) {
    once.add(word.slice(0, i + 1) + word[i] + word.slice(i + 1));
    if (i > 0 && word[i] === word[i - 1]) once.add(word.slice(0, i) + word.slice(i + 1));
  }
  const twice = new Set<string>();
  for (const first of once) {
    for (let i = 0; i < first.length; i += 1) {
      twice.add(first.slice(0, i + 1) + first[i] + first.slice(i + 1));
      if (i > 0 && first[i] === first[i - 1]) twice.add(first.slice(0, i) + first.slice(i + 1));
    }
  }
  twice.delete(word);
  return twice;
}

const distanceScratch = (() => {
  let distanceRows = [new Int32Array(64), new Int32Array(64), new Int32Array(64)];
  return (size: number): Int32Array[] => {
    if (distanceRows[0].length < size) {
      const grown = Math.max(size, distanceRows[0].length * 2);
      distanceRows = [new Int32Array(grown), new Int32Array(grown), new Int32Array(grown)];
    }
    return distanceRows;
  };
})();

export function boundedEditDistance(a: string, b: string, max: number): number {
  const n = a.length;
  const m = b.length;
  if (Math.abs(n - m) > max) return max + 1;
  if (n === 0) return m;
  if (m === 0) return n;
  const rows = distanceScratch(m + 1);
  let twoAgo = rows[0];
  let previous = rows[1];
  let current = rows[2];
  for (let j = 0; j <= m; j += 1) previous[j] = j;
  for (let i = 1; i <= n; i += 1) {
    current[0] = i;
    let rowMin = i;
    const lo = Math.max(1, i - max - 1);
    const hi = Math.min(m, i + max + 1);
    for (let j = 1; j <= m; j += 1) {
      if (j < lo || j > hi) {
        current[j] = max + 1;
        continue;
      }
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      let value = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost);
      if (
        i > 1 &&
        j > 1 &&
        a.charCodeAt(i - 1) === b.charCodeAt(j - 2) &&
        a.charCodeAt(i - 2) === b.charCodeAt(j - 1)
      ) {
        value = Math.min(value, twoAgo[j - 2] + 1);
      }
      current[j] = value;
      if (value < rowMin) rowMin = value;
    }
    if (rowMin > max) return max + 1;
    const spare = twoAgo;
    twoAgo = previous;
    previous = current;
    current = spare;
  }
  return previous[m];
}

export interface SuggestionOptions {
  limit?: number;
  personal?: Set<string> | null;
  glossary?: Set<string> | null;
  supplement?: Set<string> | null;
  deepScan?: boolean;
}

export function suggestionsFor(
  word: string | null | undefined,
  { common, all }: SpellDictionary,
  { limit = 5, personal, glossary, supplement, deepScan = true }: SuggestionOptions = {},
): string[] {
  const typed = String(word ?? "");
  const apostrophe = typed.includes(TYPOGRAPHIC_APOSTROPHE)
    ? TYPOGRAPHIC_APOSTROPHE
    : PLAIN_APOSTROPHE;
  const lower = foldApostrophes(typed).toLowerCase();
  if (!lower) return [];
  const canonical = (candidate: string): string | null => {
    if (all.has(candidate)) return candidate;
    const title = candidate[0].toUpperCase() + candidate.slice(1);
    if (all.has(title)) return title;
    if (glossary?.has(candidate)) return candidate;
    if (glossary?.has(title)) return title;
    if (supplement?.has(candidate)) return candidate;
    if (supplement?.has(title)) return title;
    if (personal?.has(candidate)) return candidate;
    return null;
  };

  const scored = new Map<string, { distance: number; shown: string }>();
  const consider = (candidate: string, distance: number): void => {
    if (candidate === lower && distance !== 0) return;
    const existing = scored.get(candidate);
    if (existing && existing.distance <= distance) return;
    const shown = canonical(candidate);
    if (!shown) return;
    scored.set(candidate, { distance, shown });
  };

  const casedSelf = canonical(lower);
  if (casedSelf !== null && casedSelf !== foldApostrophes(typed)) consider(lower, 0);

  for (const candidate of edits1(lower)) consider(candidate, 1);
  for (const candidate of doublings2(lower)) consider(candidate, 2);

  if (deepScan && scored.size < 3) {
    const head = lower.charCodeAt(0);
    const second = lower.length > 1 ? lower.charCodeAt(1) : -1;
    for (const entry of all) {
      const delta = entry.length - lower.length;
      if (delta > 2 || delta < -2) continue;
      if (
        (entry.charCodeAt(0) | 32) !== head &&
        (entry.length > 1 ? entry.charCodeAt(1) | 32 : -1) !== second
      )
        continue;
      const candidate = entry.toLowerCase();
      const distance = boundedEditDistance(lower, candidate, 2);
      if (distance <= 2) consider(candidate, distance);
    }
    for (const extra of [personal, glossary, supplement]) {
      if (!extra) continue;
      for (const entry of extra) {
        const candidate = entry.toLowerCase();
        const distance = boundedEditDistance(lower, candidate, 2);
        if (distance <= 2) consider(candidate, distance);
      }
    }
  }

  if (lower.length >= 4) {
    for (const [candidate] of scored) if (candidate.length < 3) scored.delete(candidate);
  }

  const isCommon = (candidate: string): boolean =>
    common.has(candidate) || common.has(candidate[0].toUpperCase() + candidate.slice(1));

  const rank = new Map<string, number>();
  for (const [candidate, entry] of scored) {
    rank.set(
      candidate,
      entry.distance === 0
        ? -1
        : weightedEditDistance(lower, candidate) +
            (candidate[0] === lower[0] ? 0 : 0.3) +
            (isCommon(candidate) ? 0 : 0.2),
    );
  }

  return [...scored.entries()]
    .sort(([wordA, a], [wordB, b]) => {
      const rankA = rank.get(wordA) as number;
      const rankB = rank.get(wordB) as number;
      if (Math.abs(rankA - rankB) > 1e-9) return rankA - rankB;
      if (a.distance !== b.distance) return a.distance - b.distance;
      const headA = wordA[0] === lower[0];
      const headB = wordB[0] === lower[0];
      if (headA !== headB) return headA ? -1 : 1;
      const commonA = isCommon(wordA);
      const commonB = isCommon(wordB);
      if (commonA !== commonB) return commonA ? -1 : 1;
      const kindA = editKind(lower, wordA);
      const kindB = editKind(lower, wordB);
      if (kindA !== kindB) return kindA - kindB;
      const lenA = Math.abs(wordA.length - lower.length);
      const lenB = Math.abs(wordB.length - lower.length);
      if (lenA !== lenB) return lenA - lenB;
      return wordA < wordB ? -1 : 1;
    })
    .slice(0, limit)
    .map(([, entry]) =>
      matchCase(entry.shown, typed).replaceAll(PLAIN_APOSTROPHE, apostrophe),
    );
}

export type SpellTimerHandle = ReturnType<typeof setTimeout>;

export interface SpellSchedulerOptions {
  check: () => void;
  quiesceMs?: number;
  setTimer?: (fn: () => void, ms: number) => SpellTimerHandle;
  clearTimer?: (handle: SpellTimerHandle) => void;
}

export class SpellScheduler {
  check: () => void;
  quiesceMs: number;
  setTimer: (fn: () => void, ms: number) => SpellTimerHandle;
  clearTimer: (handle: SpellTimerHandle) => void;
  handle: SpellTimerHandle | null;
  dirty: boolean;

  constructor({
    check,
    quiesceMs = 400,
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = (handle) => clearTimeout(handle),
  }: SpellSchedulerOptions) {
    this.check = check;
    this.quiesceMs = quiesceMs;
    this.setTimer = setTimer;
    this.clearTimer = clearTimer;
    this.handle = null;
    this.dirty = false;
  }

  noteDirty(quiesceMs: number = this.quiesceMs): void {
    this.dirty = true;
    if (this.handle !== null) this.clearTimer(this.handle);
    this.handle = this.setTimer(() => {
      this.handle = null;
      this.dirty = false;
      this.check();
    }, quiesceMs);
  }

  flush(): void {
    if (this.handle !== null) this.clearTimer(this.handle);
    this.handle = null;
    this.dirty = false;
    this.check();
  }

  cancel(): void {
    if (this.handle !== null) this.clearTimer(this.handle);
    this.handle = null;
    this.dirty = false;
  }
}

export class ParagraphCache {
  limit: number;
  entries: Map<string, { text: string; misspellings: WordToken[] }>;

  constructor(limit = 400) {
    this.limit = limit;
    this.entries = new Map();
  }

  get(nodeId: string, text: string): WordToken[] | null {
    const entry = this.entries.get(nodeId);
    if (!entry || entry.text !== text) return null;
    this.entries.delete(nodeId);
    this.entries.set(nodeId, entry);
    return entry.misspellings;
  }

  set(nodeId: string, text: string, misspellings: WordToken[]): void {
    this.entries.delete(nodeId);
    this.entries.set(nodeId, { text, misspellings });
    while (this.entries.size > this.limit) {
      const oldest = this.entries.keys().next().value as string;
      this.entries.delete(oldest);
    }
  }

  clear(): void {
    this.entries.clear();
  }

  get size(): number {
    return this.entries.size;
  }
}
