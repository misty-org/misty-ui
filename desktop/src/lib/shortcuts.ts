/** The system a shortcut is drawn for: ⌘ on macOS, Ctrl elsewhere. */
export type ShortcutPlatform = "macos" | "windows" | "linux";

export type ShortcutSlot = "primary" | "alternate";

interface ParsedShortcut {
  alt: boolean;
  ctrl: boolean;
  key: string;
  meta: boolean;
  shift: boolean;
}

/** The system this page runs on, from the browser's own hint. */
export function detectShortcutPlatform(): ShortcutPlatform {
  const hint = typeof navigator === "undefined" ? "" : navigator.platform || navigator.userAgent;
  if (/mac/i.test(hint)) return "macos";
  if (/win/i.test(hint)) return "windows";
  return "linux";
}

export function parseShortcut(shortcut: string | null | undefined): ParsedShortcut | null {
  if (!shortcut?.trim()) return null;
  const parsed: ParsedShortcut = { alt: false, ctrl: false, key: "", meta: false, shift: false };
  for (const rawToken of shortcut.split("+")) {
    const token = rawToken.trim();
    if (!token) continue;
    const modifier = modifierToken(token);
    if (modifier) parsed[modifier] = true;
    else if (parsed.key) return null;
    else parsed.key = normalizeKey(token);
  }
  return parsed.key ? parsed : null;
}

export function normalizeShortcut(shortcut: string | null | undefined): string | null {
  const parsed = parseShortcut(shortcut);
  if (!parsed) return null;
  return [
    parsed.ctrl ? "Ctrl" : "",
    parsed.alt ? "Alt" : "",
    parsed.shift ? "Shift" : "",
    parsed.meta ? "Cmd" : "",
    canonicalKey(parsed.key),
  ]
    .filter(Boolean)
    .join("+");
}

export function shortcutMatchesEvent(
  shortcut: string | null | undefined,
  event: KeyboardEvent,
): boolean {
  const parsed = parseShortcut(shortcut);
  const shiftMatches =
    event.shiftKey === parsed?.shift || (parsed?.key === "plus" && !parsed.shift && event.shiftKey);
  return Boolean(
    parsed &&
    event.altKey === parsed.alt &&
    event.ctrlKey === parsed.ctrl &&
    event.metaKey === parsed.meta &&
    shiftMatches &&
    eventKey(event) === parsed.key,
  );
}

export function shortcutFromEvent(event: KeyboardEvent): string | null {
  const key = eventKey(event);
  if (!key || ["alt", "control", "meta", "shift"].includes(key)) return null;
  return normalizeShortcut(
    [
      event.ctrlKey ? "Ctrl" : "",
      event.altKey ? "Alt" : "",
      event.shiftKey && key !== "plus" ? "Shift" : "",
      event.metaKey ? "Cmd" : "",
      canonicalKey(key),
    ]
      .filter(Boolean)
      .join("+"),
  );
}

export function formatShortcut(
  shortcut: string | null | undefined,
  platform: ShortcutPlatform,
): string[] {
  const parsed = parseShortcut(shortcut);
  if (!parsed) return [];
  if (platform === "macos") {
    return [
      parsed.ctrl ? "⌃" : "",
      parsed.alt ? "⌥" : "",
      parsed.shift ? "⇧" : "",
      parsed.meta ? "⌘" : "",
      macKeycap(parsed.key),
    ].filter(Boolean);
  }
  return [
    parsed.ctrl ? "Ctrl" : "",
    parsed.alt ? "Alt" : "",
    parsed.shift ? "Shift" : "",
    parsed.meta ? "Meta" : "",
    namedKeycap(parsed.key),
  ].filter(Boolean);
}

export function formatShortcutLabel(
  shortcut: string | null | undefined,
  platform: ShortcutPlatform,
): string {
  return formatShortcut(shortcut, platform).join(platform === "macos" ? "" : "+");
}

export function isEditableShortcutTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest("input, textarea, select, [contenteditable='true'], [role='textbox']"),
  );
}

export function isReservedShortcut(shortcut: string, platform: ShortcutPlatform): string | null {
  const normalized = normalizeShortcut(shortcut);
  if (!normalized) return "Press a key together with any required modifiers.";
  if (
    platform === "macos" &&
    ["Cmd+Q", "Cmd+H", "Cmd+M", "Cmd+Space", "Cmd+Tab", "Ctrl+Cmd+Q", "Alt+Cmd+Escape"].includes(
      normalized,
    )
  )
    return `${formatShortcut(normalized, platform).join("")} is reserved by macOS.`;
  if (platform !== "macos" && parseShortcut(normalized)?.meta)
    return "The Command/Windows key is reserved for operating-system shortcuts on this platform.";
  if (
    platform !== "macos" &&
    ["Alt+F4", "Alt+Tab", "Ctrl+Escape", "Ctrl+Shift+Escape", "Ctrl+Alt+Delete"].includes(
      normalized,
    )
  )
    return `${formatShortcut(normalized, platform).join("+")} is reserved by the operating system.`;
  return null;
}

