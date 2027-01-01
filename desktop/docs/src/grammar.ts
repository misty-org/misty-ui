// SPDX-License-Identifier: Apache-2.0

import { addressSpans } from "./spelling";

export interface GrammarIssue {
  ruleId: string;
  start: number;
  end: number;
  message: string;
  replacements: string[];
}

export interface GrammarRule {
  id: string;
  run: (text: string) => GrammarIssue[];
}

export interface GrammarOptions {
  caretOffset?: number | null;
  ignored?: ReadonlySet<string> | null;
}

interface GrammarWord {
  start: number;
  end: number;
  word: string;
}

const SENTENCE_END = /(?<![.!?])([.!?])(["'’”)\]]*)(\s+)/g;

const NON_TERMINAL_ABBREVIATIONS = new Set<string>([
  "mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "vs", "etc", "e.g", "i.e",
  "no", "fig", "vol", "ed", "al", "inc", "ltd", "co", "approx", "dept", "est",
  "min", "max", "ca", "cf", "ibid", "viz", "pp",
]);

const PRONOUN_VERBS = new Map<string, string>(
  Object.entries({
    "i is": "I am",
    "i are": "I am",
    "i has": "I have",
    "i does": "I do",
    "i were": "I was",
    "he are": "he is",
    "he have": "he has",
    "he do": "he does",
    "he were": "he was",
    "he don't": "he doesn't",
    "she are": "she is",
    "she have": "she has",
    "she do": "she does",
    "she were": "she was",
    "she don't": "she doesn't",
    "it are": "it is",
    "it have": "it has",
    "it do": "it does",
    "it were": "it was",
    "it don't": "it doesn't",
    "they is": "they are",
    "they was": "they were",
    "they has": "they have",
    "they does": "they do",
    "they doesn't": "they don't",
    "we is": "we are",
    "we was": "we were",
    "we has": "we have",
    "we does": "we do",
    "we doesn't": "we don't",
    "you is": "you are",
    "you was": "you were",
    "you has": "you have",
    "you does": "you do",
    "you doesn't": "you don't",
  }),
);

const MODAL_OF = new Set<string>(["could", "would", "should", "must", "might", "may"]);

const VOWEL_SOUND_EXCEPTIONS = new Set<string>(["hour", "hours", "honest", "honestly", "honour", "honor", "honours", "honors", "heir", "heirs"]);
const CONSONANT_SOUND_EXCEPTIONS = new Set<string>(["one", "once", "university", "universal", "union", "unique", "unit", "united", "user", "users", "usage", "use", "useful", "european", "euro", "ubiquitous", "utility", "utopia"]);

function finding(ruleId: string, start: number, end: number, message: string, replacements: string[] = []): GrammarIssue {
  return { ruleId, start, end, message, replacements };
}

function words(text: string): GrammarWord[] {
  const out: GrammarWord[] = [];
  for (const match of text.matchAll(/[\p{L}\p{M}][\p{L}\p{M}'’]*/gu)) {
    out.push({ start: match.index!, end: match.index! + match[0].length, word: match[0] });
  }
  return out;
}

function doubledWord(text: string): GrammarIssue[] {
  const found: GrammarIssue[] = [];
  const tokens = words(text);
  for (let i = 1; i < tokens.length; i += 1) {
    const previous = tokens[i - 1];
    const current = tokens[i];
    if (previous.word.toLowerCase() !== current.word.toLowerCase()) continue;
    if (!/^\s+$/.test(text.slice(previous.end, current.start))) continue;
    if (["had", "that"].includes(current.word.toLowerCase())) continue;
    found.push(
      finding(
        "doubled-word",
        previous.start,
        current.end,
        `“${current.word}” is repeated`,
        [previous.word],
      ),
    );
  }
  return found;
}

function articleAgreement(text: string): GrammarIssue[] {
  const found: GrammarIssue[] = [];
  const tokens = words(text);
  for (let i = 0; i + 1 < tokens.length; i += 1) {
    const article = tokens[i].word.toLowerCase();
    if (article !== "a" && article !== "an") continue;
    const next = tokens[i + 1];
    const following = next.word.toLowerCase();
    if (!/^ ?$/.test(text.slice(tokens[i].end, next.start))) continue;
    let vowelSound = /^[aeiou]/.test(following);
    if (VOWEL_SOUND_EXCEPTIONS.has(following)) vowelSound = true;
    if (CONSONANT_SOUND_EXCEPTIONS.has(following)) vowelSound = false;
    if (next.word === next.word.toUpperCase() && next.word.length > 1) {
      vowelSound = /^[AEFHILMNORSX]/.test(next.word);
    }
    const wanted = vowelSound ? "an" : "a";
    if (article === wanted) continue;
    const cased = tokens[i].word[0] === tokens[i].word[0].toUpperCase()
      ? wanted[0]!.toUpperCase() + wanted.slice(1)
      : wanted;
    found.push(
      finding(
        "article-agreement",
        tokens[i].start,
        tokens[i].end,
        `Use “${cased}” before “${next.word}”`,
        [cased],
      ),
    );
  }
  return found;
}

function spaceBeforePunctuation(text: string): GrammarIssue[] {
  const found: GrammarIssue[] = [];
  for (const match of text.matchAll(/[ \t]+([,.;:!?])/g)) {
    found.push(
      finding(
        "space-before-punctuation",
        match.index!,
        match.index! + match[0].length,
        `Remove the space before “${match[1]}”`,
        [match[1]],
      ),
    );
  }
  return found;
}

function missingSpaceAfterPunctuation(text: string): GrammarIssue[] {
  const found: GrammarIssue[] = [];
  for (const match of text.matchAll(/(?<=\p{L})[,;:](?=\p{L})/gu)) {
    found.push(
      finding(
        "missing-space",
        match.index!,
        match.index! + 1,
        `Add a space after “${match[0]}”`,
        [`${match[0]} `],
      ),
    );
  }
  return found;
}

function repeatedPunctuation(text: string): GrammarIssue[] {
  const found: GrammarIssue[] = [];
  for (const match of text.matchAll(/([,;:!?])\1+/g)) {
    found.push(
      finding(
        "repeated-punctuation",
        match.index!,
        match.index! + match[0].length,
        `“${match[0]}” repeats a punctuation mark`,
        [match[1]],
      ),
    );
  }
  return found;
}

function modalOf(text: string): GrammarIssue[] {
  const found: GrammarIssue[] = [];
  const tokens = words(text);
  for (let i = 0; i + 1 < tokens.length; i += 1) {
    if (!MODAL_OF.has(tokens[i].word.toLowerCase())) continue;
    if (tokens[i + 1].word.toLowerCase() !== "of") continue;
    found.push(
      finding(
        "modal-of",
        tokens[i + 1].start,
        tokens[i + 1].end,
        `“${tokens[i].word} of” should be “${tokens[i].word} have”`,
        ["have"],
      ),
    );
  }
  return found;
}

function pronounVerbAgreement(text: string): GrammarIssue[] {
  const found: GrammarIssue[] = [];
  const tokens = words(text);
  for (let i = 0; i + 1 < tokens.length; i += 1) {
    const pair = `${tokens[i].word.toLowerCase()} ${tokens[i + 1].word.toLowerCase()}`;
    const corrected = PRONOUN_VERBS.get(pair);
    if (!corrected) continue;
    if (!/^ ?$/.test(text.slice(tokens[i].end, tokens[i + 1].start))) continue;
    const cased = tokens[i].word[0] === tokens[i].word[0].toUpperCase()
      ? corrected[0]!.toUpperCase() + corrected.slice(1)
      : corrected;
    found.push(
      finding(
        "subject-verb-agreement",
        tokens[i].start,
        tokens[i + 1].end,
        `“${text.slice(tokens[i].start, tokens[i + 1].end)}” does not agree in standard written English`,
        [cased],
      ),
    );
  }
  return found;
}

function sentenceCapitalisation(text: string): GrammarIssue[] {
  const found: GrammarIssue[] = [];
  SENTENCE_END.lastIndex = 0;
  for (const match of text.matchAll(SENTENCE_END)) {
    const after = match.index! + match[0].length;
    const next = text[after];
    if (!next || next !== next.toLowerCase() || next === next.toUpperCase()) continue;
    const before = text.slice(0, match.index!);
    const lastWord = before.match(/[\p{L}.]+$/u)?.[0]?.toLowerCase() ?? "";
    if (NON_TERMINAL_ABBREVIATIONS.has(lastWord.replace(/\.$/, ""))) continue;
    if (/^\p{L}$/u.test(lastWord)) continue;
    const word = text.slice(after).match(/^[\p{L}'’]+/u)?.[0] ?? next;
    const end = after + word.length;
    if (text[end] === "." && (word.length === 1 || NON_TERMINAL_ABBREVIATIONS.has(word.toLowerCase())))
      continue;
    found.push(
      finding(
        "sentence-capitalisation",
        after,
        end,
        "Begin the sentence with a capital letter",
        [next.toUpperCase() + text.slice(after + 1, end)],
      ),
    );
  }
  return found;
}

export const GRAMMAR_RULES: readonly GrammarRule[] = Object.freeze([
  { id: "doubled-word", run: doubledWord },
  { id: "article-agreement", run: articleAgreement },
  { id: "subject-verb-agreement", run: pronounVerbAgreement },
  { id: "modal-of", run: modalOf },
  { id: "space-before-punctuation", run: spaceBeforePunctuation },
  { id: "missing-space", run: missingSpaceAfterPunctuation },
  { id: "repeated-punctuation", run: repeatedPunctuation },
  { id: "sentence-capitalisation", run: sentenceCapitalisation },
]);

export function grammarSupports(language: string | null | undefined): boolean {
  return String(language ?? "").startsWith("en");
}

export function findGrammarIssues(text: string | null | undefined, { caretOffset = null, ignored }: GrammarOptions = {}): GrammarIssue[] {
  const source = String(text ?? "");
  const spans = addressSpans(source);
  const inAddress = (from: number, to: number) => spans.some(([s, e]) => from < e && to > s);
  const found: GrammarIssue[] = [];
  for (const rule of GRAMMAR_RULES) {
    for (const issue of rule.run(source)) {
      if (inAddress(issue.start, issue.end)) continue;
      if (caretOffset !== null && caretOffset >= issue.start && caretOffset <= issue.end) continue;
      if (ignored?.has(issue.ruleId)) continue;
      found.push(issue);
    }
  }
  found.sort((a, b) => a.start - b.start || a.end - b.end);
  const kept: GrammarIssue[] = [];
  for (const issue of found) {
    if (kept.length && issue.start < kept.at(-1)!.end) continue;
    kept.push(issue);
  }
  return kept;
}
