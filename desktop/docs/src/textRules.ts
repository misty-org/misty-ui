// SPDX-License-Identifier: Apache-2.0

export function transformCase(text: string, mode: string): string {
  switch (mode) {
    case "upper":
      return text.toLocaleUpperCase();
    case "lower":
      return text.toLocaleLowerCase();
    case "title":
      return text.replace(/\p{L}[\p{L}'’]*/gu, (w) => w[0].toLocaleUpperCase() + w.slice(1).toLocaleLowerCase());
    case "sentence": {
      const lowered = text.toLocaleLowerCase();
      return lowered.replace(/(^\s*\p{L})|([.!?]["')\]]?\s+\p{L})/gu, (m) => m.toLocaleUpperCase());
    }
    case "toggle":
      return [...text].map((ch) => {
        const up = ch.toLocaleUpperCase();
        const lo = ch.toLocaleLowerCase();
        return ch === lo && ch !== up ? up : lo;
      }).join("");
    default:
      return text;
  }
}

export interface RichRun {
  paragraphBreak?: boolean;
  text?: string | null;
  [key: string]: unknown;
}

export function recaseRichRuns(runs: RichRun[], mode: string): RichRun[] {
  const full = runs.map((r) => (r.paragraphBreak ? "\n" : String(r.text ?? ""))).join("");
  const transformed = transformCase(full, mode);
  const out = runs.map((r) => ({ ...r }));
  if (transformed.length !== full.length) {
    for (const r of out) if (!r.paragraphBreak && r.text != null) r.text = transformCase(String(r.text), mode);
    return out;
  }
  let i = 0;
  for (const r of out) {
    const len = r.paragraphBreak ? 1 : String(r.text ?? "").length;
    if (!r.paragraphBreak && r.text != null) r.text = transformed.slice(i, i + len);
    i += len;
  }
  return out;
}

export const QUOTE_OPENERS = new Set<string>(["(", "[", "{", "‘", "“", "—", "–", "-", "/"]);

export function smartQuoteChar(key: string, previous: string): string {
  if (key !== '"' && key !== "'") return key;
  const opening = previous === "" || /\s/u.test(previous) || QUOTE_OPENERS.has(previous);
  if (key === '"') return opening ? "“" : "”";
  return opening ? "‘" : "’";
}

const UTF8 = new TextEncoder();

export function byteOffsetToStringIndex(text: string, byteOffset: number): number {
  if (byteOffset <= 0) return 0;
  let bytes = 0;
  for (let i = 0; i < text.length; ) {
    if (bytes >= byteOffset) return i;
    const cp = text.codePointAt(i) as number;
    const width = UTF8.encode(String.fromCodePoint(cp)).length;
    bytes += width;
    i += cp > 0xffff ? 2 : 1;
  }
  return text.length;
}

export function stringIndexToByteOffset(text: string, index: number): number {
  if (index <= 0) return 0;
  return UTF8.encode(text.slice(0, Math.min(index, text.length))).length;
}

export function isWholeWordAt(text: string, start: number, end: number): boolean {
  const word = /[\p{L}\p{N}_]/u;
  return !word.test(text[start - 1] || "") && !word.test(text[end] || "");
}

export interface SmartQuoteTypedIo {
  enabled: boolean;
  offset: number;
  readPrefix: () => string;
}

export function smartQuoteForTyped(key: string, { enabled, offset, readPrefix }: SmartQuoteTypedIo): string {
  if (!enabled || (key !== '"' && key !== "'")) return key;
  if (offset <= 0) return smartQuoteChar(key, "");
  let previous = "";
  try {
    previous = [...String(readPrefix() ?? "")].at(-1) ?? "";
  } catch {
    return key;
  }
  return smartQuoteChar(key, previous);
}
