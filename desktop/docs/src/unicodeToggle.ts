// SPDX-License-Identifier: Apache-2.0

const MAX_HEX_DIGITS = 6;

export function isPrintableCodePoint(cp: number): boolean {
  if (!Number.isInteger(cp) || cp < 0x20 || cp > 0x10ffff) return false;
  if (cp >= 0x7f && cp <= 0x9f) return false;
  if (cp >= 0xd800 && cp <= 0xdfff) return false;
  if ((cp >= 0xfdd0 && cp <= 0xfdef) || (cp & 0xfffe) === 0xfffe) return false;
  return true;
}

const MAX_TYPED_CODE = 0x3ffff;

export function formatCodePoint(cp: number): string {
  return cp.toString(16).toUpperCase().padStart(4, "0");
}

export function parseCode(text: string): number | null {
  const match = /^(?:[Uu]\+)?([0-9A-Fa-f]{1,6})$/.exec(text);
  if (!match) return null;
  const cp = Number.parseInt(match[1], 16);
  return isPrintableCodePoint(cp) ? cp : null;
}

export function toggleBeforeCaret(before: string): { remove: number; insert: string } | null {
  if (!before) return null;
  const tail = /(?:[Uu]\+)?([0-9A-Fa-f]{1,6})$/.exec(before.slice(-(MAX_HEX_DIGITS + 2)));
  if (tail) {
    const digits = tail[1];
    for (let start = 0; start < digits.length; start++) {
      const cp = Number.parseInt(digits.slice(start), 16);
      if (cp <= MAX_TYPED_CODE && isPrintableCodePoint(cp)) {
        const prefixed = start === 0 && tail[0].length > digits.length;
        return { remove: digits.length - start + (prefixed ? 2 : 0), insert: String.fromCodePoint(cp) };
      }
    }
  }
  const cp = before.codePointAt(before.length - 1)!;
  const last = cp >= 0xdc00 && cp <= 0xdfff && before.length >= 2 ? before.codePointAt(before.length - 2)! : cp;
  const width = last > 0xffff ? 2 : 1;
  return { remove: width, insert: formatCodePoint(last) };
}

export function toggleSelection(selected: string): string | null {
  if (!selected || selected.includes("\n")) return null;
  const cp = parseCode(selected.trim());
  if (cp !== null) return String.fromCodePoint(cp);
  const chars = [...selected];
  if (chars.length === 1) return formatCodePoint(chars[0].codePointAt(0)!);
  return null;
}
