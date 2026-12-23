import { afterEach, describe, expect, it, vi } from "vitest";
import {
  detectShortcutPlatform,
  formatShortcut,
  formatShortcutLabel,
  isEditableShortcutTarget,
  isReservedShortcut,
  normalizeShortcut,
  parseShortcut,
  shortcutFromEvent,
  shortcutHint,
  shortcutMatchesEvent,
} from "./shortcuts";

afterEach(() => {
  vi.restoreAllMocks();
});

const onPlatform = (platform: string) => vi.spyOn(navigator, "platform", "get").mockReturnValue(platform);

describe("detectShortcutPlatform", () => {
  it("reads the platform from the browser", () => {
    onPlatform("MacIntel");
    expect(detectShortcutPlatform()).toBe("macos");
    onPlatform("Win32");
    expect(detectShortcutPlatform()).toBe("windows");
    onPlatform("Linux x86_64");
    expect(detectShortcutPlatform()).toBe("linux");
  });

  it("makes CmdOrCtrl the platform's own modifier", () => {
    onPlatform("MacIntel");
    expect(normalizeShortcut("CmdOrCtrl+K")).toBe("Cmd+K");
    onPlatform("Win32");
    expect(normalizeShortcut("Primary+K")).toBe("Ctrl+K");
  });
});

describe("parseShortcut", () => {
  it("refuses empty shortcuts, two keys, or modifiers alone", () => {
    expect(parseShortcut("")).toBeNull();
    expect(parseShortcut("   ")).toBeNull();
    expect(parseShortcut(null)).toBeNull();
    expect(parseShortcut("Ctrl+K+J")).toBeNull();
    expect(parseShortcut("Ctrl+Shift")).toBeNull();
  });

  it("reads key aliases", () => {
    expect(normalizeShortcut("Super+esc")).toBe("Cmd+Escape");
    expect(normalizeShortcut("Ctrl+`")).toBe("Ctrl+Grave");
    expect(normalizeShortcut("Ctrl+[")).toBe("Ctrl+LeftBracket");
    expect(normalizeShortcut("Ctrl+]")).toBe("Ctrl+RightBracket");
    expect(normalizeShortcut("Ctrl+\\")).toBe("Ctrl+Backslash");
    expect(normalizeShortcut("Alt+,")).toBe("Alt+Comma");
    expect(normalizeShortcut("Alt+.")).toBe("Alt+Period");
    expect(normalizeShortcut("Meta+return")).toBe("Cmd+Enter");
    expect(normalizeShortcut("Ctrl+Page Up")).toBe("Ctrl+PageUp");
    expect(normalizeShortcut("Control+F12")).toBe("Ctrl+F12");
    expect(normalizeShortcut("Ctrl+del")).toBe("Ctrl+Delete");
    expect(normalizeShortcut("Ctrl+spacebar")).toBe("Ctrl+Space");
    expect(normalizeShortcut("Ctrl+up")).toBe("Ctrl+ArrowUp");
    expect(normalizeShortcut("Ctrl+down")).toBe("Ctrl+ArrowDown");
    expect(normalizeShortcut("Ctrl+right")).toBe("Ctrl+ArrowRight");
    expect(normalizeShortcut("Ctrl+–")).toBe("Ctrl+Minus");
  });
});

describe("shortcutFromEvent", () => {
  it("recognizes the physical Space key in a native input-source chord", () => {
    const event = press({ code: "Space", key: " ", ctrlKey: true });
    expect(shortcutFromEvent(event)).toBe("Ctrl+Space");
    expect(shortcutMatchesEvent("Ctrl+Space", event)).toBe(true);
    expect(isReservedShortcut("Cmd+Space", "macos")).toBeTruthy();
  });

  const press = (init: KeyboardEventInit) => new KeyboardEvent("keydown", init);

  it("records what was pressed, by its physical key", () => {
    expect(shortcutFromEvent(press({ code: "Digit3", key: "#", metaKey: true, shiftKey: true }))).toBe("Shift+Cmd+3");
    expect(shortcutFromEvent(press({ code: "F5", key: "F5", altKey: true }))).toBe("Alt+F5");
    expect(shortcutFromEvent(press({ code: "BracketLeft", key: "[", ctrlKey: true }))).toBe("Ctrl+LeftBracket");
    expect(shortcutFromEvent(press({ code: "PageDown", key: "PageDown" }))).toBe("PageDown");
    expect(shortcutFromEvent(press({ code: "", key: "Enter", metaKey: true }))).toBe("Cmd+Enter");
  });

  it("records nothing for a modifier on its own", () => {
    expect(shortcutFromEvent(press({ code: "ShiftLeft", key: "Shift", shiftKey: true }))).toBeNull();
    expect(shortcutFromEvent(press({ code: "MetaLeft", key: "Meta", metaKey: true }))).toBeNull();
  });

  it("matches only the exact modifiers", () => {
    const event = press({ code: "KeyK", key: "k", ctrlKey: true, shiftKey: true });
    expect(shortcutMatchesEvent("Ctrl+Shift+K", event)).toBe(true);
    expect(shortcutMatchesEvent("Ctrl+K", event)).toBe(false);
    expect(shortcutMatchesEvent(null, event)).toBe(false);
  });
});

