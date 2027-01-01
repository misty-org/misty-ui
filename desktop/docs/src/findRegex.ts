// SPDX-License-Identifier: Apache-2.0

import { stringIndexToByteOffset } from "./textRules";

export interface FindPatternOptions {
  matchCase?: boolean;
  wholeWord?: boolean;
}

export type CompiledFindPattern = { regex: RegExp; error?: undefined } | { error: string; regex?: undefined };

export interface RegexMatch {
  startNode: string;
  startOffset: number;
  endNode: string;
  endOffset: number;
  text: string;
  index: number;
}

const BASE_FLAGS = "gu";

const WORD_CHAR = "[\\p{L}\\p{N}_]";

export function compileFindPattern(query: string, { matchCase = false, wholeWord = false }: FindPatternOptions = {}): CompiledFindPattern {
  if (!query) return { error: "" };
  const source = wholeWord ? `(?<!${WORD_CHAR})(?:${query})(?!${WORD_CHAR})` : query;
  try {
    return { regex: new RegExp(source, BASE_FLAGS + (matchCase ? "" : "i")) };
  } catch (err) {
    const message = String((err as { message?: unknown } | null | undefined)?.message ?? err).replace(/^Invalid regular expression:\s*/, "");
    return { error: message };
  }
}

export function regexMatches(paragraphs: Array<[string, string]>, regex: RegExp, cap = Infinity): RegexMatch[] {
  const matches: RegexMatch[] = [];
  for (const [node, text] of paragraphs) {
    if (!text) continue;
    regex.lastIndex = 0;
    let found: RegExpExecArray | null;
    while ((found = regex.exec(text)) !== null) {
      if (found[0].length === 0) {
        const cp = text.codePointAt(regex.lastIndex);
        regex.lastIndex += cp !== undefined && cp > 0xffff ? 2 : 1;
        if (regex.lastIndex > text.length) break;
        continue;
      }
      const start = found.index;
      const end = start + found[0].length;
      matches.push({
        startNode: node,
        startOffset: stringIndexToByteOffset(text, start),
        endNode: node,
        endOffset: stringIndexToByteOffset(text, end),
        text,
        index: start,
      });
      if (matches.length >= cap) return matches;
    }
  }
  return matches;
}

export function expandReplacement(regex: RegExp, match: { text: string; index: number }, replacement: string): string {
  const sticky = new RegExp(regex.source, regex.flags.replace("g", "") + "y");
  sticky.lastIndex = match.index;
  const found = sticky.exec(match.text);
  if (!found) return replacement;
  sticky.lastIndex = match.index;
  const replaced = match.text.replace(sticky, replacement);
  const tail = match.text.length - (match.index + found[0].length);
  return replaced.slice(match.index, replaced.length - tail);
}
