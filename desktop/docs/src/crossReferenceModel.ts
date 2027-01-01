// SPDX-License-Identifier: Apache-2.0

export const REFERENCE_KINDS: readonly string[] = Object.freeze(["heading", "bookmark", "footnote", "endnote"]);

export const CAPTION_KIND = "caption";

const REFERENCE_TO: Readonly<Record<string, readonly string[]>> = Object.freeze({
  [CAPTION_KIND]: Object.freeze([
    "entireCaption",
    "labelAndNumber",
    "captionText",
    "pageNumber",
    "aboveBelow",
  ]),
  heading: Object.freeze([
    "paragraphText",
    "pageNumber",
    "paragraphNumber",
    "paragraphNumberNoContext",
    "paragraphNumberFullContext",
    "aboveBelow",
  ]),
  bookmark: Object.freeze([
    "paragraphText",
    "pageNumber",
    "paragraphNumber",
    "paragraphNumberNoContext",
    "paragraphNumberFullContext",
    "aboveBelow",
  ]),
  footnote: Object.freeze(["paragraphNumber", "pageNumber", "aboveBelow"]),
  endnote: Object.freeze(["paragraphNumber", "pageNumber", "aboveBelow"]),
});

const REFERENCE_TO_NAMES: Readonly<Record<string, Readonly<Record<string, string>>>> = Object.freeze({
  [CAPTION_KIND]: Object.freeze({
    entireCaption: "entireCaption",
    labelAndNumber: "labelAndNumber",
    captionText: "captionText",
    pageNumber: "pageNumber",
    aboveBelow: "aboveBelow",
  }),
  heading: Object.freeze({
    paragraphText: "headingText",
    pageNumber: "pageNumber",
    paragraphNumber: "headingNumber",
    paragraphNumberNoContext: "headingNumberNoContext",
    paragraphNumberFullContext: "headingNumberFullContext",
    aboveBelow: "aboveBelow",
  }),
  bookmark: Object.freeze({
    paragraphText: "bookmarkText",
    pageNumber: "pageNumber",
    paragraphNumber: "paragraphNumber",
    paragraphNumberNoContext: "paragraphNumberNoContext",
    paragraphNumberFullContext: "paragraphNumberFullContext",
    aboveBelow: "aboveBelow",
  }),
  footnote: Object.freeze({
    paragraphNumber: "footnoteNumber",
    pageNumber: "pageNumber",
    aboveBelow: "aboveBelow",
  }),
  endnote: Object.freeze({
    paragraphNumber: "endnoteNumber",
    pageNumber: "pageNumber",
    aboveBelow: "aboveBelow",
  }),
});

export interface ReferenceToOption {
  referenceTo: string;
  name: string | undefined;
}

export interface CaptionEntry {
  node: string;
  label: string;
  number: string;
  text: string;
}

export interface ReferenceTarget {
  node: string;
  text: string;
}

export interface CaptionPreviewOptions {
  label?: string;
  number?: string | number;
  text?: string | null;
  excludeLabel?: boolean;
  chapter?: string;
  separator?: string;
}

export function referenceToOptions(kind: string): ReferenceToOption[] {
  const values = REFERENCE_TO[kind] ?? [];
  const names: Readonly<Record<string, string>> = REFERENCE_TO_NAMES[kind] ?? {};
  return values.map((referenceTo) => ({ referenceTo, name: names[referenceTo] }));
}

export function aboveBelowEnabled(kind: string, referenceTo: string): boolean {
  if (kind === "heading") return false;
  if (kind === CAPTION_KIND) return referenceTo === "pageNumber";
  if (!Object.hasOwn(REFERENCE_TO, kind)) return false;
  return referenceTo !== "paragraphText" && referenceTo !== "aboveBelow";
}

export const NUMBER_FORMATS: readonly string[] = Object.freeze([
  "arabic",
  "lowerLetter",
  "upperLetter",
  "lowerRoman",
  "upperRoman",
]);

export const SEPARATORS: readonly string[] = Object.freeze(["hyphen", "period", "colon", "emDash", "enDash"]);

