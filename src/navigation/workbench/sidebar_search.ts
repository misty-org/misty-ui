// Adapted from Orca's bot-sidebar-search. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
// The Bots section's search: a bot or group matches by name, a bot also by its purpose.
// Case- and accent-insensitive substring or word-prefix matching, with no typo tolerance:
// in a filter that hides everything else, a near-miss reads as a wrong result.

export type BotSearchRange = { start: number; end: number };

/** Text folded for matching, with each folded unit's source span; null spans mean the same offsets. */
export type FoldedBotSearchText = {
  folded: string;
  starts: readonly number[] | null;
  ends: readonly number[] | null;
};

// Printable ASCII folds by plain lowercasing with no change in length.
const PRINTABLE_ASCII = /^[ -~]*$/;
const COMBINING_MARK = /\p{M}/u;
const COMBINING_MARKS = /\p{M}/gu;
const WORD = /[\p{L}\p{N}]+/gu;
const WHITESPACE = /\s+/u;

function foldCluster(cluster: string): string {
  // Per code point, so no letter's case depends on its neighbours; final sigma folds as sigma.
  return cluster
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(/ς/g, "σ");
}

/** Folds case and accents one character (with its combining marks) at a time, keeping where each came from. */
export function foldBotSearchText(text: string): FoldedBotSearchText {
  if (PRINTABLE_ASCII.test(text)) {
    return { folded: text.toLowerCase(), starts: null, ends: null };
  }
  let folded = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let index = 0;
  while (index < text.length) {
    const codePoint = text.codePointAt(index)!;
    let end = index + (codePoint > 0xffff ? 2 : 1);
    while (end < text.length) {
      const next = text.codePointAt(end)!;
      if (!COMBINING_MARK.test(String.fromCodePoint(next))) {
        break;
      }
      end += next > 0xffff ? 2 : 1;
    }
    const chunk = foldCluster(text.slice(index, end));
    for (let unit = 0; unit < chunk.length; unit += 1) {
      starts.push(index);
      ends.push(end);
    }
    folded += chunk;
    index = end;
  }
  return { folded, starts, ends };
}

function sourceRange(
  text: FoldedBotSearchText,
  start: number,
  end: number,
): BotSearchRange {
  if (!text.starts || !text.ends) {
    return { start, end };
  }
  return { start: text.starts[start]!, end: text.ends[end - 1]! };
}

/** A query folded once per keystroke: the whole phrase and its words. */
export type BotSearchQuery = { phrase: string; tokens: string[] };

/** Null for a query with nothing to match. */
export function parseBotSearchQuery(query: string): BotSearchQuery | null {
  const phrase = foldBotSearchText(query.trim()).folded;
  if (!phrase) {
    return null;
  }
  return { phrase, tokens: phrase.split(WHITESPACE).filter(Boolean) };
}

export type IndexedText = FoldedBotSearchText & { wordStarts: number[] };

export function indexText(text: string): IndexedText {
  const folded = foldBotSearchText(text);
  const wordStarts = [...folded.folded.matchAll(WORD)].map(
    (match) => match.index,
  );
  return { ...folded, wordStarts };
}

export function matchIndexed(
  text: IndexedText,
  query: BotSearchQuery,
): BotSearchRange[] | null {
  const at = text.folded.indexOf(query.phrase);
  if (at !== -1) {
    return [sourceRange(text, at, at + query.phrase.length)];
  }
  if (query.tokens.length < 2) {
    return null;
  }
  // Every word of the query starts a word of the text, in any order: "rev eng" finds "Eng - Reviewer".
  const ranges: BotSearchRange[] = [];
  for (const token of query.tokens) {
    const start = text.wordStarts.find((wordStart) =>
      text.folded.startsWith(token, wordStart),
    );
    if (start === undefined) {
      return null;
    }
    ranges.push(sourceRange(text, start, start + token.length));
  }
  return mergeBotSearchRanges(ranges);
}

/** Where `query` matches `text`, in `text`'s own offsets; null when it doesn't. */
export function matchBotSearchText(
  text: string,
  query: string,
): BotSearchRange[] | null {
  const parsed = parseBotSearchQuery(query);
  return parsed ? matchIndexed(indexText(text), parsed) : null;
}

/** Sorted, with overlapping or touching ranges joined, for marking. */
export function mergeBotSearchRanges(
  ranges: readonly BotSearchRange[],
): BotSearchRange[] {
  const sorted = [...ranges].sort((left, right) => left.start - right.start);
  const merged: BotSearchRange[] = [];
  for (const range of sorted) {
    const last = merged.at(-1);
    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }
  return merged;
}
