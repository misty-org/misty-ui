const pressureStops = [
  { at: 0, tone: "teal" },
  { at: 0.55, tone: "blue" },
  { at: 0.78, tone: "amber" },
  { at: 0.92, tone: "orange" },
  { at: 1, tone: "red" },
] as const;

/** Calibrated semantic tone color from quota pressure (0 to 100% used). */
export function usageTone(usedPercent: number, blocked = false): string {
  if (blocked) return "var(--color-tone-red)";
  const p = Math.min(1, Math.max(0, Number.isFinite(usedPercent) ? usedPercent / 100 : 0));
  for (let i = 0; i < pressureStops.length - 1; i += 1) {
    const start = pressureStops[i]!;
    const end = pressureStops[i + 1]!;
    if (p <= end.at) {
      const span = end.at - start.at;
      const share = span > 0 ? Math.round(((p - start.at) / span) * 100) : 0;
      if (share <= 0) return `var(--color-tone-${start.tone})`;
      if (share >= 100) return `var(--color-tone-${end.tone})`;
      return `color-mix(in oklab, var(--color-tone-${end.tone}) ${share}%, var(--color-tone-${start.tone}))`;
    }
  }
  return "var(--color-tone-red)";
}

/** Subtle same-hue depth tone paired with `usageTone` for crisp non-neon fills. */
export function usageTailTone(usedPercent: number, blocked = false): string {
  const lead = usageTone(usedPercent, blocked);
  return `color-mix(in oklab, ${lead} 84%, var(--color-charcoal-card))`;
}

export type UsageSeverity = "critical" | "high" | "moderate" | "calm";

export function usageSeverity(usedPercent: number, blocked = false): UsageSeverity {
  if (blocked || usedPercent >= 90) return "critical";
  if (usedPercent >= 75) return "high";
  if (usedPercent >= 45) return "moderate";
  return "calm";
}

/** Friendly relative age for the last CLI reading, keeping full timestamps in a tooltip. */
export function formatReportAge(fetchedAt: number, now: number): string {
  const diffMs = Math.max(0, now - fetchedAt);
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(fetchedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}
