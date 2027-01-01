// SPDX-License-Identifier: Apache-2.0

export function announcementRegion(kind: string): "assertive" | "polite" {
  return kind === "error" ? "assertive" : "polite";
}

export function statusClassName(kind: string): string {
  return `status ${kind}`;
}

export interface DocumentStateBadge {
  icon: string;
  text: string;
  key: string;
}

export const DOCUMENT_STATE_BADGES: Record<"opened" | "edited" | "downloaded", DocumentStateBadge> = {
  opened: { icon: "check_circle", text: "Opened", key: "status.state.opened" },
  edited: { icon: "edit", text: "Edited", key: "status.state.edited" },
  downloaded: { icon: "download_done", text: "Downloaded", key: "status.state.downloaded" },
};

export function documentStateBadge(state: string): DocumentStateBadge & { state: string } {
  const known = Object.hasOwn(DOCUMENT_STATE_BADGES, state);
  const badge = known ? DOCUMENT_STATE_BADGES[state as keyof typeof DOCUMENT_STATE_BADGES] : DOCUMENT_STATE_BADGES.opened;
  return { state: known ? state : "opened", ...badge };
}

export function needsToast(kind: string, statusLineVisible: boolean): boolean {
  return kind === "error" || !statusLineVisible;
}

export function backgroundProgressMayPaint(lineText: string | null | undefined, lineIsProgress: unknown): boolean {
  return !lineText || lineIsProgress === true;
}

export function toastDuration(kind: string): number {
  return kind === "error" ? 6000 : 3500;
}

export function isObjectSelectionStatus(text: string | null | undefined): boolean {
  return /^(Image|Shape|Text box|Object) selected/.test(text ?? "");
}
