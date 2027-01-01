// SPDX-License-Identifier: Apache-2.0

import { PACK_REFUSAL, createPackInstaller, packRefusal } from "./proofPacks";
import type {
  PackInstallerEffects,
  PackInstallRefusal,
  PackInstallSuccess,
  PackRefusal,
} from "./proofPacks";
import type { InstalledPack, ProofStore } from "./proofStore";

export interface ProofSdkRefusal {
  readonly ok: false;
  readonly code: string;
  readonly messageKey: string;
  readonly detail: Readonly<Record<string, unknown>>;
}

export interface ProofCoordinator {
  subscribe?(listener: (findings: unknown) => void): () => void;
  refresh?(): void;
  scannedNodes?(): unknown[];
  findings?(node: unknown): unknown[];
}

export interface ProofNetwork {
  fetchAsset?: PackInstallerEffects["fetchAsset"];
  estimate?: PackInstallerEffects["estimate"];
}

export interface ProofStorage {
  open?(): Promise<ProofStore> | ProofStore;
}

export type ProofCatalogueEntry = { locale?: unknown } & Record<string, unknown>;

export interface ProofingOptions {
  network?: ProofNetwork;
  storage?: ProofStorage;
  digest?: PackInstallerEffects["digest"] | null;
  permit?: PackInstallerEffects["permit"] | null;
  catalogue?: () =>
    | Promise<(ProofCatalogueEntry | null | undefined)[] | null | undefined>
    | (ProofCatalogueEntry | null | undefined)[]
    | null
    | undefined;
  coordinator?: ProofCoordinator | null;
  origin?: string;
  allowedOrigins?: string[];
  now?: () => number;
}

export interface ProofInstallRequest {
  locale?: string;
  manifest?: unknown;
  onProgress?: ((step: string, info: Record<string, unknown>) => void) | null;
}

export interface Proofing {
  storageAvailable(): Promise<boolean>;
  installedPacks(): Promise<InstalledPack[]>;
  packWords(packId: string): Promise<string[]>;
  installPack(
    request?: ProofInstallRequest,
  ): Promise<ProofSdkRefusal | PackRefusal | PackInstallSuccess | PackInstallRefusal>;
  cancelInstall(locale: string): boolean;
  removePack(
    packId: string,
  ): Promise<ProofSdkRefusal | PackRefusal | { readonly ok: true; readonly packId: string }>;
  rollbackPack(
    locale: string,
  ): Promise<
    | ProofSdkRefusal
    | PackRefusal
    | { readonly ok: true; readonly locale: string; readonly packVersion: string }
  >;
  checkRange(request?: {
    node?: unknown;
  }): Promise<ProofSdkRefusal | { readonly ok: true; readonly findings: unknown[] }>;
  checkDocument(): Promise<ProofSdkRefusal>;
  onFindings(listener: (findings: unknown) => void): () => boolean | void;
  dispose(): void;
}

function errorText(error: unknown): unknown {
  return (error as { message?: unknown } | null | undefined)?.message ?? error;
}

export const PROOF_SDK_REFUSAL = Object.freeze({
  wholeDocument: "whole-document",
  outsideWindow: "outside-window",
  notConfigured: "not-configured",
  disposed: "disposed",
} as const);

export const PROOF_SDK_REFUSAL_KEYS: Readonly<Record<string, string>> = Object.freeze({
  [PROOF_SDK_REFUSAL.wholeDocument]: "proofDocument.notAvailable",
  [PROOF_SDK_REFUSAL.outsideWindow]: "proofDocument.outsideWindow",
  [PROOF_SDK_REFUSAL.notConfigured]: "proofDocument.notConfigured",
  [PROOF_SDK_REFUSAL.disposed]: "proofDocument.disposed",
});

function sdkRefusal(code: string, detail: Record<string, unknown> = {}): ProofSdkRefusal {
  return Object.freeze({
    ok: false,
    code,
    messageKey: PROOF_SDK_REFUSAL_KEYS[code] ?? "",
    detail: Object.freeze({ ...detail }),
  });
}

