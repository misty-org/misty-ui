// SPDX-License-Identifier: Apache-2.0

import { BASIC_PACK_VERSION } from "./proofProtocol";

export interface PackRefusal {
  readonly ok: false;
  readonly code: string;
  readonly step: string;
  readonly detail: Readonly<Record<string, unknown>>;
}

export interface PackAsset {
  readonly id: string;
  readonly url: string;
  readonly bytes: number;
  readonly sha256: string;
  readonly format: string;
}

export interface PackProvenance {
  readonly name: string;
  readonly version: string;
  readonly license: string;
  readonly url: string;
}

export interface PackSelfTestExamples {
  readonly known: readonly unknown[];
  readonly unknown: readonly unknown[];
}

export interface PackManifest {
  readonly schemaVersion: number;
  readonly packId: string;
  readonly locale: string;
  readonly packVersion: string;
  readonly engineApiRange: string;
  readonly capabilities: readonly string[];
  readonly assets: readonly PackAsset[];
  readonly provenance: readonly PackProvenance[];
  readonly selfTest: PackSelfTestExamples;
}

export interface PackUrlPolicy {
  origin?: string;
  allowedOrigins?: string[];
}

export interface PackManifestOptions extends PackUrlPolicy {
  locale?: string;
}

export interface PackStorageEstimate {
  quota?: unknown;
  usage?: unknown;
}

export interface PackQuotaPlan {
  readonly ok: true;
  readonly measured: boolean;
  readonly bytes: number;
  readonly freeBytes?: number;
}

export interface PackRecord {
  readonly packId: string;
  readonly locale: string;
  readonly packVersion: string;
  readonly bytes: number;
  readonly capabilities: readonly string[];
  readonly provenance: readonly PackProvenance[];
  readonly words: readonly string[];
}

export interface PackFetchResult {
  bytes: ArrayBuffer | ArrayBufferView | { byteLength?: number; length?: number };
  text?: string;
}

export interface PackInstallerStore {
  stage?(record: PackRecord): Promise<void> | void;
  activate?(record: PackRecord): Promise<void> | void;
  discard?(packId: string): Promise<void> | void;
}

export interface PackInstallerEffects {
  permit?(request: { locale: string; packId: string; bytes: number }): Promise<boolean> | boolean;
  estimate?(): Promise<PackStorageEstimate | null | undefined> | PackStorageEstimate | null | undefined;
  fetchAsset(
    url: string,
    options: { signal?: AbortSignal; onProgress: (loaded: number) => void },
  ): Promise<PackFetchResult | null | undefined>;
  digest(bytes: PackFetchResult["bytes"]): Promise<unknown> | unknown;
  store?: PackInstallerStore;
  onStep?(step: string, info: Record<string, unknown>): void;
}

export interface PackInstallRequest extends PackUrlPolicy {
  manifest: unknown;
  locale?: string;
  signal?: AbortSignal;
}

export type PackTraceEntry = Readonly<{ step: string } & Record<string, unknown>>;

export interface PackInstallSuccess {
  readonly ok: true;
  readonly pack: PackRecord;
  readonly words: Set<string>;
  readonly trace: readonly PackTraceEntry[];
}

export type PackInstallRefusal = PackRefusal & { readonly trace: readonly PackTraceEntry[] };

export interface PackInstaller {
  steps: typeof PACK_STEPS;
  trace: PackTraceEntry[];
  run(request: PackInstallRequest): Promise<PackInstallSuccess | PackInstallRefusal>;
}

interface PackInstallState {
  ok?: never;
  manifest: PackManifest | null;
  bytes?: number;
  plan?: PackQuotaPlan;
  fetched?: (PackFetchResult & { asset: PackAsset })[];
  words?: Set<string>;
  record?: PackRecord;
}

type PackStepOutcome = PackInstallState | PackRefusal;

type PackStepName = (typeof PACK_STEPS)[number];

type ManifestFields = Record<string, unknown>;

function errorText(error: unknown): string {
  return String((error as { message?: unknown } | null | undefined)?.message ?? error ?? "");
}