function modifierToken(token: string): "alt" | "ctrl" | "meta" | "shift" | null {
  switch (token.toLowerCase()) {
    case "alt":
    case "option":
      return "alt";
    case "cmd":
    case "command":
    case "meta":
    case "super":
      return "meta";
    case "control":
    case "ctrl":
      return "ctrl";
    case "shift":
      return "shift";
    case "cmdorctrl":
    case "primary":
      return detectShortcutPlatform() === "macos" ? "meta" : "ctrl";
    default:
      return null;
  }
}

function normalizeKey(token: string): string {
  const lower = token.toLowerCase();
  if (/^[a-z0-9]$/.test(lower) || /^f\d{1,2}$/.test(lower)) return lower;
  const aliases: Record<string, string> = {
    "`": "grave",
    backquote: "grave",
    ",": "comma",
    ";": "semicolon",
    ".": "period",
    "-": "minus",
    "−": "minus",
    "–": "minus",
    "=": "plus",
    "+": "plus",
    "[": "leftbracket",
    "]": "rightbracket",
    "\\": "backslash",
    left: "arrowleft",
    right: "arrowright",
    up: "arrowup",
    down: "arrowdown",
    del: "delete",
    esc: "escape",
    return: "enter",
    spacebar: "space",
    add: "plus",
    subtract: "minus",
    numpadadd: "plus",
    numpadsubtract: "minus",
  };
  return aliases[lower] ?? lower.replace(/ /g, "");
}

function eventKey(event: KeyboardEvent): string {
  if (/^Key[A-Z]$/.test(event.code)) return event.code.slice(3).toLowerCase();
  if (/^Digit[0-9]$/.test(event.code)) return event.code.slice(5);
  if (/^F\d{1,2}$/.test(event.code)) return event.code.toLowerCase();
  const codes: Record<string, string> = {
    Space: "space",
    Backquote: "grave",
    Backslash: "backslash",
    BracketLeft: "leftbracket",
    BracketRight: "rightbracket",
    Comma: "comma",
    Semicolon: "semicolon",
    Period: "period",
    Equal: "plus",
    Minus: "minus",
    NumpadAdd: "plus",
    NumpadSubtract: "minus",
    ArrowLeft: "arrowleft",
    ArrowRight: "arrowright",
    ArrowUp: "arrowup",
    ArrowDown: "arrowdown",
    PageUp: "pageup",
    PageDown: "pagedown",
  };
  return codes[event.code] ?? normalizeKey(event.key);
}

function canonicalKey(key: string): string {
  const names: Record<string, string> = {
    arrowleft: "ArrowLeft",
    arrowright: "ArrowRight",
    arrowup: "ArrowUp",
    arrowdown: "ArrowDown",
    backslash: "Backslash",
    comma: "Comma",
    semicolon: "Semicolon",
    period: "Period",
    grave: "Grave",
    leftbracket: "LeftBracket",
    rightbracket: "RightBracket",
    pageup: "PageUp",
    pagedown: "PageDown",
    plus: "Plus",
    minus: "Minus",
  };
  return (
    names[key] ?? (key.length === 1 ? key.toUpperCase() : key[0]?.toUpperCase() + key.slice(1))
  );
}

function macKeycap(key: string): string {
  const names: Record<string, string> = {
    arrowleft: "←",
    arrowright: "→",
    arrowup: "↑",
    arrowdown: "↓",
    backspace: "⌫",
    delete: "⌦",
    enter: "↩",
    escape: "Esc",
    grave: "`",
    comma: ",",
    semicolon: ";",
    period: ".",
    leftbracket: "[",
    rightbracket: "]",
    backslash: "\\",
    pageup: "Page Up",
    pagedown: "Page Down",
    plus: "+",
    minus: "−",
    tab: "Tab",
    space: "Space",
  };
  return names[key] ?? key.toUpperCase();
}

function namedKeycap(key: string): string {
  const names: Record<string, string> = {
    arrowleft: "Left",
    arrowright: "Right",
    arrowup: "Up",
    arrowdown: "Down",
    grave: "`",
    comma: ",",
    semicolon: ";",
    period: ".",
    leftbracket: "[",
    rightbracket: "]",
    backslash: "\\",
    pageup: "Page Up",
    pagedown: "Page Down",
    plus: "+",
    minus: "−",
  };
  return names[key] ?? (key.length === 1 ? key.toUpperCase() : canonicalKey(key));
}

const macKeyNames: Record<string, string> = {
  "⌘": "Ctrl",
  "⌃": "Ctrl",
  "⌥": "Alt",
  "⇧": "Shift",
  "⌫": "Backspace",
  "⌦": "Delete",
  "⇥": "Tab",
};

/**
 * A shortcut hint written with macOS symbols, as this system reads it: "⌘⇧D" becomes
 * "Ctrl+Shift+D" on Windows and Linux. Text without those symbols stays as it is.
 */
export function shortcutHint(
  text: string,
  platform: ShortcutPlatform = detectShortcutPlatform(),
): string {
  if (platform === "macos" || !/[⌘⌃⌥⇧⌫⌦⇥]/.test(text)) return text;
  const held = new Set<string>();
  let key = "";
  for (const symbol of text) {
    const name = macKeyNames[symbol] ?? symbol;
    if ("⌘⌃⌥⇧".includes(symbol)) held.add(name);
    else key += name;
  }
  if (held.size && key === "↵") key = "Enter";
  return [...["Ctrl", "Alt", "Shift"].filter((name) => held.has(name)), key]
    .filter(Boolean)
    .join("+");
}
