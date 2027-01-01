// SPDX-License-Identifier: Apache-2.0

import { t } from "./i18n";
import { defineModal } from "./modal";
import { commit, currentScope, defineLocal, defineSlice } from "./scope";
import { PACK_REFUSAL, PACK_SIZE_CEILING_BYTES } from "./proofPacks";
import type { PackRecord } from "./proofPacks";
import type { Proofing } from "./proofSdk";

export interface OfferedManifest {
  locale?: unknown;
  assets?: { bytes: number }[];
}

export interface ProofLanguagesModal {
  open(): void;
  close(reason: string): void;
  readonly isOpen: boolean;
}

export type ActivatedPack = Omit<PackRecord, "words"> & { words: string[] };

export interface ProofLanguagesIo {
  sdk: Proofing;
  catalogue?: () => Promise<OfferedManifest[] | null | undefined> | OfferedManifest[] | null | undefined;
  baseLanguages?: () => Iterable<string>;
  activeLocale?: () => string;
  onPackChange?: (record: ActivatedPack | null, locale?: string) => void;
  status?: (text: string, kind: string) => void;
  registerModal?(
    el: HTMLElement,
    options: { initialFocus: () => HTMLElement | null; fallbackFocus: ProofLanguagesIo["fallbackFocus"] },
  ): ProofLanguagesModal;
  fallbackFocus?: () => HTMLElement | null;
}

export interface ProofLanguages {
  open(): Promise<void> | void;
  close(): void;
  isOpen(): boolean;
  refresh?: () => Promise<void>;
}

export interface ProofLanguageRowView {
  locale: string;
  name: string;
  state: string;
  size: string;
  action: string;
  actionLabel: string;
  disabled: boolean;
  title: string | null;
}

export const proofLanguagesSlice = defineSlice("proofLanguages", () => ({
  rows: null as readonly ProofLanguageRowView[] | null,
  note: "",
  noteError: false,
}));

export const proofLanguagesActions = defineLocal("proofLanguagesActions", () => ({ byLocale: new Map<string, () => void>() }));

export interface RefusalLike {
  code?: unknown;
  messageKey?: string;
  detail?: Readonly<Record<string, unknown>>;
}

export const PACK_REFUSAL_KEYS: Readonly<Record<string, string>> = Object.freeze({
  [PACK_REFUSAL.hostRefused]: "proofPack.refusal.hostRefused",
  [PACK_REFUSAL.manifest]: "proofPack.refusal.manifest",
  [PACK_REFUSAL.schema]: "proofPack.refusal.schema",
  [PACK_REFUSAL.locale]: "proofPack.refusal.locale",
  [PACK_REFUSAL.engineApi]: "proofPack.refusal.schema",
  [PACK_REFUSAL.assetUrl]: "proofPack.refusal.assetUrl",
  [PACK_REFUSAL.tooLarge]: "proofPack.refusal.tooLarge",
  [PACK_REFUSAL.quota]: "proofPack.refusal.quota",
  [PACK_REFUSAL.network]: "proofPack.refusal.network",
  [PACK_REFUSAL.cancelled]: "proofPack.refusal.cancelled",
  [PACK_REFUSAL.digest]: "proofPack.refusal.digest",
  [PACK_REFUSAL.bounds]: "proofPack.refusal.bounds",
  [PACK_REFUSAL.format]: "proofPack.refusal.format",
  [PACK_REFUSAL.selfTest]: "proofPack.refusal.selfTest",
  [PACK_REFUSAL.storage]: "proofPack.refusal.storage",
  [PACK_REFUSAL.notPublished]: "proofPack.refusal.notPublished",
  [PACK_REFUSAL.notInstalled]: "proofPack.refusal.notInstalled",
});

export function refusalSentence(refusal: RefusalLike | null | undefined): string {
  const key = PACK_REFUSAL_KEYS[refusal?.code as string] ?? refusal?.messageKey ?? "";
  if (!key) return String(refusal?.code ?? "");
  return t(key, {
    limit: Math.round(PACK_SIZE_CEILING_BYTES / (1024 * 1024)),
    ...(refusal?.detail ?? {}),
  });
}

export function megabytes(bytes: unknown): number {
  return Math.max(0.1, Math.round((Number(bytes) || 0) / (1024 * 1024) * 10) / 10);
}

export function languageName(tag: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale || "en"], { type: "language" }).of(tag) || tag;
  } catch {
    return tag;
  }
}

