import { useCSSVariable } from "uniwind";

export type ThemeColor =
  | "charcoal-bg"
  | "charcoal-card"
  | "charcoal-hover"
  | "charcoal-border"
  | "charcoal-border-strong"
  | "cream"
  | "cream-bright"
  | "cream-muted"
  | "danger"
  | "state-idle"
  | "state-working"
  | "state-waiting"
  | "state-failed"
  | "state-done"
  | "tone-added"
  | "tone-removed"
  | "tone-changed"
  | "tone-merged"
  | `tone-${"blue" | "red" | "green" | "orange" | "violet" | "pink" | "amber" | "teal"}`;

/** A theme color as a value, for the few places a class can't reach, such as a drawing's stroke. */
export function useThemeColor(name: ThemeColor): string {
  return String(useCSSVariable(`--color-${name}`) ?? "transparent");
}
