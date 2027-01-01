// SPDX-License-Identifier: Apache-2.0

import { APPLE_PLATFORM, formatShortcut, keyboardPlatform } from "./keyboard";

export const SHORTCUT_GLYPHS = "⌘⌃⌥⇧⏎⌫⌦⎋⇥";

const GLYPH = new RegExp(`[${SHORTCUT_GLYPHS}]`, "u");

const CHORD = new RegExp(`[${SHORTCUT_GLYPHS}]+[^\\s()+/]*`, "gu");

const NAMED_CHORD = /(?:^|[^A-Za-z])(?:Ctrl|Alt|Shift|Cmd|Meta)\+/u;

export const LOCALIZED_ATTRIBUTES: string[] = [
  "title",
  "aria-label",
  "aria-keyshortcuts",
  "placeholder",
  "alt",
  "data-tip-title",
];

export const DOCUMENT_CONTENT_SELECTOR =
  "#pages, #a11yDocument, #reviewSidebarBody, script, style, template";

export function isShortcutLike(text: string | null | undefined): boolean {
  return !!text && (GLYPH.test(text) || NAMED_CHORD.test(text));
}

export function localizeShortcutText(text: string, platform: string = keyboardPlatform()): string {
  if (!text || platform === APPLE_PLATFORM || !GLYPH.test(text)) return text;
  return String(text).replace(CHORD, (chord) => formatShortcut(chord, platform));
}

export function localizeShortcutGlyphs(
  root: Node | null | undefined,
  platform: string = keyboardPlatform(),
  { skip = DOCUMENT_CONTENT_SELECTOR }: { skip?: string } = {},
): number {
  if (!root || platform === APPLE_PLATFORM) return 0;
  let changed = 0;
  const visit = (node: Node): void => {
    if (node.nodeType === 3) {
      const text = node as Text;
      const next = localizeShortcutText(text.data, platform);
      if (next !== text.data) {
        text.data = next;
        changed += 1;
      }
      return;
    }
    if (node.nodeType !== 1) return;
    const element = node as Element;
    if (skip && element.matches?.(skip)) return;
    for (const name of LOCALIZED_ATTRIBUTES) {
      const value = element.getAttribute?.(name);
      if (value == null) continue;
      const next = localizeShortcutText(value, platform);
      if (next !== value) {
        element.setAttribute(name, next);
        changed += 1;
      }
    }
    for (const child of [...node.childNodes]) visit(child);
  };
  visit(root);
  return changed;
}
