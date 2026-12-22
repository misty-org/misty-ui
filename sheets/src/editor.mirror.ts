// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The text helpers an open edit uses: the tinted mirror behind it, and the
// "Keep waiting" offer after a stopped calculation.

import { currentScope, elementOf } from "./scope";
import {
  editSurface,
  fInput,
  inline,
  refMirrors,
} from "./editor.core";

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
  elementOf(currentScope(), "keep-waiting")?.remove();
}

export function offerKeepWaiting(what: string, again: () => void): void {
  const bar = elementOf(currentScope(), "tb-status");
  if (!bar || !bar.parentNode) return;
  clearKeepWaiting();
  const note = document.createElement("span");
  note.className = "warn";
  note.textContent = ` — stopped ${what} before it finished`;
  bar.append(note);
  const btn = document.createElement("button");
  btn.id = "keep-waiting";
  btn.className = "misty-sheets-btn keep-waiting";
  btn.textContent = "Keep waiting";
  btn.addEventListener("click", () => { btn.remove(); again(); });
  bar.parentNode.insertBefore(btn, bar.nextSibling);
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

export function mirrorFor(surface: HTMLInputElement | HTMLTextAreaElement): HTMLDivElement {
  let m = refMirrors.get(surface);
  if (m) return m;
  m = document.createElement("div");
  m.className = "ref-mirror";
  m.setAttribute("aria-hidden", "true");
  // Inserted as a sibling so it shares the surface's containing block.
  surface.parentNode?.insertBefore(m, surface);
  refMirrors.set(surface, m);
  // A multi-line surface scrolls by wheel and scrollbar too, not only when its
  // text changes; the tint has to move with it or it slides off its tokens.
  surface.addEventListener("scroll", () => {
    m.scrollTop = surface.scrollTop;
    m.scrollLeft = surface.scrollLeft;
  }, { passive: true });
  return m;
}

export function syncMirrorBox(surface: HTMLElement, m: HTMLElement): void {
  const cs = getComputedStyle(surface);
  for (const prop of MIRROR_PROPS) m.style[prop] = cs[prop];
  // A vertical scrollbar narrows the surface's text box; the mirror has none,
  // so it is given the same width back as padding or the two wrap differently.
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

