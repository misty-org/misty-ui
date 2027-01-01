// SPDX-License-Identifier: Apache-2.0

export const APPLE_PLATFORM = "apple";
export const STANDARD_PLATFORM = "standard";

export type KeyboardPlatform = typeof APPLE_PLATFORM | typeof STANDARD_PLATFORM;

export interface KeyboardPlatformSource {
  userAgentData?: { platform?: string };
  platform?: string;
  userAgent?: string;
}

export interface KeyboardChord {
  key?: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
}

export type NavigationDirection =
  | "left"
  | "right"
  | "up"
  | "down"
  | "wordLeft"
  | "wordRight"
  | "lineStart"
  | "lineEnd"
  | "paragraphUp"
  | "paragraphDown"
  | "docStart"
  | "docEnd"
  | "pageUp"
  | "pageDown";

export interface ParsedShortcut {
  mod: boolean;
  control: boolean;
  alt: boolean;
  shift: boolean;
  key: string;
}

export interface NavigationShortcutRow {
  apple: string;
  standard: string;
  label: string;
  direction: [NavigationDirection, NavigationDirection];
  event: KeyboardChord;
  second: KeyboardChord;
  standardEvent?: KeyboardChord;
  standardSecond?: KeyboardChord;
}

export function keyboardPlatform(source: string | KeyboardPlatformSource | null | undefined = globalThis.navigator as KeyboardPlatformSource): KeyboardPlatform {
  const hint =
    typeof source === "string"
      ? source
      : [source?.userAgentData?.platform, source?.platform, source?.userAgent]
          .filter(Boolean)
          .join(" ");
  return /\b(?:mac|iphone|ipad|ipod)/i.test(hint)
    ? APPLE_PLATFORM
    : STANDARD_PLATFORM;
}

function hasUnsupportedModifier(event: KeyboardChord, platform: string): boolean | undefined {
  return platform === APPLE_PLATFORM
    ? event.ctrlKey
    : event.metaKey || event.altKey;
}

export function navigationDirection(event: KeyboardChord, platform: string = keyboardPlatform()): NavigationDirection | null {
  const apple = platform === APPLE_PLATFORM;
  switch (event.key) {
    case "ArrowLeft":
      if (hasUnsupportedModifier(event, platform)) return null;
      if (apple && event.metaKey) return "lineStart";
      if (apple && event.altKey) return "wordLeft";
      if (!apple && event.ctrlKey) return "wordLeft";
      return "left";
    case "ArrowRight":
      if (hasUnsupportedModifier(event, platform)) return null;
      if (apple && event.metaKey) return "lineEnd";
      if (apple && event.altKey) return "wordRight";
      if (!apple && event.ctrlKey) return "wordRight";
      return "right";
    case "ArrowUp":
      if (hasUnsupportedModifier(event, platform)) return null;
      if (apple && event.altKey && !event.metaKey) return "paragraphUp";
      if (event.altKey) return null;
      if ((apple && event.metaKey) || (!apple && event.ctrlKey))
        return "paragraphUp";
      return "up";
    case "ArrowDown":
      if (hasUnsupportedModifier(event, platform)) return null;
      if (apple && event.altKey && !event.metaKey) return "paragraphDown";
      if (event.altKey) return null;
      if ((apple && event.metaKey) || (!apple && event.ctrlKey))
        return "paragraphDown";
      return "down";
    case "Home":
      if (hasUnsupportedModifier(event, platform) || event.altKey) return null;
      if ((apple && event.metaKey) || (!apple && event.ctrlKey))
        return "docStart";
      return "lineStart";
    case "End":
      if (hasUnsupportedModifier(event, platform) || event.altKey) return null;
      if ((apple && event.metaKey) || (!apple && event.ctrlKey))
        return "docEnd";
      return "lineEnd";
    case "PageUp":
      return event.metaKey || event.ctrlKey || event.altKey ? null : "pageUp";
    case "PageDown":
      return event.metaKey || event.ctrlKey || event.altKey ? null : "pageDown";
    default:
      return null;
  }
}

export function wordDeletionDirection(event: KeyboardChord, platform: string = keyboardPlatform()): "backward" | "forward" | null {
  if (event.key !== "Backspace" && event.key !== "Delete") return null;
  const apple = platform === APPLE_PLATFORM;
  const wordModifier = apple
    ? event.altKey && !event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey && !event.altKey;
  if (!wordModifier) return null;
  return event.key === "Backspace" ? "backward" : "forward";
}

export function lineDeletionDirection(event: KeyboardChord, platform: string = keyboardPlatform()): "backward" | "forward" | null {
  if (platform !== APPLE_PLATFORM) return null;
  if (event.key !== "Backspace" && event.key !== "Delete") return null;
  const lineModifier = event.metaKey && !event.altKey && !event.ctrlKey;
  if (!lineModifier) return null;
  return event.key === "Backspace" ? "backward" : "forward";
}

const SHORTCUT_GLYPHS = new Map<string, string>([
  ["⌘", "Ctrl"],
  ["⌃", "Ctrl"],
  ["⌥", "Alt"],
  ["⇧", "Shift"],
  ["⏎", "Enter"],
  ["⌫", "Backspace"],
  ["⌦", "Delete"],
  ["⎋", "Esc"],
  ["⇥", "Tab"],
  ["→", "Right"],
  ["←", "Left"],
  ["↑", "Up"],
  ["↓", "Down"],
]);