function byteLength(bytes: PackFetchResult["bytes"]): number {
  const sized = bytes as { byteLength?: number; length?: number };
  return sized.byteLength ?? sized.length ?? 0;
}

export const PACK_SCHEMA_VERSION = 1;

export const PACK_ENGINE_API = 1;

export const PACK_SIZE_CEILING_BYTES = 50 * 1024 * 1024;

export const PACK_QUOTA_HEADROOM_BYTES = 8 * 1024 * 1024;

export const PACK_ASSET_FORMATS: readonly string[] = Object.freeze(["words-plain-1"]);

export const PACK_CAPABILITIES: readonly string[] = Object.freeze(["spelling", "grammar", "context", "consistency"]);

export const PACK_SUPPORTED_CAPABILITIES: readonly string[] = Object.freeze(["spelling"]);

export const PACK_REFUSAL = Object.freeze({
  hostRefused: "host-refused",
  manifest: "manifest",
  schema: "schema",
  locale: "locale",
  engineApi: "engine-api",
  assetUrl: "asset-url",
  tooLarge: "too-large",
  quota: "quota",
  network: "network",
  cancelled: "cancelled",
  digest: "digest",
  bounds: "bounds",
  format: "format",
  selfTest: "self-test",
  storage: "storage",
  notPublished: "not-published",
  notInstalled: "not-installed",
} as const);

export const PACK_STEPS = Object.freeze([
  "resolve",
  "budget",
  "fetch",
  "verify",
  "prepare",
  "selfTest",
  "activate",
  "cleanup",
] as const);

export function packRefusal(code: string, step = "", detail: Record<string, unknown> = {}): PackRefusal {
  return Object.freeze({ ok: false, code, step, detail: Object.freeze({ ...detail }) });
}

function isByteCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

const SHA256_HEX = /^[0-9a-f]{64}$/;

export function engineApiAdmits(range: unknown, api: number = PACK_ENGINE_API): boolean {
  if (!isNonEmptyString(range)) return false;
  const exact = /^(\d+)$/.exec(range.trim());
  if (exact) return Number(exact[1]) === api;
  const span = /^(\d+)\s*-\s*(\d+)$/.exec(range.trim());
  if (!span) return false;
  const low = Number(span[1]);
  const high = Number(span[2]);
  return low <= high && api >= low && api <= high;
}

export function assetUrlAllowed(url: unknown, { origin = "", allowedOrigins = [] }: PackUrlPolicy = {}): boolean {
  if (!isNonEmptyString(url)) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)) {
    let parsed: URL | null = null;
    try {
      parsed = new URL(url);
    } catch {
      return false;
    }
    if (parsed.protocol !== "https:") return false;
    const permitted = new Set([origin, ...allowedOrigins].filter(Boolean));
    return permitted.has(parsed.origin);
  }
  if (url.startsWith("//")) return false;
  return true;
}

