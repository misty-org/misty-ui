// SPDX-License-Identifier: Apache-2.0

export const EXTERNAL_LINK_SCHEMES = new Set(["http:", "https:", "mailto:"]);

export function resolveExternalTarget(url: unknown): URL | null {
  if (typeof url !== "string" || !url.trim()) return null;
  let target: URL;
  try {
    target = new URL(url, window.location.href);
  } catch {
    return null;
  }
  return EXTERNAL_LINK_SCHEMES.has(target.protocol) ? target : null;
}

export function blockedTargetMessage(url: string): string {
  let scheme = "";
  try {
    scheme = new URL(url, window.location.href).protocol;
  } catch {
    scheme = "";
  }
  return scheme ? `Blocked ${scheme} link scheme` : "Blocked an invalid link target";
}

export function followExternalTarget(url: string, report: (text: string, kind: string) => void): boolean {
  const target = resolveExternalTarget(url);
  if (!target) {
    report(blockedTargetMessage(url), "error");
    return false;
  }
  if (target.protocol === "mailto:") window.location.assign(target.href);
  else window.open(target.href, "_blank", "noopener,noreferrer");
  return true;
}