export function configureProofing(options: ProofingOptions = {}): Proofing {
  const {
    network = {},
    storage = {},
    digest = null,
    permit = null,
    catalogue = () => [],
    coordinator = null,
    origin = "",
    allowedOrigins = [],
    now = () => 0,
  } = options;

  const listeners = new Set<(findings: unknown) => void>();
  let unsubscribeCoordinator: (() => void) | null = null;
  let store: ProofStore | null = null;
  let disposed = false;
  const inFlight = new Map<string | undefined, AbortController>();

  if (coordinator?.subscribe) {
    unsubscribeCoordinator = coordinator.subscribe((findings: unknown) => {
      for (const listener of listeners) {
        try {
          listener(findings);
        } catch (error) {
          console.warn("proofing listener", errorText(error));
        }
      }
    });
  }

  async function openStore(): Promise<ProofStore | null> {
    if (store) return store;
    if (!storage.open) return null;
    try {
      store = await storage.open();
    } catch (error) {
      console.warn("proofing store", errorText(error));
      store = null;
    }
    return store;
  }

  async function manifestFor(locale: string | undefined): Promise<ProofCatalogueEntry | null> {
    const offered = (await catalogue()) ?? [];
    return offered.find((entry) => entry?.locale === locale) ?? null;
  }

  return {
    async storageAvailable() {
      return (await openStore()) !== null;
    },

    async installedPacks() {
      const opened = await openStore();
      if (!opened) return [];
      try {
        return await opened.installed();
      } catch (error) {
        console.warn("proofing store", errorText(error));
        return [];
      }
    },

    async packWords(packId: string) {
      const opened = await openStore();
      if (!opened) return [];
      try {
        return await opened.words(packId);
      } catch (error) {
        console.warn("proofing store", errorText(error));
        return [];
      }
    },

    async installPack({ locale, manifest = null, onProgress = null }: ProofInstallRequest = {}) {
      if (disposed) return sdkRefusal(PROOF_SDK_REFUSAL.disposed);
      const resolved = manifest ?? (await manifestFor(locale));
      if (!resolved) {
        return packRefusal(PACK_REFUSAL.notPublished, "resolve", { locale });
      }
      const opened = await openStore();
      if (!opened) {
        return packRefusal(PACK_REFUSAL.storage, "prepare", { locale });
      }
      if (!network.fetchAsset || !digest) {
        return packRefusal(PACK_REFUSAL.network, "fetch", { locale });
      }
      inFlight.get(locale)?.abort();
      const controller = new AbortController();
      inFlight.set(locale, controller);
      const installer = createPackInstaller({
        permit: permit ?? undefined,
        estimate: network.estimate,
        fetchAsset: network.fetchAsset,
        digest: digest!,
        store: {
          stage: (record) => opened.stage(record),
          activate: (record) => opened.activate(record, now()),
          discard: (packId) => opened.discard(packId),
        },
        onStep: (step, info) => onProgress?.(step, info),
      });
      try {
        return await installer.run({
          locale,
          manifest: resolved,
          origin,
          allowedOrigins,
          signal: controller.signal,
        });
      } finally {
        if (inFlight.get(locale) === controller) inFlight.delete(locale);
      }
    },

    cancelInstall(locale: string) {
      const controller = inFlight.get(locale);
      if (!controller) return false;
      controller.abort();
      inFlight.delete(locale);
      return true;
    },

    async removePack(packId: string) {
      if (disposed) return sdkRefusal(PROOF_SDK_REFUSAL.disposed);
      const opened = await openStore();
      if (!opened) return packRefusal(PACK_REFUSAL.storage, "activate", { packId });
      let removed = false;
      try {
        removed = await opened.remove(packId);
      } catch (error) {
        return packRefusal(PACK_REFUSAL.storage, "activate", {
          packId,
          cause: String(errorText(error) ?? ""),
        });
      }
      return removed
        ? Object.freeze({ ok: true, packId })
        : packRefusal(PACK_REFUSAL.notInstalled, "resolve", { packId });
    },

    async rollbackPack(locale: string) {
      if (disposed) return sdkRefusal(PROOF_SDK_REFUSAL.disposed);
      const opened = await openStore();
      if (!opened) return packRefusal(PACK_REFUSAL.storage, "activate", { locale });
      const version = await opened.rollback(locale);
      return version
        ? Object.freeze({ ok: true, locale, packVersion: version })
        : packRefusal(PACK_REFUSAL.notInstalled, "resolve", { locale });
    },

    async checkRange({ node = null }: { node?: unknown } = {}) {
      if (disposed) return sdkRefusal(PROOF_SDK_REFUSAL.disposed);
      if (!coordinator) return sdkRefusal(PROOF_SDK_REFUSAL.notConfigured);
      coordinator.refresh?.();
      const scanned = coordinator.scannedNodes?.() ?? [];
      if (node !== null && !scanned.includes(node)) {
        return sdkRefusal(PROOF_SDK_REFUSAL.outsideWindow, { node });
      }
      return Object.freeze({ ok: true, findings: coordinator.findings?.(node) ?? [] });
    },

    async checkDocument() {
      if (disposed) return sdkRefusal(PROOF_SDK_REFUSAL.disposed);
      return sdkRefusal(PROOF_SDK_REFUSAL.wholeDocument);
    },

    onFindings(listener: (findings: unknown) => void) {
      if (typeof listener !== "function") return () => {};
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    dispose() {
      disposed = true;
      listeners.clear();
      unsubscribeCoordinator?.();
      unsubscribeCoordinator = null;
      for (const controller of inFlight.values()) controller.abort();
      inFlight.clear();
      store?.close?.();
      store = null;
    },
  };
}