describe("formatShortcut", () => {
  it("draws Mac keycaps", () => {
    expect(formatShortcut("Ctrl+Alt+Shift+Cmd+K", "macos")).toEqual(["⌃", "⌥", "⇧", "⌘", "K"]);
    expect(formatShortcutLabel("Cmd+Left", "macos")).toBe("⌘←");
    expect(formatShortcutLabel("Cmd+Backspace", "macos")).toBe("⌘⌫");
    expect(formatShortcutLabel("Cmd+Plus", "macos")).toBe("⌘+");
    expect(formatShortcutLabel("Cmd+Minus", "macos")).toBe("⌘−");
    expect(formatShortcutLabel("Cmd+Escape", "macos")).toBe("⌘Esc");
    expect(formatShortcutLabel("Shift+Tab", "macos")).toBe("⇧Tab");
    expect(formatShortcutLabel("Cmd+PageUp", "macos")).toBe("⌘Page Up");
    expect(formatShortcutLabel("Cmd+F1", "macos")).toBe("⌘F1");
    expect(formatShortcut("", "macos")).toEqual([]);
  });

  it("spells keys out elsewhere", () => {
    expect(formatShortcut("Ctrl+Alt+Shift+Cmd+K", "windows")).toEqual(["Ctrl", "Alt", "Shift", "Meta", "K"]);
    expect(formatShortcutLabel("Ctrl+Up", "linux")).toBe("Ctrl+Up");
    expect(formatShortcutLabel("Ctrl+Comma", "windows")).toBe("Ctrl+,");
    expect(formatShortcutLabel("Ctrl+Enter", "windows")).toBe("Ctrl+Enter");
    expect(formatShortcutLabel("Ctrl+PageDown", "windows")).toBe("Ctrl+Page Down");
  });
});

describe("shortcutHint", () => {
  it("names macOS symbols on Windows and Linux", () => {
    expect(shortcutHint("⌘⇧D", "macos")).toBe("⌘⇧D");
    expect(shortcutHint("⇧⌘T", "windows")).toBe("Ctrl+Shift+T");
    expect(shortcutHint("⌘⌥C", "linux")).toBe("Ctrl+Alt+C");
    expect(shortcutHint("⌘↵", "windows")).toBe("Ctrl+Enter");
    expect(shortcutHint("⌘⌫", "windows")).toBe("Ctrl+Backspace");
    expect(shortcutHint("⌘", "windows")).toBe("Ctrl");
    expect(shortcutHint("↵", "windows")).toBe("↵");
    expect(shortcutHint("Ctrl+K", "windows")).toBe("Ctrl+K");
  });
});

describe("isReservedShortcut", () => {
  it("says which shortcuts the system keeps", () => {
    expect(isReservedShortcut("Cmd+Q", "macos")).toBe("⌘Q is reserved by macOS.");
    expect(isReservedShortcut("Cmd+K", "macos")).toBeNull();
    expect(isReservedShortcut("Alt+F4", "windows")).toBe("Alt+F4 is reserved by the operating system.");
    expect(isReservedShortcut("Cmd+K", "linux")).toMatch(/reserved for operating-system shortcuts/);
    expect(isReservedShortcut("", "linux")).toBe("Press a key together with any required modifiers.");
    expect(isReservedShortcut("Ctrl+K", "windows")).toBeNull();
  });
});

describe("isEditableShortcutTarget", () => {
  it("knows where typing goes", () => {
    document.body.innerHTML = '<input id="a"><div contenteditable="true"><span id="b"></span></div><div role="textbox" id="c"></div><button id="d"></button>';
    expect(isEditableShortcutTarget(document.getElementById("a"))).toBe(true);
    expect(isEditableShortcutTarget(document.getElementById("b"))).toBe(true);
    expect(isEditableShortcutTarget(document.getElementById("c"))).toBe(true);
    expect(isEditableShortcutTarget(document.getElementById("d"))).toBe(false);
    expect(isEditableShortcutTarget(window)).toBe(false);
    document.body.innerHTML = "";
  });
});
