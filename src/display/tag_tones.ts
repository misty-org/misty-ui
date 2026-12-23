/** Finder's tag colors by name, in the order of its numbers: the first is number 1. */
export const tagToneNames = [
  "Gray",
  "Green",
  "Purple",
  "Blue",
  "Yellow",
  "Red",
  "Orange",
] as const;

/** Every color a tag can be picked in, by Finder's number. */
export const tagToneNumbers: ReadonlyArray<number> = tagToneNames.map(
  (_, index) => index + 1,
);

/**
 * The name of a Finder tag color, by Finder's number (1 Gray, 2 Green, 3 Purple, 4 Blue, 5 Yellow,
 * 6 Red, 7 Orange), for a menu of colors to pick. Any other number is "No color".
 */
export function tagToneName(color: number): string {
  return tagToneNames[color - 1] ?? "No color";
}
