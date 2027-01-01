// SPDX-License-Identifier: Apache-2.0

import {
  DEFAULT_SPELL_LANGUAGE,
  GLOSSARY_FILE,
  ParagraphCache,
  SpellScheduler,
  dictionaryForLanguage,
  unsupportedLanguageMessage,
} from "./spelling";
import {
  PROOF_MESSAGE,
  PROOF_PROTOCOL_VERSION,
  createProofResponder,
  isFreshResult,
  proofCacheKey,
} from "./proofProtocol";
import type {
  ProofCheckMessage,
  ProofFinding,
  ProofReply,
  ProofResourcesMessage,
} from "./proofProtocol";
import { activePackVersion } from "./proofPacks";
import { dictionaryUrl as bundledDictionaryUrl } from "./assetUrls";
import { stringIndexToByteOffset } from "./textRules";
import type { WasmDocument } from "../pkg/misty_docs_wasm";

export const SPELL_MARKER_CLASS = "spell-error";

export const GRAMMAR_MARKER_CLASS = "grammar-error";

const KEY_SEP = "\u0000";
const UTF8_ENCODER = new TextEncoder();

export const SPELL_QUIESCE_MS = 400;

export const SPELL_SCROLL_QUIESCE_MS = 90;

export const MAX_SCAN_PARAGRAPHS = 400;

export const PROOF_READY_TIMEOUT_MS = 1500;

export const PROOF_REPLY_GRACE_MS = 3000;

const MAX_TRACKED_REVISIONS = 4000;

export interface SpellCaret {
  node: string;
  offset: number;
}

export interface SpellWindowPage {
  pageNumber: number;
  wTwip: number;
  hTwip: number;
}

export interface ProofWindowRow {
  node?: unknown;
  text?: string;
  language?: string;
}

export interface SpellEntry extends Omit<ProofFinding, "replacements"> {
  replacements: string[];
  byteStart: number;
  byteEnd: number;
}

interface SpellScanRow {
  node: string;
  part: string;
  text: string;
  checkText: string;
  language: string;
  key: string;
  misspellings: SpellEntry[];
  caretOffset?: number;
}

interface SpellAsk {
  paragraphId: string;
  paragraphRevision: number;
  locale: string;
  text: string;
  key: string;
  spelling: boolean;
}

export interface SpellFinding {
  node: string;
  kind: ProofFinding["kind"];
  ruleId: string;
  word: string;
  message: string;
  start: number;
  end: number;
  locale: string;
  replacements: string[];
}

export interface SpellFlagged {
  kind: ProofFinding["kind"];
  ruleId: string;
  message: string;
  replacements: string[];
  suggestionsComplete: boolean;
  node: string;
  word: string;
  start: number;
  end: number;
  language: string;
  paragraphText: string;
  index: number;
}

export type ProofOutgoingMessage = ProofResourcesMessage | ProofCheckMessage;

export interface ProofTransport {
  post(message: ProofOutgoingMessage): void;
  dispose(): void;
}

export type ProofReplyHandler = (message: ProofReply | null | undefined) => void;

export interface PersonalWordsStore {
  add(word: string): Promise<unknown>;
  remove(word: string): Promise<unknown>;
  clear(): Promise<unknown>;
  list(): Promise<Iterable<string>>;
}

export interface ProofingLayer {
  active(): boolean;
  window(rows: ProofWindowRow[], pages: SpellWindowPage[], caret: SpellCaret | null): void;
  paint(doc: WasmDocument, pages: SpellWindowPage[]): void;
  covers(node: string, byteStart: number, byteEnd: number): boolean;
  reset?(): void;
}

export interface SpellPack {
  packId: string;
  locale: string;
  packVersion: string;
  words: string[];
}

export interface SpellCheckerIo {
  getDoc?: () => WasmDocument | null | undefined;
  windowPages?: () => SpellWindowPage[];
  place: (flat: ArrayLike<number>, kind: string) => HTMLElement | null | undefined;
  caret?: () => SpellCaret | null | undefined;
  enabled?: () => boolean;
  grammarEnabled?: () => boolean;
  defaultLanguage?: () => string;
  status?: (text: string, kind?: string) => void;
  repaint?: () => void;
  openWords?: () => Promise<PersonalWordsStore | null | undefined> | PersonalWordsStore | null | undefined;
  fetchText?: (url: string) => Promise<string>;
  proofTransport?: (onReply: ProofReplyHandler) => ProofTransport;
  useWorker?: boolean;
  dictionaryUrl?: (language: string) => string;
  now?: () => number;
}

