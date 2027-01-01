// SPDX-License-Identifier: Apache-2.0

export function listTriggerFor(prefix: string): { kind: "numbered" | "bullet"; marker: string } | null {
  if (prefix === "1. " || prefix === "1) ") return { kind: "numbered", marker: prefix };
  if (prefix === "- " || prefix === "* ") return { kind: "bullet", marker: prefix };
  return null;
}

const BOUNDARY = /[\s.,;:!?)]/;

export const SYMBOLS: readonly (readonly [string, string])[] = Object.freeze([
  ["(c)", "©"],
  ["(r)", "®"],
  ["(tm)", "™"],
]);

export const TYPOS = new Map<string, string>([
  ["i", "I"],
  ["teh", "the"],
  ["adn", "and"],
  ["taht", "that"],
  ["hte", "the"],
  ["recieve", "receive"],
  ["recieved", "received"],
  ["seperate", "separate"],
  ["occured", "occurred"],
  ["definately", "definitely"],
  ["wich", "which"],
  ["becuase", "because"],
  ["untill", "until"],
  ["thier", "their"],
  ["alot", "a lot"],
  ["accomodate", "accommodate"],
  ["acheive", "achieve"],
  ["beleive", "believe"],
  ["goverment", "government"],
  ["tommorow", "tomorrow"],
  ["wierd", "weird"],
]);

const DEFAULT_TABLE = new Map<string, string>([...SYMBOLS, ...TYPOS]);

export const ABBREVIATIONS = Object.freeze(["e.g.", "i.e.", "etc.", "vs.", "mr.", "mrs.", "ms.", "dr.", "prof.", "st.", "no.", "fig.", "cf."]);
const DEFAULT_EXCEPTIONS: ReadonlySet<string> = new Set(ABBREVIATIONS);

const LETTER = /\p{L}/u;

function matchCase(typed: string, replacement: string): string {
  if (typed === typed.toUpperCase() && typed.length > 1) return replacement.toUpperCase();
  if (typed[0] === typed[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1);
  return replacement;
}

function sentencePosition(prefix: string, start: number, exceptions: ReadonlySet<string>): "paragraph" | "sentence" | null {
  const before = prefix.slice(0, start);
  const trimmed = before.trimEnd();
  if (trimmed === "") return "paragraph";
  if (trimmed.length === before.length) return null;
  const last = trimmed.at(-1);
  if (last === "!" || last === "?") return "sentence";
  if (last !== ".") return null;
  const previousWord = trimmed.slice(trimmed.search(/\S+$/)).toLowerCase();
  if (exceptions.has(previousWord)) return null;
  return !/^(\S\.)+$/.test(previousWord) && !/\d\.$/.test(previousWord) ? "sentence" : null;
}

function tableLookup(table: ReadonlyMap<string, string>, word: string): string | null {
  if (table.has(word)) return table.get(word) as string;
  const lower = word.toLowerCase();
  if (lower !== word && table.has(lower)) return matchCase(word, table.get(lower) as string);
  return null;
}

export interface AutocorrectOptions {
  replace?: boolean;
  typos?: boolean;
  symbols?: boolean;
  dashes?: boolean;
  capitalize?: boolean;
  capitalizeStart?: boolean;
  table?: ReadonlyMap<string, string>;
  exceptions?: ReadonlySet<string>;
}

export function autocorrectFor(prefix: string, options: AutocorrectOptions = {}): { start: number; end: number; replacement: string } | null {
  const {
    replace = true,
    typos = true,
    symbols = true,
    dashes = true,
    capitalize = true,
    capitalizeStart = capitalize,
    table = DEFAULT_TABLE,
    exceptions = DEFAULT_EXCEPTIONS,
  } = options;
  if (!prefix) return null;
  const typed = prefix.at(-1) as string;

  if (replace && symbols && !LETTER.test(typed)) {
    const lower = prefix.toLowerCase();
    for (const [from, to] of table) {
      if (!from || from.at(-1) !== typed || LETTER.test(from.at(-1) as string)) continue;
      const hit = prefix.endsWith(from) || (from === from.toLowerCase() && lower.endsWith(from));
      if (!hit) continue;
      const start = prefix.length - from.length;
      if (LETTER.test(from[0]) && start > 0 && !/\s/.test(prefix[start - 1])) continue;
      return { start, end: prefix.length, replacement: to };
    }
  }
  if (!BOUNDARY.test(typed)) return null;
  const body = prefix.slice(0, -1);
  const start = body.search(/\S+$/);
  if (start < 0) return null;
  const word = body.slice(start);

  if (dashes) {
    if (typed === " ") {
      if (word === "--" && start > 0 && /\s/.test(body[start - 1])) {
        return { start, end: body.length, replacement: "–" };
      }
      const joined = /^([^-\s]+)--([^-\s]+)$/.exec(word);
      if (joined) return { start, end: body.length, replacement: `${joined[1]}—${joined[2]}` };
    }
    if (/\S - $/.test(body.slice(0, start)) && word !== "-") {
      return { start: start - 2, end: start - 1, replacement: "–" };
    }
  }

  const letters = /^\p{L}+/u.exec(word)?.[0] ?? "";
  let corrected = word;
  if (replace && typos && letters.length === word.length) {
    corrected = tableLookup(table, word) ?? word;
  }
  if (letters.length === word.length && /^\p{Ll}/u.test(corrected) && !/\p{Lu}/u.test(corrected.slice(1))) {
    const where = /^(www|https?|ftp|mailto)$/i.test(corrected) ? null : sentencePosition(body, start, exceptions);
    if ((where === "paragraph" && capitalizeStart) || (where === "sentence" && capitalize)) {
      corrected = corrected[0].toLocaleUpperCase() + corrected.slice(1);
    }
  }
  return corrected === word ? null : { start, end: body.length, replacement: corrected };
}

const URL_TAIL = /[.,;:!?'"”’»]+$/;

export function hyperlinkFor(prefix: string): { start: number; end: number; target: string } | null {
  if (!prefix || !/\s/.test(prefix.at(-1) as string)) return null;
  const body = prefix.slice(0, -1);
  let start = body.search(/\S+$/);
  if (start < 0) return null;
  let text = body.slice(start);
  const opener = /^[("'“‘«[]+/.exec(text)?.[0] ?? "";
  start += opener.length;
  text = text.slice(opener.length);
  text = text.replace(URL_TAIL, "");
  while (text.endsWith(")") && (text.match(/\(/g)?.length ?? 0) < (text.match(/\)/g)?.length ?? 0)) {
    text = text.slice(0, -1).replace(URL_TAIL, "");
  }
  if (!text) return null;
  let target: string | null = null;
  if (/^(https?|ftp|file):\/\/[^\s/?#]+\S*$/i.test(text)) target = text;
  else if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(text)) target = text;
  else if (/^www\.[^\s.]+\.[^\s]+$/i.test(text)) target = `http://${text}`;
  else if (/^[^\s@()<>,;:"]+@[^\s@()<>,;:"]+\.\p{L}{2,}$/u.test(text)) target = `mailto:${text}`;
  if (!target) return null;
  return { start, end: start + text.length, target };
}
