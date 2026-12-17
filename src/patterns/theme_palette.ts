// Adapted from T3 Code apps/web/src/themePalette.ts (3230a8a3).
// Copyright (c) 2026 T3 Tools Inc. MIT, see NOTICE. Keep the donor's
// contrast solver and expose only opaque sRGB values for desktop chrome.
type ThemeRgbColor = { r: number; g: number; b: number };
export type ChromeMode = "dark" | "light";
export type ChromeColors = { canvas: string; accent: string };
export type ChromePalette = Partial<Record<ChromeMode, ChromeColors>>;
export const standardChromeColors: Readonly<
  Record<ChromeMode, Readonly<ChromeColors>>
> = {
  dark: { canvas: "#0f0f11", accent: "#8ab4f8" },
  light: { canvas: "#fbfbfc", accent: "#1a73e8" },
};
function rgb(value: string): ThemeRgbColor {
  return {
    r: parseInt(value.slice(1, 3), 16),
    g: parseInt(value.slice(3, 5), 16),
    b: parseInt(value.slice(5, 7), 16),
  };
}
function themeRgbToHexColor(color: ThemeRgbColor): string {
  return `#${[color.r, color.g, color.b]
    .map((channel) =>
      Math.round(Math.min(255, Math.max(0, channel)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}
function mixThemeRgbColors(
  base: ThemeRgbColor,
  overlay: ThemeRgbColor,
  amount: number,
): ThemeRgbColor {
  return {
    r: base.r + (overlay.r - base.r) * amount,
    g: base.g + (overlay.g - base.g) * amount,
    b: base.b + (overlay.b - base.b) * amount,
  };
}

function themeRelativeLuminance(color: ThemeRgbColor): number {
  const linearize = (channel: number) => {
    const normalized = channel / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4;
  };

  return (
    0.2126 * linearize(color.r) +
    0.7152 * linearize(color.g) +
    0.0722 * linearize(color.b)
  );
}
function themeContrastRatio(
  first: ThemeRgbColor,
  second: ThemeRgbColor,
): number {
  const firstLuminance = themeRelativeLuminance(first);
  const secondLuminance = themeRelativeLuminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);
  return (lighter + 0.05) / (darker + 0.05);
}
function readableThemeText(
  background: ThemeRgbColor,
  foreground: ThemeRgbColor,
  amount: number,
  minimumRatio: number,
): ThemeRgbColor {
  const softened = mixThemeRgbColors(foreground, background, amount);
  if (themeContrastRatio(softened, background) >= minimumRatio) return softened;

  let readable = foreground;
  let lowerAmount = 0;
  let upperAmount = amount;
  for (let index = 0; index < 12; index += 1) {
    const candidateAmount = (lowerAmount + upperAmount) / 2;
    const candidate = mixThemeRgbColors(
      foreground,
      background,
      candidateAmount,
    );
    if (themeContrastRatio(candidate, background) >= minimumRatio) {
      readable = candidate;
      lowerAmount = candidateAmount;
    } else {
      upperAmount = candidateAmount;
    }
  }
  return readable;
}

const STANDARD_LIGHT_MUTED_CONTRAST = 4.705;
const STANDARD_DARK_MUTED_CONTRAST = 5.082;

function standardMutedThemeText(
  background: ThemeRgbColor,
  foreground: ThemeRgbColor,
): ThemeRgbColor {
  const target =
    themeRelativeLuminance(background) < 0.179
      ? STANDARD_DARK_MUTED_CONTRAST
      : STANDARD_LIGHT_MUTED_CONTRAST;
  return readableThemeText(background, foreground, 1, target);
}
export function chromeColorLiteral(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length === 7 &&
    /^#[0-9a-f]{6}$/i.test(value)
  );
}
// Preserve the selected mode and Misty's existing semantic status palette.
export function chromeCanvasReadable(mode: ChromeMode, value: string) {
  if (!chromeColorLiteral(value)) return false;
  const brightness = themeRelativeLuminance(rgb(value));
  return mode === "dark" ? brightness <= 0.028 : brightness >= 0.76;
}
export function parseChromePalette(value: unknown): ChromePalette | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const result: ChromePalette = {};
  for (const mode of ["dark", "light"] as const) {
    if (!Object.hasOwn(value, mode)) continue;
    const item = (value as Record<string, unknown>)[mode];
    if (
      !item ||
      typeof item !== "object" ||
      !("canvas" in item) ||
      !("accent" in item) ||
      !chromeColorLiteral(item.canvas) ||
      !chromeCanvasReadable(mode, item.canvas) ||
      !chromeColorLiteral(item.accent)
    )
      return;
    result[mode] = {
      canvas: item.canvas.toLowerCase(),
      accent: item.accent.toLowerCase(),
    };
  }
  return result;
}
export function chromeColorTokens(
  mode: ChromeMode,
  colors?: ChromeColors,
): Record<string, string> {
  if (!colors || !parseChromePalette({ [mode]: colors })) return {};
  const base = rgb(colors.canvas);
  const accent = rgb(colors.accent);
  const dark = mode === "dark";
  const ink = rgb(dark ? "#e6e6e9" : "#26262a");
  function mix(color: ThemeRgbColor, amount: number) {
    return themeRgbToHexColor(mixThemeRgbColors(base, color, amount));
  }
  const tint = mixThemeRgbColors(ink, accent, 0.64);
  const active = mix(tint, dark ? 0.22 : 0.16);
  const muted = themeRgbToHexColor(standardMutedThemeText(rgb(active), ink));
  return {
    "--misty-theme-bg": colors.canvas,
    "--misty-theme-workspace": colors.canvas,
    "--workspace-tab-surface": colors.canvas,
    "--workspace-tab-surface-top": colors.canvas,
    "--workspace-tab-muted": muted,
    "--misty-theme-card": colors.canvas,
    "--misty-theme-sidebar": mix(accent, 0.035),
    "--misty-theme-hover": mix(tint, dark ? 0.115 : 0.085),
    "--misty-theme-active": active,
    "--misty-theme-border": mix(tint, dark ? 0.09 : 0.12),
    "--misty-theme-border-strong": mix(tint, dark ? 0.17 : 0.19),
    "--misty-theme-text-muted": muted,
  };
}
