// SPDX-License-Identifier: Apache-2.0

import { findMisspellings, parseDictionary, parseGlossary, suggestionsFor } from "./spelling";
import { findGrammarIssues, grammarSupports } from "./grammar";

export interface ProofDictionary {
  common: Set<string>;
  all: Set<string>;
}

export type ProofDictionaryEntry = ProofDictionary | typeof UNAVAILABLE;

export interface ProofFinding {
  kind: "spelling" | "grammar";
  ruleId: string;
  start: number;
  end: number;
  word: string;
  locale: string;
  message: string;
  replacements: { text: string }[];
  suggestionsComplete: boolean;
  confidence: number;
  packVersion: string;
}

export interface ProofSuggestionAnswer {
  suggestions: string[];
  complete: boolean;
}

export interface ProofResources {
  dictionaries: Map<string, ProofDictionaryEntry>;
  supplements?: Map<string, Set<string>>;
  glossary: Set<string> | null;
  personal: Set<string>;
  ignoredWords: Set<string>;
  ignoredRules: Set<string>;
  packVersion?: string;
  suggest(word: string, locale: string, dictionary: ProofDictionary): ProofSuggestionAnswer;
}

export interface ProofResponderState extends ProofResources {
  supplements: Map<string, Set<string>>;
  packVersion: string;
  settingsRevision: number;
  deepBudget: number;
}

export interface ProofInput {
  text?: unknown;
  locale: string;
  spelling: boolean;
  grammar: boolean;
}

export interface ProofCacheKeyParts {
  documentId: unknown;
  paragraphId: unknown;
  paragraphRevision: unknown;
  locale: string;
  packVersion?: string;
  settingsRevision?: number | string;
  profileRevision?: number;
}

export interface ProofResult {
  paragraphId: unknown;
  paragraphRevision: unknown;
  locale: string;
  documentId: unknown;
  key: unknown;
  findings: ProofFinding[];
}

export interface ProofResourcesMessage {
  type: typeof PROOF_MESSAGE.resources;
  dictionaries?: { locale: string; unavailable?: boolean; text?: string }[];
  supplements?: ({ locale: string; words: string[] | null } | null)[];
  glossaryText?: string | null;
  personal?: Iterable<string>;
  ignoredWords?: Iterable<string>;
  ignoredRules?: Iterable<string>;
  packVersion?: string;
  settingsRevision?: number;
}

export interface ProofCheckParagraph {
  paragraphId: unknown;
  paragraphRevision: unknown;
  locale: string;
  key: unknown;
  text: unknown;
}

export interface ProofCheckMessage {
  type: typeof PROOF_MESSAGE.check;
  requestId?: unknown;
  documentId?: unknown;
  paragraphs?: ProofCheckParagraph[];
  spelling?: boolean;
  grammar?: boolean;
}

export interface ProofReadyMessage {
  type: typeof PROOF_MESSAGE.ready;
  version: number;
}

export interface ProofFindingsMessage {
  type: typeof PROOF_MESSAGE.findings;
  requestId: unknown;
  documentId: unknown;
  results: ProofResult[];
}

export type ProofReply = ProofReadyMessage | ProofFindingsMessage;

export interface ProofResponder {
  handle(message: unknown): ProofReply | null;
  state: ProofResponderState;
}

export const PROOF_PROTOCOL_VERSION = 1;

export const PROOF_MESSAGE = Object.freeze({
  resources: "proof:resources",
  check: "proof:check",
  ready: "proof:ready",
  findings: "proof:findings",
} as const);

export const UNAVAILABLE = "unavailable" as const;

export const BASIC_PACK_VERSION = "basic-1";

export const DEEP_SUGGESTION_BUDGET = 24;

export const MAX_SUGGESTIONS = 5;

const SUGGESTION_MEMO_LIMIT = 500;

export function proofCacheKey({
  documentId,
  paragraphId,
  paragraphRevision,
  locale,
  packVersion = BASIC_PACK_VERSION,
  settingsRevision = 0,
  profileRevision = 0,
}: ProofCacheKeyParts): string {
  return [
    documentId,
    paragraphId,
    paragraphRevision,
    locale,
    packVersion,
    settingsRevision,
    profileRevision,
  ].join("\u0000");
}

export function isFreshResult(
  result: { key?: unknown; paragraphId?: unknown } | null | undefined,
  { expectedKey }: { expectedKey: (paragraphId: unknown) => string | null },
): boolean {
  if (!result || typeof result.key !== "string") return false;
  const wanted = expectedKey(result.paragraphId);
  return wanted !== null && wanted === result.key;
}