export function unavailableLanguageMessage(language: string): string {
  return `Spelling dictionary for ${language} could not be loaded`;
}

export function createSpellChecker(io: SpellCheckerIo) {
  const cache = new ParagraphCache(MAX_SCAN_PARAGRAPHS);
  const assets = new Map<string, string>();
  let glossaryState = "";
  let assetsCounter = 0;
  const packs = new Map<string, SpellPack | null>();

  function installedPackList() {
    return [...packs.values()].filter((pack): pack is SpellPack => Boolean(pack));
  }

  let ignoredRules = new Set<string>();
  let ignored = new Set<string>();
  let ignoredOnce = new Set<string>();
  let personal = new Set<string>();
  let personalStore: PersonalWordsStore | null | undefined = null;
  let scanned: SpellScanRow[] = [];
  const findingsListeners = new Set<(findings: SpellFinding[]) => void>();
  let reportedUnsupported = new Set<string>();
  let unsupportedTag = "";
  let unavailableLanguage = "";

  let documentId = 1;
  const revisions = new Map<string, { text: string; revision: number }>();
  let settingsCounter = 1;

  function packVersionNow() {
    return activePackVersion({ assets: assetsCounter, packs: installedPackList() });
  }

  function settingsRevisionFor(spelling: boolean, grammar: boolean): string {
    return `${settingsCounter}:${spelling ? "s" : ""}${grammar ? "g" : ""}`;
  }
  let requestId = 0;
  let outstanding = 0;
  let outstandingAt = 0;
  let external: ProofingLayer | null = null;
  let rescanPending = false;
  const now = () => (io.now ? io.now() : Date.now());

  const scheduler = new SpellScheduler({ check: runScan, quiesceMs: SPELL_QUIESCE_MS });

  const fetchText =
    io.fetchText ??
    (async (url: string) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return response.text();
    });

  let lastResources: ProofResourcesMessage | null = null;
  let transport: ProofTransport | null = null;
  let workerReady = false;

  function inProcessTransport(onReply: ProofReplyHandler): ProofTransport {
    const responder = createProofResponder();
    workerReady = true;
    return {
      post(message: ProofOutgoingMessage) {
        const reply = responder.handle(message);
        if (reply) queueMicrotask(() => onReply(reply));
      },
      dispose() {},
    };
  }

  function degrade(reason: string) {
    console.warn("proofing worker", reason);
    transport?.dispose();
    transport = inProcessTransport(onReply);
    outstanding = 0;
    rescanPending = false;
    if (lastResources) transport.post(lastResources);
    cache.clear();
    scheduler.flush();
  }

  function createTransport(): ProofTransport {
    if (io.proofTransport) return io.proofTransport(onReply);
    if (io.useWorker === false || typeof Worker !== "function") {
      return inProcessTransport(onReply);
    }
    try {
      const worker = new Worker(new URL("./proofWorker.ts", import.meta.url), { type: "module" });
      worker.addEventListener("message", (event: MessageEvent<ProofReply>) => onReply(event.data));
      worker.addEventListener("error", (event: ErrorEvent) => degrade(event.message ?? "worker error"));
      setTimeout(() => {
        if (!workerReady) degrade(`no ready within ${PROOF_READY_TIMEOUT_MS}ms`);
      }, PROOF_READY_TIMEOUT_MS);
      return { post: (message: ProofOutgoingMessage) => worker.postMessage(message), dispose: () => worker.terminate() };
    } catch {
      return inProcessTransport(onReply);
    }
  }

  function post(message: ProofOutgoingMessage) {
    transport ??= createTransport();
    transport.post(message);
  }

  function sendResources(patch: Partial<ProofResourcesMessage>) {
    lastResources = {
      ...lastResources,
      ...patch,
      type: PROOF_MESSAGE.resources,
      packVersion: packVersionNow(),
      settingsRevision: settingsCounter,
      personal: [...personal],
      ignoredWords: [...ignored],
      ignoredRules: [...ignoredRules],
      dictionaries: [
        ...(lastResources?.dictionaries ?? []).filter(
          (entry) => !(patch.dictionaries ?? []).some((next) => next.locale === entry.locale),
        ),
        ...(patch.dictionaries ?? []),
      ],
      supplements: [...packs.entries()].map(([locale, pack]) => ({
        locale,
        words: pack ? pack.words : null,
      })),
    };
    post(lastResources);
  }

  function dictionaryUrl(language: string): string | null {
    if (io.dictionaryUrl) return io.dictionaryUrl(language);
    return bundledDictionaryUrl(language);
  }

  function fetchDictionary(language: string): Promise<string> {
    const url = dictionaryUrl(language);
    return url === null ? Promise.reject(new Error("404 Not Found")) : fetchText(url);
  }

  function loadGlossary() {
    if (glossaryState) return;
    glossaryState = "pending";
    fetchDictionary(GLOSSARY_FILE)
      .then((text) => {
        glossaryState = "ready";
        assetsCounter += 1;
        sendResources({ glossaryText: text });
        scheduler.flush();
      })
      .catch((error: unknown) => {
        glossaryState = "ready";
        assetsCounter += 1;
        sendResources({ glossaryText: "" });
        scheduler.flush();
        console.warn("spelling glossary", (error as { message?: unknown } | null)?.message ?? error);
      });
  }

  function requestDictionary(language: string): string {
    const state = assets.get(language);
    if (state) return state;
    assets.set(language, "pending");
    fetchDictionary(language)
      .then((text) => {
        assets.set(language, "ready");
        assetsCounter += 1;
        sendResources({ dictionaries: [{ locale: language, text }] });
        scheduler.flush();
      })
      .catch((error: unknown) => {
        assets.set(language, "unavailable");
        assetsCounter += 1;
        sendResources({ dictionaries: [{ locale: language, unavailable: true }] });
        io.status?.(unavailableLanguageMessage(language), "error");
        scheduler.flush();
        console.warn("spelling dictionary", language, (error as { message?: unknown } | null)?.message ?? error);
      });
    return "pending";
  }

  function windowRows(doc: WasmDocument, pages: SpellWindowPage[]): ProofWindowRow[] {
    const first = pages[0].pageNumber;
    const last = (pages.at(-1) as SpellWindowPage).pageNumber;
    let rows: unknown = [];
    try {
      rows = JSON.parse(doc.proofWindow(first, last));
    } catch {
      return [];
    }
    return Array.isArray(rows) ? (rows.slice(0, MAX_SCAN_PARAGRAPHS) as ProofWindowRow[]) : [];
  }

  function revisionFor(node: string, text: string): number {
    const entry = revisions.get(node);
    if (entry && entry.text === text) {
      revisions.delete(node);
      revisions.set(node, entry);
      return entry.revision;
    }
    const next = { text, revision: (entry?.revision ?? 0) + 1 };
    revisions.delete(node);
    revisions.set(node, next);
    while (revisions.size > MAX_TRACKED_REVISIONS) {
      revisions.delete(revisions.keys().next().value as string);
    }
    return next.revision;
  }

  function expectedKey(part: unknown): string | null {
    return scanned.find((row) => row.part === part)?.key ?? null;
  }

  function languageParts(
    doc: WasmDocument,
    node: string,
    text: string,
    language: string,
  ): { part: string; tag: string; checkText: string }[] {
    if (language) return [{ part: node, tag: language, checkText: text }];
    let spans: { language?: unknown; end: number }[] = [];
    try {
      spans = JSON.parse(doc.languageSpans?.(node) ?? "[]");
    } catch {
      spans = [];
    }
    const tags = [...new Set(spans.map((span) => String(span.language ?? "")))];
    if (tags.length <= 1) return [{ part: node, tag: tags[0] ?? "", checkText: text }];
    const owner: string[] = [];
    let byte = 0;
    let spanIndex = 0;
    for (const ch of text) {
      while (spanIndex < spans.length - 1 && byte >= spans[spanIndex].end) spanIndex += 1;
      const tag = String(spans[spanIndex]?.language ?? "");
      for (let unit = 0; unit < ch.length; unit += 1) owner.push(tag);
      byte += UTF8_ENCODER.encode(ch).length;
    }
    const units = text.split("");
    return tags.map((tag) => ({
      part: `${node}${KEY_SEP}${tag}`,
      tag,
      checkText: units.map((unit, i) => (owner[i] === tag ? unit : " ")).join(""),
    }));
  }

  function runScan() {
    const doc = io.getDoc?.();
    const spelling = io.enabled?.() ?? false;
    const grammar = io.grammarEnabled?.() ?? false;
    if (doc && external?.active()) {
      const pagesNow = io.windowPages?.() ?? [];
      if (pagesNow.length) {
        try {
          external.window(windowRows(doc, pagesNow), pagesNow, io.caret?.() ?? null);
        } catch (error) {
          console.warn("add-in proofing", (error as { message?: unknown } | null)?.message ?? error);
        }
      }
    }
    if (!doc || (!spelling && !grammar)) {
      scanned = [];
      return;
    }
    if (spelling) loadGlossary();
    const pages = io.windowPages?.() ?? [];
    if (!pages.length) {
      scanned = [];
      return;
    }
    const caret = io.caret?.() ?? null;
    const next: SpellScanRow[] = [];
    const ask: SpellAsk[] = [];
    let missing = "";
    let failed = "";

    for (const { node, text = "", language = "" } of windowRows(doc, pages)) {
      if (typeof node !== "string") continue;
      for (const { part, tag: partTag, checkText } of languageParts(doc, node, text, language)) {
        const tag = partTag || io.defaultLanguage?.() || DEFAULT_SPELL_LANGUAGE;
        const locale = dictionaryForLanguage(tag);
        if (!locale) {
          missing = tag;
          continue;
        }
        const spellingUsable =
          spelling && assets.get(locale) === "ready" && glossaryState === "ready";
        if (spelling && requestDictionary(locale) === "unavailable") failed = locale;
        if (!spellingUsable && !grammar) continue;

        const revision = revisionFor(part, checkText);
        const key = proofCacheKey({
          documentId,
          paragraphId: part,
          paragraphRevision: revision,
          locale,
          packVersion: packVersionNow(),
          settingsRevision: settingsRevisionFor(spelling, grammar),
          profileRevision: 0,
        });
        const row: Omit<SpellScanRow, "misspellings"> & { misspellings: SpellEntry[] | null | undefined } = {
          node,
          part,
          text,
          checkText,
          language: locale,
          key,
          misspellings: cache.get(key, checkText) as SpellEntry[] | null | undefined,
        };
        if (!row.misspellings) {
          row.misspellings = [];
          ask.push({
            paragraphId: part,
            paragraphRevision: revision,
            locale,
            text: checkText,
            key,
            spelling: spellingUsable,
          });
        }
        if (caret?.node === node) row.caretOffset = caret.offset;
        next.push(row as SpellScanRow);
      }
    }

    const before = markerSignature(scanned);
    scanned = next;
    unsupportedTag = missing;
    unavailableLanguage = failed;
    if (missing && !reportedUnsupported.has(missing)) {
      reportedUnsupported.add(missing);
      io.status?.(unsupportedLanguageMessage(missing));
    }
    if (markerSignature(scanned) !== before) io.repaint?.();

    if (!ask.length) return;
    if (outstanding && now() - outstandingAt < PROOF_REPLY_GRACE_MS) {
      rescanPending = true;
      scheduler.noteDirty(PROOF_REPLY_GRACE_MS);
      return;
    }
    requestId += 1;
    outstanding = requestId;
    outstandingAt = now();
    post({
      type: PROOF_MESSAGE.check,
      requestId,
      documentId,
      spelling: ask.some((row) => row.spelling),
      grammar,
      paragraphs: ask.map((row) => ({
        paragraphId: row.paragraphId,
        paragraphRevision: row.paragraphRevision,
        locale: row.locale,
        key: row.key,
        text: row.text,
      })),
    });
  }

  function onReply(message: ProofReply | null | undefined) {
    if (!message || typeof message.type !== "string") return;
    if (message.type === PROOF_MESSAGE.ready) {
      if (message.version !== PROOF_PROTOCOL_VERSION) {
        degrade(`protocol ${message.version} != ${PROOF_PROTOCOL_VERSION}`);
        return;
      }
      workerReady = true;
      return;
    }
    if (message.type !== PROOF_MESSAGE.findings) return;
    if (message.requestId === outstanding) outstanding = 0;

    let changed = false;
    for (const result of message.results ?? []) {
      if (!isFreshResult(result, { expectedKey })) continue;
      const row = scanned.find((candidate) => candidate.part === result.paragraphId);
      if (!row) continue;
      const byte = (index: number) => stringIndexToByteOffset(row.text, index);
      row.misspellings = result.findings.map((finding) => ({
        ...finding,
        replacements: finding.replacements.map((replacement) => replacement.text),
        byteStart: byte(finding.start),
        byteEnd: byte(finding.end),
      }));
      cache.set(row.key, row.checkText, row.misspellings);
      changed = true;
    }
    if (changed) {
      io.repaint?.();
      if (findingsListeners.size) {
        const snapshot = currentFindings(null);
        for (const listener of findingsListeners) {
          try {
            listener(snapshot);
          } catch (error) {
            console.warn("proofing findings listener", (error as { message?: unknown } | null)?.message ?? error);
          }
        }
      }
    }
    if (!outstanding && rescanPending) {
      rescanPending = false;
      scheduler.flush();
    }
  }

  function currentFindings(node: string | null): SpellFinding[] {
    const rows = node === null ? scanned : scanned.filter((row) => row.node === node);
    return rows.flatMap((row) =>
      row.misspellings.map((entry) => ({
        node: row.node,
        kind: entry.kind,
        ruleId: entry.ruleId,
        word: entry.word,
        message: entry.message,
        start: entry.byteStart,
        end: entry.byteEnd,
        locale: row.language,
        replacements: entry.replacements ?? [],
      })),
    );
  }

  function markerSignature(paragraphs: SpellScanRow[]): string {
    return paragraphs
      .map(
        (paragraph) =>
          `${paragraph.node}:${paragraph.caretOffset ?? ""}:` +
          paragraph.misspellings.map((m) => `${m.byteStart}-${m.byteEnd}`).join(","),
      )
      .join("|");
  }

  function dismissed(entry: SpellEntry, paragraph: SpellScanRow): boolean {
    return ignoredOnce.has(`${entry.word}${KEY_SEP}${paragraph.text}${KEY_SEP}${entry.start}`);
  }

  function paint() {
    const doc = io.getDoc?.();
    if (!doc) return;
    const caret = io.caret?.() ?? null;
    const marks: { paragraph: SpellScanRow; entry: SpellEntry }[] = [];
    for (const paragraph of scanned) {
      const caretOffset = caret?.node === paragraph.node ? caret.offset : undefined;
      for (const entry of paragraph.misspellings) {
        if (
          caretOffset !== undefined &&
          caretOffset >= entry.byteStart &&
          caretOffset <= entry.byteEnd
        )
          continue;
        if (dismissed(entry, paragraph)) continue;
        if (external?.covers(paragraph.node, entry.byteStart, entry.byteEnd)) continue;
        marks.push({ paragraph, entry });
      }
    }
    const pages = io.windowPages?.() ?? [];
    if (external?.active() && pages.length) external.paint(doc, pages);
    if (!marks.length) return;
    if (!pages.length) return;
    let flat: Int32Array = new Int32Array(0);
    try {
      flat = doc.decorationRectsOnPages(
        pages[0].pageNumber,
        (pages.at(-1) as SpellWindowPage).pageNumber,
        JSON.stringify(
          marks.map(({ paragraph, entry }) => [paragraph.node, entry.byteStart, entry.byteEnd]),
        ),
      );
    } catch {
      return;
    }
    let at = 0;
    for (const { entry } of marks) {
      const count = flat[at] ?? 0;
      const rects = flat.slice(at + 1, at + 1 + count * 5);
      at += 1 + count * 5;
      const grammar = entry.kind === "grammar";
      for (let i = 0; i + 4 < rects.length; i += 5) {
        const el = io.place(
          rects.slice(i, i + 5),
          grammar ? GRAMMAR_MARKER_CLASS : SPELL_MARKER_CLASS,
        );
        if (!el) continue;
        if (grammar) {
          el.dataset.grammarRule = entry.ruleId;
          el.title = entry.message;
        } else {
          el.dataset.spellWord = entry.word;
        }
      }
    }
  }

  function misspellingAt(anchor: { node?: string | null; offset?: unknown } | null | undefined): SpellFlagged | null {
    if (!anchor?.node) return null;
    const offset = Number(anchor.offset) || 0;
    for (const paragraph of scanned) {
      if (paragraph.node !== anchor.node) continue;
      for (const entry of paragraph.misspellings) {
        if (offset < entry.byteStart || offset > entry.byteEnd) continue;
        if (dismissed(entry, paragraph)) continue;
        if (external?.covers(paragraph.node, entry.byteStart, entry.byteEnd)) continue;
        return {
          kind: entry.kind,
          ruleId: entry.ruleId,
          message: entry.message,
          replacements: entry.replacements ?? [],
          suggestionsComplete: entry.suggestionsComplete !== false,
          node: paragraph.node,
          word: entry.word,
          start: entry.byteStart,
          end: entry.byteEnd,
          language: paragraph.language,
          paragraphText: paragraph.text,
          index: entry.start,
        };
      }
    }
    return null;
  }

  function suggestions(flagged: SpellFlagged | null | undefined): string[] {
    return flagged?.replacements ?? [];
  }

  return {
    noteEdited() {
      scheduler.noteDirty();
    },

    noteWindowChanged() {
      scheduler.noteDirty(SPELL_SCROLL_QUIESCE_MS);
    },

    refresh() {
      scheduler.flush();
    },

    paint,
    misspellingAt,
    suggestions,

    setExternal(layer: ProofingLayer | null) {
      external = layer && typeof layer.window === "function" ? layer : null;
      scheduler.flush();
      io.repaint?.();
    },

    setPack({ packId, locale, packVersion, words }: SpellPack) {
      packs.set(locale, { packId, locale, packVersion, words: [...words] });
      sendResources({});
      scheduler.flush();
    },

    removePack(locale: string) {
      if (!packs.get(locale)) return false;
      packs.set(locale, null);
      sendResources({});
      scheduler.flush();
      return true;
    },

    activePacks() {
      return installedPackList().map((pack) => ({
        packId: pack.packId,
        locale: pack.locale,
        packVersion: pack.packVersion,
        words: pack.words.length,
      }));
    },

    packVersion() {
      return packVersionNow();
    },

    scannedNodes() {
      return [...new Set(scanned.map((row) => row.node))];
    },

    findings(node = null) {
      return currentFindings(node);
    },

    subscribe(listener: (findings: SpellFinding[]) => void) {
      if (typeof listener !== "function") return () => {};
      findingsListeners.add(listener);
      return () => findingsListeners.delete(listener);
    },

    ignoreOnce(flagged: SpellFlagged) {
      ignoredOnce.add(`${flagged.word}${KEY_SEP}${flagged.paragraphText}${KEY_SEP}${flagged.index}`);
      io.repaint?.();
    },

    ignoreRule(ruleId: string) {
      ignoredRules.add(ruleId);
      settingsCounter += 1;
      sendResources({});
      scheduler.flush();
    },

    ignoreAll(word: string) {
      ignored.add(word);
      settingsCounter += 1;
      sendResources({});
      scheduler.flush();
    },

    async addToDictionary(word: string) {
      personal.add(word);
      settingsCounter += 1;
      sendResources({});
      scheduler.flush();
      try {
        personalStore ??= await io.openWords?.();
        if (!personalStore) return false;
        await personalStore.add(word);
        return true;
      } catch (error) {
        console.warn("personal dictionary", (error as { message?: unknown } | null)?.message ?? error);
        return false;
      }
    },

    async removeFromDictionary(word: string) {
      personal.delete(word);
      settingsCounter += 1;
      sendResources({});
      scheduler.flush();
      try {
        personalStore ??= await io.openWords?.();
        if (!personalStore) return false;
        await personalStore.remove(word);
        return true;
      } catch (error) {
        console.warn("personal dictionary", (error as { message?: unknown } | null)?.message ?? error);
        return false;
      }
    },

    async clearDictionary() {
      personal = new Set<string>();
      settingsCounter += 1;
      sendResources({});
      scheduler.flush();
      try {
        personalStore ??= await io.openWords?.();
        if (!personalStore) return false;
        await personalStore.clear();
        return true;
      } catch (error) {
        console.warn("personal dictionary", (error as { message?: unknown } | null)?.message ?? error);
        return false;
      }
    },

    async loadPersonal() {
      try {
        personalStore ??= await io.openWords?.();
        if (!personalStore) return;
        personal = new Set(await personalStore.list());
        settingsCounter += 1;
        sendResources({});
        scheduler.flush();
      } catch (error) {
        console.warn("personal dictionary", (error as { message?: unknown } | null)?.message ?? error);
      }
    },

    reset() {
      documentId += 1;
      outstanding = 0;
      rescanPending = false;
      revisions.clear();
      cache.clear();
      ignored = new Set<string>();
      ignoredOnce = new Set<string>();
      ignoredRules = new Set<string>();
      settingsCounter += 1;
      sendResources({});
      scanned = [];
      reportedUnsupported = new Set<string>();
      unsupportedTag = "";
      scheduler.cancel();
      external?.reset?.();
    },

    setEnabled(on: boolean) {
      settingsCounter += 1;
      if (on || io.grammarEnabled?.()) {
        scheduler.flush();
      } else {
        scanned = [];
        scheduler.cancel();
      }
      io.repaint?.();
    },

    statusNote() {
      if (!io.enabled?.()) return "";
      if (unsupportedTag) return unsupportedLanguageMessage(unsupportedTag);
      return unavailableLanguage ? unavailableLanguageMessage(unavailableLanguage) : "";
    },

    scannedCount() {
      return scanned.length;
    },

    personalWords() {
      return [...personal];
    },
  };
}