export function validateManifest(
  raw: unknown,
  { locale = "", origin = "", allowedOrigins = [] }: PackManifestOptions = {},
): PackRefusal | { readonly ok: true; readonly manifest: PackManifest } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "manifest" });
  }
  const manifest = raw as ManifestFields;
  if (manifest.schemaVersion !== PACK_SCHEMA_VERSION) {
    return packRefusal(PACK_REFUSAL.schema, "resolve", {
      declared: manifest.schemaVersion,
      supported: PACK_SCHEMA_VERSION,
    });
  }
  for (const field of ["packId", "locale", "packVersion", "engineApiRange"]) {
    if (!isNonEmptyString(manifest[field])) {
      return packRefusal(PACK_REFUSAL.manifest, "resolve", { field });
    }
  }
  if (locale && manifest.locale !== locale) {
    return packRefusal(PACK_REFUSAL.locale, "resolve", {
      declared: manifest.locale,
      wanted: locale,
    });
  }
  if (!engineApiAdmits(manifest.engineApiRange)) {
    return packRefusal(PACK_REFUSAL.engineApi, "resolve", {
      declared: manifest.engineApiRange,
      api: PACK_ENGINE_API,
    });
  }
  const capabilities = manifest.capabilities;
  if (!Array.isArray(capabilities) || capabilities.length === 0) {
    return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "capabilities" });
  }
  for (const capability of capabilities) {
    if (!PACK_CAPABILITIES.includes(capability as string)) {
      return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "capabilities" });
    }
    if (!PACK_SUPPORTED_CAPABILITIES.includes(capability as string)) {
      return packRefusal(PACK_REFUSAL.format, "resolve", { capability });
    }
  }
  if (!Array.isArray(manifest.assets) || manifest.assets.length === 0) {
    return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "assets" });
  }
  const seen = new Set<string>();
  for (const asset of manifest.assets as ManifestFields[]) {
    if (!asset || typeof asset !== "object") {
      return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "assets" });
    }
    if (!isNonEmptyString(asset.id) || seen.has(asset.id)) {
      return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "assets.id" });
    }
    seen.add(asset.id);
    if (!isByteCount(asset.bytes) || asset.bytes === 0) {
      return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "assets.bytes" });
    }
    if (typeof asset.sha256 !== "string" || !SHA256_HEX.test(asset.sha256)) {
      return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "assets.sha256" });
    }
    if (!PACK_ASSET_FORMATS.includes(asset.format as string)) {
      return packRefusal(PACK_REFUSAL.format, "resolve", { format: asset.format });
    }
    if (!assetUrlAllowed(asset.url, { origin, allowedOrigins })) {
      return packRefusal(PACK_REFUSAL.assetUrl, "resolve", { url: String(asset.url ?? "") });
    }
  }
  if (!Array.isArray(manifest.provenance) || manifest.provenance.length === 0) {
    return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "provenance" });
  }
  for (const entry of manifest.provenance as ManifestFields[]) {
    if (!entry || typeof entry !== "object") {
      return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "provenance" });
    }
    for (const field of ["name", "version", "license", "url"]) {
      if (!isNonEmptyString(entry[field])) {
        return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: `provenance.${field}` });
      }
    }
  }
  const selfTest = manifest.selfTest as ManifestFields | null | undefined;
  if (!selfTest || typeof selfTest !== "object") {
    return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "selfTest" });
  }
  if (!Array.isArray(selfTest.known) || selfTest.known.length === 0) {
    return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "selfTest.known" });
  }
  if (!Array.isArray(selfTest.unknown) || selfTest.unknown.length === 0) {
    return packRefusal(PACK_REFUSAL.manifest, "resolve", { field: "selfTest.unknown" });
  }
  return Object.freeze({
    ok: true,
    manifest: Object.freeze({
      schemaVersion: manifest.schemaVersion as number,
      packId: manifest.packId as string,
      locale: manifest.locale as string,
      packVersion: manifest.packVersion as string,
      engineApiRange: manifest.engineApiRange as string,
      capabilities: Object.freeze([...(capabilities as string[])]),
      assets: Object.freeze(
        (manifest.assets as PackAsset[]).map((asset) =>
          Object.freeze({
            id: asset.id,
            url: asset.url,
            bytes: asset.bytes,
            sha256: asset.sha256,
            format: asset.format,
          }),
        ),
      ),
      provenance: Object.freeze(
        (manifest.provenance as PackProvenance[]).map((entry) =>
          Object.freeze({
            name: entry.name,
            version: entry.version,
            license: entry.license,
            url: entry.url,
          }),
        ),
      ),
      selfTest: Object.freeze({
        known: Object.freeze([...(selfTest.known as unknown[])]),
        unknown: Object.freeze([...(selfTest.unknown as unknown[])]),
      }),
    }),
  });
}

export function packBytes(manifest: PackManifest): number {
  return manifest.assets.reduce((sum, asset) => sum + asset.bytes, 0);
}

