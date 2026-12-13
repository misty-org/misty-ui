// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

const LOCALES: Record<string, string> = import.meta.glob<string>("../locales/*.json", { query: "?url", import: "default", eager: true });
const DICTIONARIES: Record<string, string> = import.meta.glob<string>("../dict/*.txt", { query: "?url", import: "default", eager: true });
const PACK_ASSETS: Record<string, string> = import.meta.glob<string>("../packs/**/*", { query: "?url", import: "default", eager: true });
const SCRIPT_FONTS: Record<string, string> = import.meta.glob<string>("../assets/fonts/script/*", { query: "?url", import: "default", eager: true });

export function localeUrl(tag: string): string | null {
  return LOCALES[`../locales/${tag}.json`] ?? null;
}

export function dictionaryUrl(language: string): string | null {
  return DICTIONARIES[`../dict/${language}.txt`] ?? null;
}

export function packAssetUrl(relativePath: string): string | null {
  return PACK_ASSETS[`../${relativePath.replace(/^\.?\//, "")}`] ?? null;
}

export function scriptFontUrl(file: string): string | null {
  return SCRIPT_FONTS[`../assets/fonts/script/${file}`] ?? null;
}