const SEPARATOR_CHARS: Readonly<Record<string, string>> = Object.freeze({
  hyphen: "-",
  period: ".",
  colon: ":",
  emDash: "—",
  enDash: "–",
});

export function separatorChar(name: string): string {
  return SEPARATOR_CHARS[name] ?? SEPARATOR_CHARS.hyphen;
}

const ROMAN: readonly (readonly [number, string])[] = Object.freeze([
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
] as const);

function roman(value: number): string {
  let left = value;
  let out = "";
  for (const [size, glyph] of ROMAN) {
    while (left >= size) {
      out += glyph;
      left -= size;
    }
  }
  return out;
}

function letters(value: number): string {
  const index = value - 1;
  const cycle = Math.floor(index / 26) + 1;
  return String.fromCharCode(65 + (index % 26)).repeat(cycle);
}

export function formatSequenceNumber(value: number, format: string): string {
  const n = Number.isFinite(value) && value >= 1 ? Math.floor(value) : 1;
  switch (format) {
    case "lowerRoman":
      return roman(n).toLowerCase();
    case "upperRoman":
      return roman(n);
    case "lowerLetter":
      return letters(n).toLowerCase();
    case "upperLetter":
      return letters(n);
    default:
      return String(n);
  }
}

function fields(row: string, count: number): string[] {
  const out: string[] = [];
  let at = 0;
  for (let i = 0; i < count - 1; i += 1) {
    const tab = row.indexOf("\t", at);
    if (tab === -1) {
      out.push(row.slice(at));
      at = row.length;
      continue;
    }
    out.push(row.slice(at, tab));
    at = tab + 1;
  }
  out.push(row.slice(at));
  return out;
}

export function parseCaptionEntries(rows: Iterable<unknown> | null | undefined): CaptionEntry[] {
  const out: CaptionEntry[] = [];
  for (const row of rows ?? []) {
    const [node, label, number, text] = fields(String(row), 4);
    if (!node) continue;
    out.push({ node, label, number, text });
  }
  return out;
}

export function parseReferenceTargets(rows: Iterable<unknown> | null | undefined): ReferenceTarget[] {
  const out: ReferenceTarget[] = [];
  for (const row of rows ?? []) {
    const [node, text] = fields(String(row), 2);
    if (!node) continue;
    out.push({ node, text });
  }
  return out;
}

export function mergeCaptionLabels(
  fromDocument: Iterable<unknown> | null | undefined,
  addedInSession: Iterable<unknown> | null | undefined = [],
): string[] {
  const seen = new Map<string, string>();
  for (const value of [...(fromDocument ?? []), ...(addedInSession ?? [])]) {
    const label = String(value ?? "").trim();
    if (!label) continue;
    const key = label.toLocaleLowerCase();
    if (!seen.has(key)) seen.set(key, label);
  }
  return [...seen.values()].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
}

export function nextCaptionNumber(
  entries: readonly CaptionEntry[] | null | undefined,
  label: string,
  targetIndex?: number,
): number {
  const upTo = typeof targetIndex === "number" && Number.isFinite(targetIndex) ? targetIndex : (entries?.length ?? 0);
  let count = 0;
  for (let i = 0; i < (entries?.length ?? 0) && i < upTo; i += 1) {
    if (entries![i].label === label) count += 1;
  }
  return count + 1;
}

export function captionsBefore(entries: readonly CaptionEntry[] | null | undefined, node: string): number {
  const list = entries ?? [];
  for (let i = 0; i < list.length; i += 1) {
    if (list[i].node === node) return i;
  }
  return list.length;
}

export function captionPreview({
  label = "",
  number = "1",
  text = "",
  excludeLabel = false,
  chapter = "",
  separator = "hyphen",
}: CaptionPreviewOptions = {}): string {
  const numbered = chapter ? `${chapter}${separatorChar(separator)}${number}` : String(number);
  const head = excludeLabel || !label ? numbered : `${label} ${numbered}`;
  return `${head}${text ?? ""}`;
}
