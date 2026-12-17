/**
 * The frame every control shares at each size: its height and its corners. Fields, selects, search
 * boxes, chips, segmented tracks and buttons of one size line up edge for edge in a row, with the
 * same rounding, so none looks smaller than the one beside it.
 *
 * Controls take their frame from here and nowhere else (the control-frame architecture test), and
 * features never set a control's height or corners (the field-restyle and button-restyle UI rules).
 *
 * Desktop uses --ui-control-size for single-line controls. Nested actions
 * keep the same icon with half the inset in desktop_controls.css.
 * Touch and standalone hosts retain the size-specific frames below.
 */
export const controlFrame = {
  sm: "misty-control-frame h-6 rounded-md",
  md: "misty-control-frame h-8 rounded-lg",
  lg: "misty-control-frame h-9 rounded-lg",
} as const;

export type ControlFrameSize = keyof typeof controlFrame;

/** How far a field's text, or its leading icon, sits in from the frame's edge. */
export const fieldInset = {
  sm: "px-(--ui-icon-inset)",
  md: "px-(--ui-control-inset)",
} as const;
