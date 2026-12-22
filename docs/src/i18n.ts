// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The editor's words. Every user-facing string resolves through here; English is the only
// language Docs ships, so `en_strings.ts` is the whole catalogue.

import { EN_STRINGS } from "./en_strings";

const LOCALE = "en";
const strings: Readonly<Record<string, string>> = EN_STRINGS;

export type TParams = Readonly<Record<string, unknown>>;

/** The language the interface is in, for `Intl` and for naming other languages. */
export function activeLocale(): string {
  return LOCALE;
}

const plurals = new Intl.PluralRules(LOCALE);

/** Placeholders are `{named}`. A name with no value is left ALONE rather than
 *  replaced with "undefined": a visible `{count}` in the UI is a bug report,
 *  and `undefined` is a bug that ships. */
function interpolate(text: string, params: TParams | undefined): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (whole: string, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : whole,
  );
}

/**
 * The string for `key`. With a `count` param the key is a plural family (`key.one`, `key.other`).
 *
 * An unknown key returns the key itself. That is deliberately ugly: it is visible in a screenshot.
 */
export function t(key: string, params?: TParams): string {
  let values = params;
  const count = params?.count;
  if (params && typeof count === "number") {
    values = { ...params, count: n(count) };
    const plural = strings[`${key}.${plurals.select(count)}`] ?? strings[`${key}.other`];
    if (plural !== undefined) return interpolate(plural, values);
  }
  return has(key) ? interpolate(strings[key], values) : key;
}

/** True when there is a string for `key`, for a caller with its own words to fall back to. */
export function has(key: string): boolean {
  return Object.hasOwn(strings, key);
}

/** A number for display: `1,024`. */
export function n(value: number | bigint, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(LOCALE, options).format(value);
}

/** A date for display. */
export function d(value: Date | number | undefined, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }): string {
  return new Intl.DateTimeFormat(LOCALE, options).format(value);
}

/** "A, B, and C". */
export function list(items: Iterable<string>, options: Intl.ListFormatOptions = { style: "long", type: "conjunction" }): string {
  return new Intl.ListFormat(LOCALE, options).format(items);
}