export function quotaPlan(
  bytes: number,
  estimate: PackStorageEstimate | null | undefined,
  headroom: number = PACK_QUOTA_HEADROOM_BYTES,
): PackRefusal | PackQuotaPlan {
  if (bytes > PACK_SIZE_CEILING_BYTES) {
    return packRefusal(PACK_REFUSAL.tooLarge, "budget", {
      bytes,
      limitBytes: PACK_SIZE_CEILING_BYTES,
    });
  }
  if (!estimate || !isByteCount(estimate.quota) || estimate.quota === 0) {
    return Object.freeze({ ok: true, measured: false, bytes });
  }
  const usage = isByteCount(estimate.usage) ? estimate.usage : 0;
  const free = estimate.quota - usage;
  if (free < bytes + headroom) {
    return packRefusal(PACK_REFUSAL.quota, "budget", { bytes, freeBytes: Math.max(free, 0) });
  }
  return Object.freeze({ ok: true, measured: true, bytes, freeBytes: free });
}

export function parsePackWords(text: unknown): Set<string> {
  const out = new Set<string>();
  for (const line of String(text ?? "").replace(/\r\n/g, "\n").split("\n")) {
    const word = line.trim();
    if (word.length > 0) out.add(word.normalize("NFC"));
  }
  return out;
}

export function packSelfTest(
  words: Set<string>,
  selfTest: PackSelfTestExamples,
): PackRefusal | { readonly ok: true } {
  const missing = selfTest.known.filter((word) => !words.has(String(word).normalize("NFC")));
  const overreach = selfTest.unknown.filter((word) => words.has(String(word).normalize("NFC")));
  if (missing.length || overreach.length) {
    return packRefusal(PACK_REFUSAL.selfTest, "selfTest", {
      missing: missing.slice(0, 4),
      overreach: overreach.slice(0, 4),
    });
  }
  return Object.freeze({ ok: true });
}

export function activePackVersion({
  base = BASIC_PACK_VERSION,
  assets = 0,
  packs = [],
}: {
  base?: string;
  assets?: number;
  packs?: readonly ({ packId?: unknown; packVersion?: unknown } | null | undefined)[];
} = {}): string {
  const active = [...packs]
    .filter((pack) => pack && isNonEmptyString(pack.packId) && isNonEmptyString(pack.packVersion))
    .map((pack) => `${pack!.packId as string}@${pack!.packVersion as string}`)
    .sort();
  return active.length ? `${base}.${assets}+${active.join("+")}` : `${base}.${assets}`;
}

