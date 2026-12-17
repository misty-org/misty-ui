// Map the same semantic colors used by Misty's chrome to terminal palette slots.
// Consumers resolve variables from their own window, then overlay any explicit
// terminal theme. Shell colors remain independent of the active Space.
export const terminalColorTokens = {
  foreground: "--misty-theme-text",
  cursor: "--misty-theme-text-bright",
  cursorAccent: "--misty-theme-bg",
  selectionBackground: "--misty-theme-active",
  selectionForeground: "--misty-theme-text-bright",
  red: "--tone-group-red",
  green: "--tone-group-green",
  yellow: "--tone-group-yellow",
  blue: "--tone-group-blue",
  magenta: "--tone-group-purple",
  cyan: "--tone-group-cyan",
  white: "--misty-theme-text",
  brightBlack: "--misty-theme-text-muted",
  brightRed: "--tone-group-red",
  brightGreen: "--tone-group-green",
  brightYellow: "--tone-group-yellow",
  brightBlue: "--tone-group-blue",
  brightMagenta: "--tone-group-pink",
  brightCyan: "--tone-group-cyan",
  brightWhite: "--misty-theme-text-bright",
} as const;
