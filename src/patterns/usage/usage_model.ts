// Adapted from Orca's usage-headline-sections and usage-percentage-display.
// Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import type { ReactNode } from "react";

export type UsageDisplay = "used" | "remaining";

export type UsageLimit = {
  id: string;
  label: string;
  usedPercent: number;
  resetsAt?: number | null;
  blocked?: boolean;
};

export type UsageProvider = {
  id: string;
  label: string;
  icon: ReactNode;
  windows: readonly UsageLimit[];
  fetchedAt?: number | null;
  plan?: string | null;
  creditsLabel?: string;
  note?: string;
  error?: string;
  /** Live CLI checks are a separate, confirmed action from refreshing cached reports. */
  check?: { explanation: string; onConfirm: () => void };
};

export function percentage(value: number, display: UsageDisplay) {
  if (!Number.isFinite(value)) return 0;
  const used = Math.round(Math.min(100, Math.max(0, value)));
  return display === "used" ? used : 100 - used;
}

// No snapshot is evidence for a new quota period. Keep expired readings out of the headline.
export function rosterRows(providers: readonly UsageProvider[], now: number) {
  return providers
    .map((provider) => {
      const windows = provider.windows
        .filter(
          (w) =>
            Number.isFinite(w.usedPercent) &&
            (w.resetsAt == null || w.resetsAt > now),
        )
        .sort((a, b) => b.usedPercent - a.usedPercent);
      const highest = windows[0]?.usedPercent ?? -1;
      return {
        ...provider,
        windows,
        expired: provider.windows.some(
          (w) => w.resetsAt != null && w.resetsAt <= now,
        ),
        highest,
        urgent:
          highest >= 90 ||
          windows.some((w) => w.blocked) ||
          Boolean(provider.error),
      };
    })
    .sort((a, b) => b.highest - a.highest);
}

export type UsageRow = ReturnType<typeof rosterRows>[number];

export function resetLabel(time: number, now: number) {
  const minutes = Math.max(1, Math.ceil((time - now) / 60_000));
  if (minutes < 60) return `Resets in ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Resets in ${hours}h ${minutes % 60}m`;
  return `Resets in ${Math.floor(hours / 24)}d ${hours % 24}h`;
}