export function createPackInstaller(effects: PackInstallerEffects): PackInstaller {
  const trace: PackTraceEntry[] = [];

  function note(step: string, info: Record<string, unknown> = {}) {
    trace.push(Object.freeze({ step, ...info }));
    effects.onStep?.(step, info);
  }

  const states: Record<
    PackStepName,
    (state: PackInstallState, request: PackInstallRequest) => Promise<PackStepOutcome>
  > = {
    async resolve(state, request) {
      const validated = validateManifest(request.manifest, {
        locale: request.locale,
        origin: request.origin,
        allowedOrigins: request.allowedOrigins,
      });
      if (!validated.ok) return validated;
      let permitted = true;
      try {
        permitted = (await effects.permit?.({
          locale: validated.manifest.locale,
          packId: validated.manifest.packId,
          bytes: packBytes(validated.manifest),
        })) ?? true;
      } catch {
        permitted = false;
      }
      if (!permitted) {
        return packRefusal(PACK_REFUSAL.hostRefused, "resolve", {
          locale: validated.manifest.locale,
        });
      }
      return { ...state, manifest: validated.manifest };
    },

    async budget(state) {
      const bytes = packBytes(state.manifest!);
      let estimate: PackStorageEstimate | null = null;
      try {
        estimate = (await effects.estimate?.()) ?? null;
      } catch {
        estimate = null;
      }
      const plan = quotaPlan(bytes, estimate);
      if (!plan.ok) return plan;
      return { ...state, bytes, plan };
    },

    async fetch(state, request) {
      const fetched: (PackFetchResult & { asset: PackAsset })[] = [];
      let done = 0;
      for (const asset of state.manifest!.assets) {
        if (request.signal?.aborted) return packRefusal(PACK_REFUSAL.cancelled, "fetch");
        let result: PackFetchResult | null | undefined = null;
        try {
          result = await effects.fetchAsset(asset.url, {
            signal: request.signal,
            onProgress: (loaded: number) =>
              effects.onStep?.("fetch", { loaded: done + loaded, total: state.bytes }),
          });
        } catch (error) {
          if (request.signal?.aborted) return packRefusal(PACK_REFUSAL.cancelled, "fetch");
          return packRefusal(PACK_REFUSAL.network, "fetch", {
            url: asset.url,
            cause: errorText(error),
          });
        }
        if (!result || !result.bytes) {
          return packRefusal(PACK_REFUSAL.network, "fetch", { url: asset.url });
        }
        done += byteLength(result.bytes);
        fetched.push({ asset, ...result });
        effects.onStep?.("fetch", { loaded: done, total: state.bytes });
      }
      if (request.signal?.aborted) return packRefusal(PACK_REFUSAL.cancelled, "fetch");
      return { ...state, fetched };
    },

    async verify(state) {
      for (const entry of state.fetched!) {
        const length = byteLength(entry.bytes);
        if (length !== entry.asset.bytes) {
          return packRefusal(PACK_REFUSAL.bounds, "verify", {
            id: entry.asset.id,
            declared: entry.asset.bytes,
            actual: length,
          });
        }
        if (length > PACK_SIZE_CEILING_BYTES) {
          return packRefusal(PACK_REFUSAL.bounds, "verify", { id: entry.asset.id });
        }
        let hex = "";
        try {
          hex = String(await effects.digest(entry.bytes));
        } catch (error) {
          return packRefusal(PACK_REFUSAL.digest, "verify", {
            id: entry.asset.id,
            cause: errorText(error),
          });
        }
        if (hex.toLowerCase() !== entry.asset.sha256) {
          return packRefusal(PACK_REFUSAL.digest, "verify", { id: entry.asset.id });
        }
      }
      return state;
    },

    async prepare(state) {
      const words = new Set<string>();
      for (const entry of state.fetched!) {
        if (entry.asset.format !== "words-plain-1") {
          return packRefusal(PACK_REFUSAL.format, "prepare", { format: entry.asset.format });
        }
        for (const word of parsePackWords(entry.text)) words.add(word);
      }
      if (words.size === 0) {
        return packRefusal(PACK_REFUSAL.bounds, "prepare", { words: 0 });
      }
      const manifest = state.manifest!;
      const record: PackRecord = Object.freeze({
        packId: manifest.packId,
        locale: manifest.locale,
        packVersion: manifest.packVersion,
        bytes: state.bytes!,
        capabilities: manifest.capabilities,
        provenance: manifest.provenance,
        words: Object.freeze([...words].sort()),
      });
      try {
        await effects.store?.stage?.(record);
      } catch (error) {
        return packRefusal(PACK_REFUSAL.storage, "prepare", {
          cause: errorText(error),
        });
      }
      return { ...state, words, record };
    },

    async selfTest(state) {
      const result = packSelfTest(state.words!, state.manifest!.selfTest);
      if (!result.ok) return result;
      return state;
    },

    async activate(state) {
      try {
        await effects.store?.activate?.(state.record!);
      } catch (error) {
        return packRefusal(PACK_REFUSAL.storage, "activate", {
          cause: errorText(error),
        });
      }
      return state;
    },

    async cleanup(state) {
      try {
        await effects.store?.discard?.(state.manifest?.packId ?? "");
      } catch {
        note("cleanup", { swept: false });
        return state;
      }
      return state;
    },
  };

  return {
    steps: PACK_STEPS,
    trace,

    async run(request: PackInstallRequest): Promise<PackInstallSuccess | PackInstallRefusal> {
      let state: PackInstallState = { manifest: null };
      for (const step of PACK_STEPS) {
        if (step === "cleanup") break;
        note(step);
        const next = await states[step](state, request);
        if (next && next.ok === false) {
          note("cleanup", { after: step });
          await states.cleanup(state, request);
          return Object.freeze({ ...next, trace: Object.freeze([...trace]) });
        }
        state = next;
      }
      note("cleanup");
      await states.cleanup(state, request);
      return Object.freeze({
        ok: true,
        pack: state.record!,
        words: state.words!,
        trace: Object.freeze([...trace]),
      });
    },
  };
}
