// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

export interface IdentitySettings {
  authorName?: unknown;
  authorInitials?: unknown;
}

/** The name set in Settings, or "" when none is. */
export function authorNameFor(settings: IdentitySettings | null | undefined): string {
  return String(settings?.authorName ?? "").trim();
}