export function proofParagraph(input: ProofInput, resources: ProofResources): ProofFinding[] {
  const text = String(input.text ?? "");
  const locale = input.locale;
  const findings: ProofFinding[] = [];
  const packVersion = resources.packVersion ?? BASIC_PACK_VERSION;

  const words = resources.dictionaries.get(locale);
  const supplement = resources.supplements?.get(locale) ?? null;
  const spellable = input.spelling && words && words !== UNAVAILABLE && resources.glossary;
  if (spellable) {
    const dictionary = words as ProofDictionary;
    for (const token of findMisspellings(text, dictionary.all, {
      personal: resources.personal,
      ignored: resources.ignoredWords,
      glossary: resources.glossary,
      supplement,
    })) {
      const { suggestions, complete } = resources.suggest(token.word, locale, dictionary);
      findings.push({
        kind: "spelling",
        ruleId: "spelling.unknown-word",
        start: token.start,
        end: token.end,
        word: token.word,
        locale,
        message: `“${token.word}” is not in the dictionary`,
        replacements: suggestions.map((word) => ({ text: word })),
        suggestionsComplete: complete,
        confidence: 1,
        packVersion,
      });
    }
  }

  if (input.grammar && grammarSupports(locale)) {
    for (const issue of findGrammarIssues(text, { ignored: resources.ignoredRules })) {
      findings.push({
        kind: "grammar",
        ruleId: issue.ruleId,
        start: issue.start,
        end: issue.end,
        word: text.slice(issue.start, issue.end),
        locale,
        message: issue.message,
        replacements: issue.replacements.map((replacement) => ({ text: replacement })),
        suggestionsComplete: true,
        confidence: 1,
        packVersion,
      });
    }
  }

  findings.sort((a, b) => a.start - b.start || a.end - b.end);
  return findings;
}

export function createProofResponder(): ProofResponder {
  const dictionaries = new Map<string, ProofDictionaryEntry>();
  const supplements = new Map<string, Set<string>>();
  const memo = new Map<string, ProofSuggestionAnswer>();
  const resources: ProofResponderState = {
    dictionaries,
    supplements,
    glossary: null,
    personal: new Set<string>(),
    ignoredWords: new Set<string>(),
    ignoredRules: new Set<string>(),
    packVersion: BASIC_PACK_VERSION,
    settingsRevision: 0,
    deepBudget: DEEP_SUGGESTION_BUDGET,
    suggest(word: string, locale: string, dictionary: ProofDictionary): ProofSuggestionAnswer {
      const key = `${resources.packVersion}\u0000${locale}\u0000${resources.settingsRevision}\u0000${word}`;
      const hit = memo.get(key);
      if (hit) {
        memo.delete(key);
        memo.set(key, hit);
        return hit;
      }
      const deep = resources.deepBudget > 0;
      const suggestions = suggestionsFor(word, dictionary, {
        limit: MAX_SUGGESTIONS,
        personal: resources.personal,
        glossary: resources.glossary,
        supplement: supplements.get(locale) ?? null,
        deepScan: deep,
      });
      const complete = deep || suggestions.length > 0;
      if (deep) resources.deepBudget -= 1;
      const answer = { suggestions, complete };
      memo.set(key, answer);
      while (memo.size > SUGGESTION_MEMO_LIMIT) memo.delete(memo.keys().next().value as string);
      return answer;
    },
  };

  function applyResources(message: ProofResourcesMessage): ProofReadyMessage {
    if (Array.isArray(message.dictionaries)) {
      for (const entry of message.dictionaries) {
        dictionaries.set(
          entry.locale,
          entry.unavailable ? UNAVAILABLE : parseDictionary(entry.text),
        );
      }
    }
    if (Array.isArray(message.supplements)) {
      for (const entry of message.supplements) {
        if (!entry || typeof entry.locale !== "string") continue;
        if (entry.words === null) supplements.delete(entry.locale);
        else supplements.set(entry.locale, new Set(entry.words));
      }
    }
    if (message.glossaryText !== undefined) {
      resources.glossary =
        message.glossaryText === null ? null : parseGlossary(message.glossaryText);
    }
    if (message.personal) resources.personal = new Set(message.personal);
    if (message.ignoredWords) resources.ignoredWords = new Set(message.ignoredWords);
    if (message.ignoredRules) resources.ignoredRules = new Set(message.ignoredRules);
    if (message.packVersion) resources.packVersion = message.packVersion;
    if (typeof message.settingsRevision === "number") {
      resources.settingsRevision = message.settingsRevision;
    }
    return { type: PROOF_MESSAGE.ready, version: PROOF_PROTOCOL_VERSION };
  }

  function runCheck(message: ProofCheckMessage): ProofFindingsMessage {
    resources.deepBudget = DEEP_SUGGESTION_BUDGET;
    const results: ProofResult[] = [];
    for (const paragraph of message.paragraphs ?? []) {
      results.push({
        paragraphId: paragraph.paragraphId,
        paragraphRevision: paragraph.paragraphRevision,
        locale: paragraph.locale,
        documentId: message.documentId,
        key: paragraph.key,
        findings: proofParagraph(
          {
            text: paragraph.text,
            locale: paragraph.locale,
            spelling: message.spelling === true,
            grammar: message.grammar === true,
          },
          resources,
        ),
      });
    }
    return {
      type: PROOF_MESSAGE.findings,
      requestId: message.requestId,
      documentId: message.documentId,
      results,
    };
  }

  return {
    handle(message: unknown): ProofReply | null {
      if (!message || typeof (message as { type?: unknown }).type !== "string") return null;
      const typed = message as { type: string };
      if (typed.type === PROOF_MESSAGE.resources) return applyResources(typed as ProofResourcesMessage);
      if (typed.type === PROOF_MESSAGE.check) return runCheck(typed as ProofCheckMessage);
      return null;
    },
    state: resources,
  };
}

/** Exported so a guard can assert the tokenizer the protocol uses is the one
 *  `spelling.ts` defines, rather than a second copy. */
