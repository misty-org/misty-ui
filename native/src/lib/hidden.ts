/** Keeps decoration from VoiceOver and TalkBack. */
export const hidden = (on = true) => ({ accessibilityElementsHidden: on, importantForAccessibility: on ? "no-hide-descendants" : "auto" }) as const;
