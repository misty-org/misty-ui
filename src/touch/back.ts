import { useEffect, useRef } from "react";
import { useTouch } from "../lib/FormFactor";

export type BackPhase = "start" | "progress" | "cancel" | "commit";

export type BackEdge = "left" | "right";

/** One step of a back gesture as the phone shell reports it in `misty:back`. */
export type BackEvent = {
  phase: BackPhase;
  progress: number;
  edge: BackEdge;
  x: number;
  y: number;
};

/**
 * What answers back, from the top of the screen down: an action sheet's submenu page, a sheet, an
 * alert dialog, a search with focus, a stack's page, then the tab bar going back to its first tab.
 * A handler on a higher layer always wins; on the same layer, the one made active last wins.
 */
export type BackLayer = "submenu" | "sheet" | "dialog" | "search" | "page" | "tab";

const layerOrder: Record<BackLayer, number> = {
  tab: 0,
  page: 1,
  search: 2,
  dialog: 3,
  sheet: 4,
  submenu: 5,
};

export type BackHandlers = {
  layer: BackLayer;
  onStart?: (edge: BackEdge) => void;
  onProgress?: (progress: number, edge: BackEdge) => void;
  onCancel?: () => void;
  onBack: () => void;
};

declare global {
  interface Window {
    __mistySetBackEnabled?: (enabled: boolean) => void;
  }
}

type Entry = {
  active: boolean;
  since: number;
  handlers: { current: BackHandlers };
};

const entries = new Set<Entry>();
let clock = 0;
let held: Entry | null = null;
let reported = false;
let installed = false;

function top(): Entry | null {
  let best: Entry | null = null;
  for (const entry of entries) {
    if (!entry.active) continue;
    if (!best) {
      best = entry;
      continue;
    }
    const rank = layerOrder[entry.handlers.current.layer];
    const bestRank = layerOrder[best.handlers.current.layer];
    if (rank > bestRank || (rank === bestRank && entry.since > best.since)) best = entry;
  }
  return best;
}

function report() {
  const any = [...entries].some((entry) => entry.active);
  if (any === reported) return;
  reported = any;
  try {
    window.__mistySetBackEnabled?.(any);
  } catch {}
}

function onBackEvent(event: Event) {
  const detail = (event as CustomEvent<Partial<BackEvent>>).detail ?? {};
  const edge: BackEdge = detail.edge === "right" ? "right" : "left";
  const progress = Math.min(1, Math.max(0, Number(detail.progress) || 0));
  if (held && !entries.has(held)) held = null;
  switch (detail.phase) {
    case "start": {
      if (held) held.handlers.current.onCancel?.();
      held = top();
      held?.handlers.current.onStart?.(edge);
      return;
    }
    case "progress":
      held?.handlers.current.onProgress?.(progress, edge);
      return;
    case "cancel": {
      const entry = held;
      held = null;
      entry?.handlers.current.onCancel?.();
      return;
    }
    case "commit": {
      const entry = held ?? top();
      held = null;
      entry?.handlers.current.onBack();
      return;
    }
  }
}

function onEscape() {
  if (held) return;
  top()?.handlers.current.onBack();
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || held) return;
  const entry = top();
  if (!entry) return;
  event.preventDefault();
  entry.handlers.current.onBack();
}

function install() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("misty:back", onBackEvent);
  window.addEventListener("misty:escape", onEscape);
  window.addEventListener("keydown", onKeyDown, true);
}

/**
 * Answers back on a touch screen while `active`: Android's system and predictive back (`misty:back`
 * from the phone shell, `start`, `progress` and `cancel` while the gesture runs, then `commit`),
 * VoiceOver's escape (`misty:escape`) and Escape on a keyboard. The topmost active handler (see
 * `BackLayer`) takes each back, and holds a gesture it started until the gesture is cancelled or
 * committed; a 3-button back arrives as a bare commit. On touch this is the only thing that answers
 * Escape: it marks the key handled, so a Radix layer under it doesn't close as well. The phone shell
 * is told whether any handler is active, so with none Android plays its own back to home. On a
 * computer it does nothing.
 */
export function useBackHandler(active: boolean, handlers: BackHandlers): void {
  const touch = useTouch();
  const latest = useRef(handlers);
  const entry = useRef<Entry | null>(null);
  useEffect(() => {
    latest.current = handlers;
  });
  const on = touch && active;
  useEffect(() => {
    if (!touch) return;
    install();
    const own: Entry = { active: false, since: 0, handlers: latest };
    entry.current = own;
    entries.add(own);
    return () => {
      entries.delete(own);
      if (held === own) held = null;
      entry.current = null;
      report();
    };
  }, [touch]);
  useEffect(() => {
    const own = entry.current;
    if (!own) return;
    if (on && !own.active) own.since = ++clock;
    own.active = on;
    report();
  }, [on, touch]);
}

export function resetBackRegistry(): void {
  entries.clear();
  held = null;
  reported = false;
  clock = 0;
}
