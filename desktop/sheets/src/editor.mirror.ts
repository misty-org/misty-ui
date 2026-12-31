// SPDX-License-Identifier: Apache-2.0

// Formula reference highlight mirror & "Keep waiting" offer backed by `sheetsUiSlice`.

import {
  editSurface,
  fInput,
  inline,
  refMirrors,
} from "./editor.core";
import { setSheetsUi } from "./sheetsUiStore";

const MIRROR_PROPS = [
  "fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing",
  "lineHeight", "textIndent", "paddingTop", "paddingRight", "paddingBottom",
  "paddingLeft", "borderTopWidth", "borderRightWidth", "borderBottomWidth",
  "borderLeftWidth", "boxSizing", "whiteSpace", "textAlign", "overflowWrap", "wordBreak",
] as const;

export function wasStopped(err: unknown): boolean {
  const msg = err && typeof err === "object" && "message" in err && (err as { message: unknown }).message
    ? (err as { message: unknown }).message
    : err;
  return /SHEETS-IMP-0007/.test(String(msg));
}

export function clearKeepWaiting(): void {
  setSheetsUi({ keepWaiting: null });
}

export function offerKeepWaiting(what: string, again: () => void): void {
  setSheetsUi({
    keepWaiting: {
      label: `Stopped ${what} before it finished`,
      onAgain: () => {
        setSheetsUi({ keepWaiting: null });
        again();
      },
    },
  });
}

export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const then = Date.parse(iso.endsWith("Z") ? iso : iso + "Z");
  if (!Number.isFinite(then)) return "";
  const secs = Math.round((Date.now() - then) / 1000);
  if (secs < 45) return "just now";
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(then).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function mirrorFor(surface: HTMLInputElement | HTMLTextAreaElement): HTMLDivElement | null {
  let m = refMirrors.get(surface);
  if (m) return m;
  const existing = surface.parentElement?.querySelector<HTMLDivElement>(".ref-mirror") ?? null;
  if (existing) {
    refMirrors.set(surface, existing);
    surface.addEventListener("scroll", () => {
      existing.scrollTop = surface.scrollTop;
      existing.scrollLeft = surface.scrollLeft;
    }, { passive: true });
  }
  return existing;
}

export function syncMirrorBox(surface: HTMLElement, m: HTMLElement): void {
  const cs = getComputedStyle(surface);
  for (const prop of MIRROR_PROPS) m.style[prop] = cs[prop];
  const bar = surface.offsetWidth - surface.clientWidth
    - (parseFloat(cs.borderLeftWidth) || 0) - (parseFloat(cs.borderRightWidth) || 0);
  if (bar > 0) m.style.paddingRight = (parseFloat(cs.paddingRight) || 0) + bar + "px";
  m.style.left = surface.offsetLeft + "px";
  m.style.top = surface.offsetTop + "px";
  m.style.width = surface.offsetWidth + "px";
  m.style.height = surface.offsetHeight + "px";
}

export function mirrorEdit(): void {
  if (!editSurface) return;
  if (editSurface === inline) fInput.value = inline.value;
  else inline.value = fInput.value;
}
