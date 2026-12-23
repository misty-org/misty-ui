/** The springs every surface moves with, as the desktop's touch gestures use them. */
export const springs = {
  snappy: { stiffness: 440, damping: 38, mass: 1 },
  gentle: { stiffness: 300, damping: 34, mass: 1 },
  sheet: { stiffness: 224, damping: 27.5, mass: 1 },
} as const;

/** How far a surface follows a finger past its end, as iOS scrollers do. */
export function rubberBand(distance: number, size: number) {
  "worklet";
  return (1 - 1 / ((distance * 0.55) / size + 1)) * size;
}
