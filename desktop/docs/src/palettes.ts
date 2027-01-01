// SPDX-License-Identifier: Apache-2.0

export const TEXT_STANDARD_COLORS = Object.freeze([
  "#000000", "#434343", "#666666", "#999999", "#b7b7b7", "#cccccc", "#d9d9d9", "#efefef", "#f3f3f3", "#ffffff",
  "#980000", "#ff0000", "#ff9900", "#ffff00", "#00ff00", "#00ffff", "#4a86e8", "#0000ff", "#9900ff", "#ff00ff",
]);

export interface HighlightColor {
  name: string;
  hex: string;
  label: string;
}

export const HIGHLIGHT_COLORS: readonly HighlightColor[] = Object.freeze([
  { name: "yellow", hex: "#ffff00", label: "Yellow" },
  { name: "green", hex: "#00ff00", label: "Bright green" },
  { name: "cyan", hex: "#00ffff", label: "Turquoise" },
  { name: "magenta", hex: "#ff00ff", label: "Pink" },
  { name: "blue", hex: "#0000ff", label: "Blue" },
  { name: "red", hex: "#ff0000", label: "Red" },
  { name: "darkYellow", hex: "#808000", label: "Dark yellow" },
  { name: "darkGreen", hex: "#008000", label: "Green" },
  { name: "darkCyan", hex: "#008080", label: "Teal" },
  { name: "darkMagenta", hex: "#800080", label: "Violet" },
  { name: "darkRed", hex: "#800000", label: "Dark red" },
  { name: "darkBlue", hex: "#000080", label: "Dark blue" },
  { name: "darkGray", hex: "#808080", label: "Gray 50%" },
  { name: "lightGray", hex: "#c0c0c0", label: "Gray 25%" },
  { name: "black", hex: "#000000", label: "Black" },
  { name: "white", hex: "#ffffff", label: "White" },
]);

const HIGHLIGHT_HEX = new Map(HIGHLIGHT_COLORS.map((c) => [c.name, c.hex]));

export const HIGHLIGHT_LABEL = new Map(HIGHLIGHT_COLORS.map((c) => [c.name, c.label]));

export function highlightHex(name: string | null | undefined): string | null {
  return name && name !== "none" ? HIGHLIGHT_HEX.get(name) ?? null : null;
}
