/**
 * The swatches a role's color picker offers first: the app's pastels, the same ones a person's
 * avatar wears. A role may also take any other color.
 */
export const roleColorPresets = [
  "#eab7ab",
  "#f0c38e",
  "#f0d58c",
  "#c5cf8e",
  "#a0c4d4",
  "#d3b3c9",
  "#d5c9b8",
] as const;

/** What the presets are called, in the same order, for people who hear them. */
export const roleColorNames = [
  "Coral",
  "Orange",
  "Yellow",
  "Green",
  "Blue",
  "Pink",
  "Sand",
] as const;

/** A role color as the server stores it: "#rrggbb", or empty for none. */
export function isRoleColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

/** Mixes two "#rrggbb" colors, for a client whose styles can't. `share` is how much is the first. */
export function mixedColor(color: string, into: string, share: number): string {
  if (!isRoleColor(color) || !isRoleColor(into)) return color;
  const part = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  return `#${[1, 3, 5]
    .map((at) =>
      Math.round(part(color, at) * share + part(into, at) * (1 - share)),
    )
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}
