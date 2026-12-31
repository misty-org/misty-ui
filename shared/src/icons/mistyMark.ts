/**
 * Misty's mark as its app icon has it: an M whose left stroke curls into a drop, as two strokes with round ends.
 * The desktop's and the phone's `MistyMark` both draw these, so a change here changes the logo in both.
 */
export const mistyMark = {
  viewBox: "36 36 440 440",
  strokeWidth: 28.4,
  strokes: [
    "M183.5 405L162 430.5C151.75 439.5 139.25 446.25 123.25 446.25C91.25 446.25 66 418.5 66 384.25V125.5C66 92.25 92.25 66.25 123.75 66.25C146.5 66.25 161.25 74 172.5 87.75L302.5 237.75C319 257.5 332 281.75 332 307C332 351.75 302.75 382.25 260.25 382.25C220.25 382.25 187.3 350.5 187.3 309.5C187.3 279 197 259 229.5 218.5",
    "M334 406L352.75 428C365 440.5 377 446.25 391.5 446.25C421.75 446.25 446 419 446 383V123C446 92 421 66.25 390.5 66.25C373 66.25 359 75 350 84.5L287 157",
  ],
} as const;