export function createProofLanguages(io: ProofLanguagesIo): ProofLanguages {
  const scope = currentScope();

  const modal = defineModal("proofLanguages", {
    fallbackFocus: io.fallbackFocus,
  }, scope);

  const progress = new Map<string, number>();
  let offered: OfferedManifest[] | null = null;

  function say(text: string, kind = "") {
    proofLanguagesSlice.set(scope, { note: text, noteError: kind === "error" });
    io.status?.(text, kind);
  }

  function manifestFor(locale: string): OfferedManifest | null {
    return (offered ?? []).find((entry) => entry?.locale === locale) ?? null;
  }

  function buildRow(
    locale: string,
    installed: Awaited<ReturnType<Proofing["installedPacks"]>>[number] | null,
    actions: Map<string, () => void>,
  ): ProofLanguageRowView {
    const manifest = manifestFor(locale);
    const running = progress.get(locale);
    const name = languageName(locale, io.activeLocale?.() ?? "en");

    let state: string;
    if (running !== undefined) {
      state = t("proofLanguages.installing", { percent: Math.round(running * 100) });
    } else if (installed) {
      state = t("proofLanguages.installedWords", { count: installed.words });
    } else if (manifest) {
      state = t("proofLanguages.notInstalled");
    } else {
      state = t("proofLanguages.builtIn");
    }

    const bytes = installed?.bytes ?? manifest?.assets?.reduce((sum, a) => sum + a.bytes, 0) ?? 0;
    const size = bytes ? t("proofLanguages.megabytes", { size: megabytes(bytes) }) : "—";

    let action: string;
    let actionLabel: string;
    let disabled = false;
    let title: string | null = null;
    if (running !== undefined) {
      action = t("proofLanguages.cancel");
      actionLabel = t("proofLanguages.cancelLanguage", { language: name });
      actions.set(locale, () => cancel(locale));
    } else if (installed) {
      action = t("proofLanguages.remove");
      actionLabel = t("proofLanguages.removeLanguage", { language: name });
      actions.set(locale, () => void remove(locale, installed.packId, name));
    } else {
      action = t("proofLanguages.install");
      actionLabel = t("proofLanguages.installLanguage", { language: name });
      if (!manifest) {
        disabled = true;
        title = t("proofPack.refusal.notPublished");
      } else {
        actions.set(locale, () => void install(locale, manifest, name));
      }
    }
    return { locale, name, state, size, action, actionLabel, disabled, title };
  }

  async function refresh(): Promise<void> {
    const installed = await io.sdk.installedPacks();
    const byLocale = new Map(installed.map((pack) => [pack.locale, pack]));
    const locales = new Set<string>([
      ...(io.baseLanguages?.() ?? []),
      ...(offered ?? []).map((entry) => entry.locale as string),
      ...byLocale.keys(),
    ]);
    const actions = new Map<string, () => void>();
    const rows = [...locales].sort().map((locale) => buildRow(locale, byLocale.get(locale) ?? null, actions));
    proofLanguagesActions(scope).byLocale = actions;
    commit(() => proofLanguagesSlice.set(scope, { rows }));
  }

  async function install(locale: string, manifest: OfferedManifest, label: string) {
    progress.set(locale, 0);
    await refresh();
    const result = await io.sdk.installPack({
      locale,
      manifest,
      onProgress: (step, info) => {
        if (step !== "fetch" || !info?.total) return;
        progress.set(locale, Math.min(1, ((info.loaded as number | undefined) ?? 0) / (info.total as number)));
        void refresh();
      },
    });
    progress.delete(locale);
    if (!result.ok) {
      await refresh();
      say(refusalSentence(result), "error");
      return;
    }
    const words = await io.sdk.packWords(result.pack.packId);
    io.onPackChange?.({ ...result.pack, words });
    await refresh();
    say(t("proofLanguages.installedLanguage", { language: label }));
  }

  async function remove(locale: string, packId: string, label: string) {
    const result = await io.sdk.removePack(packId);
    if (!result.ok) {
      say(refusalSentence(result), "error");
      return;
    }
    io.onPackChange?.(null, locale);
    await refresh();
    say(t("proofLanguages.removedLanguage", { language: label }));
  }

  function cancel(locale: string) {
    if (!io.sdk.cancelInstall(locale)) return;
    progress.delete(locale);
    void refresh();
    say(t("proofPack.refusal.cancelled"));
  }

  return {
    async open() {
      if (offered === null) {
        try {
          offered = (await io.catalogue?.()) ?? [];
        } catch (error) {
          offered = [];
          console.warn("proofing catalogue", (error as { message?: unknown } | null | undefined)?.message ?? error);
        }
      }
      await refresh();
      proofLanguagesSlice.set(scope, { note: "", noteError: false });
      if (!(await io.sdk.storageAvailable())) {
        say(t("proofLanguages.storageUnavailable"), "error");
      }
      modal.open();
    },
    close() {
      modal.close("close");
    },
    isOpen: () => modal.isOpen,
    refresh,
  };
}