const NAMED_KEYS = new Map<string, string>([
  ["⏎", "Enter"],
  ["⌫", "Backspace"],
  ["⌦", "Delete"],
  ["⎋", "Escape"],
  ["⇥", "Tab"],
  ["→", "ArrowRight"],
  ["←", "ArrowLeft"],
  ["↑", "ArrowUp"],
  ["↓", "ArrowDown"],
]);
const MODIFIER_GLYPHS = new Set<string>(["⌘", "⌃", "⌥", "⇧"]);

export function parseShortcut(spec: string | null | undefined): ParsedShortcut | null {
  if (!spec) return null;
  const wanted = { mod: false, control: false, alt: false, shift: false };
  let rest = "";
  for (const character of spec) {
    if (MODIFIER_GLYPHS.has(character)) {
      if (character === "⌘") wanted.mod = true;
      else if (character === "⌃") wanted.control = true;
      else if (character === "⌥") wanted.alt = true;
      else wanted.shift = true;
      continue;
    }
    rest += character;
  }
  const named = NAMED_KEYS.get(rest);
  if (named) return { ...wanted, key: named };
  if (rest === "Space") return { ...wanted, key: " " };
  if ([...rest].length === 1 || /^F\d{1,2}$/.test(rest)) return { ...wanted, key: rest };
  return null;
}

export function matchesShortcut(spec: string | null | undefined, event: KeyboardChord | null | undefined, platform: string = keyboardPlatform()): boolean {
  const wanted = parseShortcut(spec);
  if (!wanted || !event) return false;
  const apple = platform === APPLE_PLATFORM;
  if (apple) {
    if ((event.metaKey === true) !== wanted.mod) return false;
    if ((event.ctrlKey === true) !== wanted.control) return false;
  } else {
    if ((event.ctrlKey === true) !== (wanted.mod || wanted.control)) return false;
    if (event.metaKey === true) return false;
  }
  if ((event.altKey === true) !== wanted.alt) return false;
  if ((event.shiftKey === true) !== wanted.shift) return false;
  const key = event.key ?? "";
  if (key.length === 1 && wanted.key.length === 1) {
    if (key.toLowerCase() === wanted.key.toLowerCase()) return true;
    return apple && wanted.mod && wanted.alt && physicalKey(event.code) === wanted.key.toLowerCase();
  }
  return key === wanted.key;
}

function physicalKey(code: string | undefined): string {
  const match = /^(?:Digit(\d)|Key([A-Z]))$/.exec(code ?? "");
  return match ? (match[1] ?? match[2]!.toLowerCase()) : "";
}

export function formatShortcut(shortcut: string | null | undefined, platform: string = keyboardPlatform()): string {
  if (!shortcut) return "";
  if (platform === APPLE_PLATFORM) return shortcut;
  const parts: string[] = [];
  let literal = "";
  for (const character of shortcut) {
    const name = SHORTCUT_GLYPHS.get(character);
    if (name) {
      if (literal) {
        parts.push(literal);
        literal = "";
      }
      parts.push(name);
    } else {
      literal += character;
    }
  }
  if (literal) parts.push(literal);
  return parts.join("+");
}

export const NAVIGATION_SHORTCUTS: NavigationShortcutRow[] = [
  { apple: "←  →", standard: "←  →", label: "Move by character", direction: ["left", "right"], event: { key: "ArrowLeft" }, second: { key: "ArrowRight" } },
  { apple: "⌥←  ⌥→", standard: "Ctrl+←  Ctrl+→", label: "Move by word", direction: ["wordLeft", "wordRight"], event: { key: "ArrowLeft", altKey: true }, second: { key: "ArrowRight", altKey: true }, standardEvent: { key: "ArrowLeft", ctrlKey: true }, standardSecond: { key: "ArrowRight", ctrlKey: true } },
  { apple: "↑  ↓", standard: "↑  ↓", label: "Move by line", direction: ["up", "down"], event: { key: "ArrowUp" }, second: { key: "ArrowDown" } },
  { apple: "⌥↑  ⌥↓", standard: "Ctrl+↑  Ctrl+↓", label: "Move by paragraph", direction: ["paragraphUp", "paragraphDown"], event: { key: "ArrowUp", altKey: true }, second: { key: "ArrowDown", altKey: true }, standardEvent: { key: "ArrowUp", ctrlKey: true }, standardSecond: { key: "ArrowDown", ctrlKey: true } },
  { apple: "⌘←  ⌘→", standard: "Home  End", label: "Start or end of line", direction: ["lineStart", "lineEnd"], event: { key: "ArrowLeft", metaKey: true }, second: { key: "ArrowRight", metaKey: true }, standardEvent: { key: "Home" }, standardSecond: { key: "End" } },
  { apple: "⌘↖  ⌘↘", standard: "Ctrl+Home  Ctrl+End", label: "Start or end of document", direction: ["docStart", "docEnd"], event: { key: "Home", metaKey: true }, second: { key: "End", metaKey: true }, standardEvent: { key: "Home", ctrlKey: true }, standardSecond: { key: "End", ctrlKey: true } },
  { apple: "⇞  ⇟", standard: "PgUp  PgDn", label: "Move by screen", direction: ["pageUp", "pageDown"], event: { key: "PageUp" }, second: { key: "PageDown" } },
];

export function navigationShortcuts(platform: string = keyboardPlatform()): { keys: string; label: string }[] {
  return NAVIGATION_SHORTCUTS.map((row) => ({
    keys: platform === APPLE_PLATFORM ? row.apple : row.standard,
    label: row.label,
  }));
}
