// SPDX-License-Identifier: Apache-2.0

import { rootSlice, setRootClass } from "./rootState";
import { commit, currentScope, defineLocal, defineSlice, type DocsScope, useSlice } from "./scope";

export const engineBootSlice = defineSlice("engineBoot", () => ({
  live: false,
  splashHidden: false,
  progress: "indeterminate" as "indeterminate" | "determinate",
  valueNow: null as number | null,
  fraction: null as number | null,
  percent: "",
  failureShown: false,
  failureDetail: "",
}));

export const engineBootHooks = defineLocal("engineBoot", () => ({
  retry: null as (() => void) | null,
}));

export function useBootInert(): { inert: boolean; "data-boot-inert"?: string } {
  const live = useSlice(engineBootSlice, (state) => state.live);
  return live ? { inert: false } : { inert: true, "data-boot-inert": "" };
}

export interface ProgressTotalInput {
  hint: number | string | null | undefined;
  contentLength: string | number | null | undefined;
  contentEncoding: string | null | undefined;
}

export interface FetchWithProgressOptions {
  onProgress?: (loaded: number, total: number | null) => void;
  hint?: number | string | null;
  fetchImpl?: typeof fetch;
}

export interface EngineBoot {
  source(): { url: string | null; hint: string | null };
  progress(loaded: number, total: number | null): void;
  fail(error: unknown): Promise<void>;
  ready(): void;
}

export interface LoadEngineOptions {
  fetchImpl?: typeof fetch;
  onError?: (error: unknown) => void;
}

export function progressTotal({ hint, contentLength, contentEncoding }: ProgressTotalInput): number | null {
  const stamped = Number(hint);
  if (Number.isFinite(stamped) && stamped > 0) return stamped;
  const encoding = (contentEncoding || "identity").trim().toLowerCase();
  const length = Number(contentLength);
  if (encoding === "identity" && Number.isFinite(length) && length > 0) return length;
  return null;
}

export function progressFraction(loaded: number, total: number | null): number | null {
  if (!total) return null;
  return Math.max(0, Math.min(1, loaded / total));
}

export async function fetchWithProgress(url: string | URL, { onProgress, hint = null, fetchImpl = globalThis.fetch }: FetchWithProgressOptions): Promise<Response> {
  const response = await fetchImpl(url, { credentials: "same-origin" });
  if (!response.ok || !response.body || typeof TransformStream !== "function") return response;
  const total = progressTotal({
    hint,
    contentLength: response.headers.get("content-length"),
    contentEncoding: response.headers.get("content-encoding"),
  });
  let loaded = 0;
  onProgress?.(0, total);
  const counter = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      loaded += chunk.byteLength;
      onProgress?.(loaded, total);
      controller.enqueue(chunk);
    },
  });
  return new Response(response.body.pipeThrough(counter), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

export function createEngineBoot(doc: Document, scope: DocsScope = currentScope()): EngineBoot {
  const numberFormat = new Intl.NumberFormat(rootSlice.get(scope).html.attributes.lang || scope.html.lang || undefined, { style: "percent", maximumFractionDigits: 0 });

  let pending: { loaded: number; total: number | null } | null = null;
  let frame = 0;
  const raf: (fn: () => void) => number =
    doc.defaultView?.requestAnimationFrame?.bind(doc.defaultView) ?? ((fn: () => void) => Number(setTimeout(fn, 16)));
  function paint() {
    frame = 0;
    if (!pending) return;
    const fraction = progressFraction(pending.loaded, pending.total);
    if (fraction === null) {
      engineBootSlice.set(scope, { valueNow: null, progress: "indeterminate", percent: "" });
      return;
    }
    const value = Math.round(fraction * 100);
    engineBootSlice.set(scope, { progress: "determinate", valueNow: value, fraction, percent: numberFormat.format(fraction) });
  }

  return {
    source() {
      const link = doc.querySelector<HTMLLinkElement>('link[rel="preload"][href*="misty_docs_wasm_bg.wasm"]');
      return { url: link?.href ?? null, hint: link?.dataset?.bytes ?? null };
    },
    progress(loaded: number, total: number | null) {
      pending = { loaded, total };
      if (!frame) frame = raf(paint);
    },
    fail(error: unknown) {
      setRootClass("html", "engine-failed", true, scope);
      commit(() => engineBootSlice.set(scope, {
        failureDetail: String((error as { message?: unknown } | null | undefined)?.message ?? error ?? ""),
        splashHidden: true,
        failureShown: true,
      }));
      return new Promise<void>((resolve) => {
        const hooks = engineBootHooks(scope);
        hooks.retry = () => {
          hooks.retry = null;
          engineBootSlice.set(scope, { failureShown: false, splashHidden: false });
          setRootClass("html", "engine-failed", false, scope);
          pending = { loaded: 0, total: null };
          paint();
          resolve();
        };
      });
    },
    ready() {
      engineBootSlice.set(scope, { live: true });
      setRootClass("html", "engine-pending", false, scope);
      setRootClass("html", "engine-failed", false, scope);
      setRootClass("html", "engine-ready", true, scope);
      engineBootSlice.set(scope, { failureShown: false });
    },
  };
}

export async function loadEngine(
  init: (options?: { module_or_path: Promise<Response> }) => Promise<unknown>,
  boot: EngineBoot,
  { fetchImpl = globalThis.fetch, onError = () => {} }: LoadEngineOptions = {},
): Promise<void> {
  for (;;) {
    try {
      const { url, hint } = boot.source();
      if (url && typeof fetchImpl === "function") {
        await init({ module_or_path: fetchWithProgress(url, { hint, fetchImpl, onProgress: (l, t) => boot.progress(l, t) }) });
      } else {
        await init();
      }
      boot.ready();
      return;
    } catch (error) {
      onError(error);
      await boot.fail(error);
    }
  }
}
