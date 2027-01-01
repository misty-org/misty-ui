// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { openProofStore } from "./proofStore";
import { configureProofing } from "./proofSdk";
import type { ProofCatalogueEntry } from "./proofSdk";
import { createProofLanguages } from "./proofLanguages";
import type { ActivatedPack, OfferedManifest, ProofLanguagesIo } from "./proofLanguages";
import { createSpellChecker } from "./spellCheck";
import type { SpellCheckerIo, SpellFlagged, SpellWindowPage } from "./spellCheck";
import { SPELL_LANGUAGES } from "./spelling";
import { t } from "./i18n";
import { packAssetUrl } from "./assetUrls";
import { sha256Hex as digestHex } from "./webCrypto";

export interface ProofingChromePage extends Partial<SpellWindowPage> {
  overlay?: HTMLElement | null;
}

export interface ProofingChromeIo {
  getDoc: () => WasmDocument | null;
  pages: () => readonly ProofingChromePage[];
  pageWindow: () => { first: number; last: number };
  place: SpellCheckerIo["place"];
  caret: () => { node: string; offset: number } | null;
  preference: (key: string) => unknown;
  setPreference: (key: string, value: unknown) => void;
  toggles?: () => { spell: HTMLElement | null; grammar: HTMLElement | null };
  status: (text: string, kind?: string) => void;
  repaint?: () => void;
  redraw: () => void;
  reflect: () => void;
  openWords: SpellCheckerIo["openWords"];
  runEdit: (edit: () => EditResult, options?: { gate: boolean }) => unknown;
  reviewMode?: () => string;
  registerModal: ProofLanguagesIo["registerModal"];
  fallbackFocus?: ProofLanguagesIo["fallbackFocus"];
  activeLocale?: () => string;
  indexedDB?: IDBFactory | null;
  origin?: () => string;
}

type CatalogueManifest = ProofCatalogueEntry & OfferedManifest;

async function sha256Hex(bytes: Uint8Array | ArrayBuffer | ArrayLike<number>): Promise<string> {
  return digestHex(bytes instanceof Uint8Array || bytes instanceof ArrayBuffer ? bytes : new Uint8Array(bytes));
}

export function createProofingChrome(io: ProofingChromeIo) {
  const checker = createSpellChecker({
    getDoc: io.getDoc,
    windowPages: () => {
      const window_ = io.pageWindow();
      const all = io.pages();
      const inWindow: ProofingChromePage[] = [];
      for (let i = window_.first; i <= window_.last; i += 1) {
        const page = all[i];
        if (page?.overlay) inWindow.push(page);
      }
      return inWindow as SpellWindowPage[];
    },
    place: io.place,
    caret: io.caret,
    enabled: () => io.preference("spellCheck") !== false,
    grammarEnabled: () => io.preference("grammarCheck") !== false,
    defaultLanguage: () => (io.preference("spellLanguage") as string) || "en-US",
    status: io.status,
    repaint: io.repaint,
    openWords: io.openWords,
  });

  function packUrl(url: string): string {
    if (/^https?:/.test(url)) return url;
    const bundled = packAssetUrl(url);
    if (bundled === null) throw new Error("404 Not Found");
    return bundled;
  }

  const sdk = configureProofing({
    network: {
      async fetchAsset(url: string, { signal }: { signal?: AbortSignal } = {}) {
        const response = await fetch(packUrl(url), { signal });
        if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
        const buffer = await response.arrayBuffer();
        return { bytes: new Uint8Array(buffer), text: new TextDecoder().decode(buffer) };
      },
      async estimate() {
        try {
          return (await navigator.storage?.estimate?.()) ?? null;
        } catch {
          return null;
        }
      },
    },
    storage: { open: () => openProofStore({ indexedDB: io.indexedDB }) },
    digest: sha256Hex,
    permit: () => true,
    catalogue: () => fetchCatalogue(),
    coordinator: checker,
    origin: io.origin?.() ?? "",
    now: () => Date.now(),
  });

  function applyPack(record: ActivatedPack | null, locale = "") {
    if (record) checker.setPack(record);
    else checker.removePack(locale);
    io.repaint?.();
  }

  const languages = createProofLanguages({
    sdk,
    catalogue: () => fetchCatalogue(),
    baseLanguages: () => SPELL_LANGUAGES,
    activeLocale: io.activeLocale,
    onPackChange: applyPack,
    status: io.status,
    registerModal: io.registerModal,
    fallbackFocus: io.fallbackFocus,
  });

  let catalogueOnce: Promise<CatalogueManifest[]> | null = null;
  function fetchCatalogue(): Promise<CatalogueManifest[]> {
    catalogueOnce ??= (async () => {
      const response = await fetch(packUrl("packs/index.json"));
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return ((await response.json()) as { packs?: CatalogueManifest[] }).packs ?? [];
    })();
    return catalogueOnce;
  }

  async function loadInstalledPacks() {
    try {
      for (const pack of await sdk.installedPacks()) {
        const words = await sdk.packWords(pack.packId);
        if (words.length) checker.setPack({ ...pack, words });
      }
    } catch (error) {
      console.warn("proofing packs", (error as { message?: unknown } | null)?.message ?? error);
    }
  }
  void loadInstalledPacks();

  return {
    checker,
    sdk,

    replaceMisspelling(flagged: SpellFlagged, word: string) {
      const doc = io.getDoc();
      if (!doc) return;
      if (io.reviewMode?.() === "suggesting") {
        void io.runEdit(() => doc.suggestReplace(flagged.node, flagged.start, flagged.end, word, undefined, new Date().toISOString()));
        return;
      }
      void io.runEdit(
        () => doc.replaceRanges([flagged.node], Uint32Array.from([flagged.start]), [flagged.node], Uint32Array.from([flagged.end]), word),
        { gate: true },
      );
    },

    setSpellCheckEnabled(enabled: boolean) {
      io.setPreference("spellCheck", enabled);
      const toggle = io.toggles?.().spell;
      if (toggle) (toggle as HTMLInputElement).checked = enabled;
      checker.setEnabled(enabled);
      io.status(enabled ? t("proofing.spellCheckOn") : t("proofing.spellCheckOff"));
      io.reflect();
    },

    setGrammarCheckEnabled(enabled: boolean) {
      io.setPreference("grammarCheck", enabled);
      const toggle = io.toggles?.().grammar;
      if (toggle) (toggle as HTMLInputElement).checked = enabled;
      checker.refresh();
      io.redraw();
      io.status(enabled ? t("proofing.grammarCheckOn") : t("proofing.grammarCheckOff"));
      io.reflect();
    },

    openLanguages() {
      void languages.open();
    },

    languages,
  };
}
