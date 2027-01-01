// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { NAMED_WEB_FONT_FACES, SCRIPT_FALLBACK_FONTS, fallbackKeysFor, fetchSharedFontBytes, packFontBytes } from "./webFonts";

export interface FontState {
  provisionedFallbackKeys: Set<string>;
  inFlightFallbackKeys: Set<string>;
  retired: boolean;
}

export interface EditorFontsEd {
  readonly doc: WasmDocument | null;
  readonly fontState: FontState;
  readonly fontCache: Map<string, Uint8Array | Promise<Uint8Array>>;
  readonly versionPreviewHome: unknown;
  setStatus(text: string, kind?: string): void;
  renderAll(): Promise<void>;
}

export function createFonts(ed: EditorFontsEd) {
  async function provisionFonts(name: string, target: WasmDocument | null = ed.doc, state: FontState = ed.fontState): Promise<string[]> {
    if (!target || state.retired) return [];
    const warnings: string[] = [];

    const named = await Promise.allSettled(
      NAMED_WEB_FONT_FACES.map((face) => fetchSharedFontBytes(face.url, ed.fontCache)),
    );
    const namedBytes = named
      .filter((result): result is PromiseFulfilledResult<Uint8Array> => result.status === "fulfilled")
      .map((result) => result.value);
    if (namedBytes.length > 0 && !state.retired) {
      const packed = packFontBytes(namedBytes);
      target.registerFonts(packed.bytes, Uint32Array.from(packed.lengths));
    }
    for (const face of NAMED_WEB_FONT_FACES) ed.fontCache.delete(face.url);
    for (const [index, result] of named.entries()) {
      if (result.status === "rejected") {
        const face = NAMED_WEB_FONT_FACES[index];
        console.warn(`font ${face.family} (${face.url}) failed:`, result.reason);
        warnings.push(face.family);
      }
    }

    warnings.push(...(await provisionMissingFallbacks(name, target, state)));
    return warnings;
  }

  async function provisionMissingFallbacks(label: string, target: WasmDocument | null = ed.doc, state: FontState = ed.fontState): Promise<string[]> {
    const warnings: string[] = [];
    if (!target || state.retired) return warnings;
    const { provisionedFallbackKeys, inFlightFallbackKeys } = state;
    const missing = target.missingCoverage();
    const keys = fallbackKeysFor(missing).filter(
      (key: string) => !provisionedFallbackKeys.has(key) && !inFlightFallbackKeys.has(key),
    );
    if (keys.length === 0) return warnings;
    for (const key of keys) inFlightFallbackKeys.add(key);
    for (const key of keys) {
      const { url, scripts } = SCRIPT_FALLBACK_FONTS[key as keyof typeof SCRIPT_FALLBACK_FONTS];
      try {
        const bytes = await fetchSharedFontBytes(url, ed.fontCache);
        if (!state.retired) {
          target.registerFallbackFont(bytes, [...scripts]);
          provisionedFallbackKeys.add(key);
        }
        ed.fontCache.delete(url);
      } catch (err) {
        console.warn(`font ${key} (${url}) failed:`, err);
        if (ed.doc === target) ed.setStatus(`Could not load the ${key} font — some text may show as ▯`, "error");
        warnings.push(key);
      } finally {
        inFlightFallbackKeys.delete(key);
      }
    }
    return warnings;
  }

  async function ensureGlyphCoverage(label: string, target: WasmDocument | null = ed.doc, state: FontState = ed.fontState): Promise<void> {
    if (ed.versionPreviewHome) return;
    const before = state.provisionedFallbackKeys.size;
    await provisionMissingFallbacks(label, target, state);
    if (ed.doc === target && state.provisionedFallbackKeys.size !== before) {
      await ed.renderAll();
    }
  }

  return { ensureGlyphCoverage, provisionFonts };
}