export const SPELLING_MENU_SUGGESTIONS = 3;

export interface SpellingContextRow {
  id: string;
  label: string;
  group: string;
  note?: boolean;
  emphasis?: boolean;
  enabled?: boolean;
  disabledReason?: string;
  run: () => void;
}

export interface SpellingActions {
  replace: (flagged: SpellFlagged, word: string) => void;
  ignoreOnce: (flagged: SpellFlagged) => void;
  ignoreAll: (word: string) => void;
  addToDictionary: (word: string) => unknown;
  ignoreRule: (ruleId: string) => void;
}

export function spellingContextCommands(
  flagged: SpellFlagged,
  suggestions: string[],
  actions: SpellingActions,
  blockedReason = "",
): SpellingContextRow[] {
  if (flagged.kind === "grammar")
    return grammarContextCommands(flagged, suggestions, actions, blockedReason);
  const rows: SpellingContextRow[] = [];
  if (suggestions.length === 0) {
    const searched = flagged.suggestionsComplete !== false;
    rows.push({
      id: "spell.noSuggestions",
      label: searched ? "No spelling suggestions" : "Suggestions are not ready yet",
      group: "spelling",
      note: true,
      disabledReason: searched
        ? `“${flagged.word}” is not in the dictionary and nothing close to it is`
        : `“${flagged.word}” is not in the dictionary; the search for alternatives has not finished`,
      run: () => {},
    });
  } else if (blockedReason) {
    rows.push({ id: "spell.blocked", label: blockedReason, group: "spelling", note: true, run: () => {} });
  } else {
    suggestions.slice(0, SPELLING_MENU_SUGGESTIONS).forEach((word, index) => {
      rows.push({
        id: `spell.suggestion.${index}`,
        label: word,
        group: "spelling",
        emphasis: true,
        run: () => actions.replace(flagged, word),
      });
    });
  }
  rows.push(
    {
      id: "spell.ignoreOnce",
      label: "Ignore",
      group: "spellingDismiss",
      run: () => actions.ignoreOnce(flagged),
    },
    {
      id: "spell.ignoreAll",
      label: "Ignore all",
      group: "spellingDismiss",
      run: () => actions.ignoreAll(flagged.word),
    },
    {
      id: "spell.addToDictionary",
      label: "Add to dictionary",
      group: "spellingDismiss",
      run: () => actions.addToDictionary(flagged.word),
    },
  );
  return rows;
}

export function grammarContextCommands(
  flagged: SpellFlagged,
  replacements: string[],
  actions: SpellingActions,
  blockedReason = "",
): SpellingContextRow[] {
  const rows: SpellingContextRow[] = [
    {
      id: "grammar.explain",
      label: flagged.message,
      group: "spelling",
      note: true,
      disabledReason: flagged.message,
      run: () => {},
    },
  ];
  replacements.forEach((text, index) => {
    rows.push({
      id: `grammar.suggestion.${index}`,
      label: text,
      group: "spelling",
      enabled: !blockedReason,
      disabledReason: blockedReason,
      run: () => actions.replace(flagged, text),
    });
  });
  rows.push({
    id: "grammar.ignoreRule",
    label: "Ignore this rule",
    group: "spellingDismiss",
    run: () => actions.ignoreRule(flagged.ruleId),
  });
  return rows;
}
