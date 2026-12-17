import { useLayoutEffect } from "react";

// Misty owns the destination property names. A manifest never supplies CSS,
// selectors, class names, or arbitrary custom properties to the app window.
const appTokens = {
  "--misty-theme-workspace": "--background",
  "--misty-theme-bg": "--background",
  "--misty-theme-card": "--card",
  "--misty-theme-sidebar": "--worktree-sidebar",
  "--workspace-tab-surface-top": "--sidebar",
  "--workspace-tab-surface": "--tab-bar",
  "--workspace-tab-text": "--foreground",
  "--workspace-tab-muted": "--muted-foreground",
  "--misty-theme-text": "--foreground",
  "--misty-theme-text-bright": "--foreground",
  "--misty-theme-text-muted": "--muted-foreground",
  "--misty-theme-border": "--border",
  "--misty-theme-border-strong": "--floating-border",
  "--misty-theme-hover": "--accent",
  "--misty-theme-active": "--secondary",
} as const;
export const terminalPaletteKeys = [
  "foreground",
  "background",
  "cursor",
  "cursorAccent",
  "selectionBackground",
  "selectionForeground",
  "black",
  "red",
  "green",
  "yellow",
  "blue",
  "magenta",
  "cyan",
  "white",
  "brightBlack",
  "brightRed",
  "brightGreen",
  "brightYellow",
  "brightBlue",
  "brightMagenta",
  "brightCyan",
  "brightWhite",
] as const;
type Colors = Readonly<Record<string, string>>;
/** Apply validated color tokens while a Space owns this window. */
export function usePluginPalette(app?: Colors, terminal?: Colors) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const old = new Map<string, string>();
    const apply = (name: string, color: string | undefined) => {
      if (!color) return;
      old.set(name, root.style.getPropertyValue(name));
      root.style.setProperty(name, color);
    };
    if (app) {
      for (const [name, source] of Object.entries(appTokens))
        apply(name, app[source]);
    }
    if (terminal) {
      for (const key of terminalPaletteKeys)
        apply(`--misty-terminal-${key}`, terminal[key]);
    }
    return () => {
      old.forEach((value, name) => {
        if (value) root.style.setProperty(name, value);
        else root.style.removeProperty(name);
      });
    };
  }, [app, terminal]);
}
