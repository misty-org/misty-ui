// SPDX-License-Identifier: Apache-2.0

import { currentScope, defineLocal, type DocsScope } from "./scope";

export interface ClientBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Point {
  left: number;
  top: number;
}

export type FloatingPriority = Readonly<Record<string, number>>;

export const FLOATING_PRIORITY: FloatingPriority = Object.freeze({
  linkChip: 50,
  objectBar: 40,
  tableInsert: 30,
  selectionToolbar: 20,
  pasteOptions: 10,
});

export const SUPPRESSED_ATTRIBUTE = "data-float-suppressed";

export function rectsOverlap(a: ClientBox, b: ClientBox): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

export function arbitrate(wanting: Iterable<string>, priority: FloatingPriority = FLOATING_PRIORITY): string | null {
  let winner: string | null = null;
  for (const id of wanting) {
    if (winner === null || (priority[id] ?? 0) > (priority[winner] ?? 0)) winner = id;
  }
  return winner;
}

export function placeClear(at: Point, size: { width: number; height: number }, avoid: ClientBox | null | undefined, bounds: ClientBox, gap = 8): Point {
  const box = { left: at.left, top: at.top, right: at.left + size.width, bottom: at.top + size.height };
  if (!avoid || !rectsOverlap(box, avoid)) return at;
  const below = avoid.bottom + gap;
  const above = avoid.top - gap - size.height;
  let top: number;
  if (below + size.height <= bounds.bottom) top = below;
  else if (above >= bounds.top) top = above;
  else return at;
  const left = Math.max(bounds.left, Math.min(at.left, bounds.right - size.width));
  return { left, top };
}

export interface FloatingArbiterOptions {
  surfaces: Record<string, () => HTMLElement | null | undefined>;
  selectionRect: () => ClientBox | null | undefined;
  viewportRect?: () => ClientBox;
  priority?: FloatingPriority;
}

export interface FloatingArbiter {
  settle(): string | null;
  schedule(): void;
  watch(): void;
  winner(): string | null;
}

export function createFloatingArbiter({ surfaces, selectionRect, viewportRect, priority = FLOATING_PRIORITY }: FloatingArbiterOptions): FloatingArbiter {
  const observed = new WeakSet<HTMLElement>();
  let scheduled = false;
  let settling = false;

  const observer = new MutationObserver(() => {
    if (!settling) schedule();
  });

  function watch() {
    for (const get of Object.values(surfaces)) {
      const el = get();
      if (!el || observed.has(el)) continue;
      observed.add(el);
      observer.observe(el, { attributes: true, attributeFilter: ["hidden", "style", "class"] });
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      settle();
    });
  }

  function wanting(): string[] {
    const out: string[] = [];
    for (const [id, get] of Object.entries(surfaces)) {
      const el = get();
      if (el && el.isConnected && !el.hidden) out.push(id);
    }
    return out;
  }

  function settle(): string | null {
    watch();
    settling = true;
    let winner: string | null = null;
    try {
      const want = wanting();
      winner = arbitrate(want, priority);
      for (const [id, get] of Object.entries(surfaces)) {
        const el = get();
        if (!el) continue;
        if (id === winner || !want.includes(id)) el.removeAttribute(SUPPRESSED_ATTRIBUTE);
        else el.setAttribute(SUPPRESSED_ATTRIBUTE, "true");
      }
      if (winner) keepOffSelection(surfaces[winner]());
    } finally {
      observer.takeRecords();
      settling = false;
    }
    return winner;
  }

  function keepOffSelection(el: HTMLElement | null | undefined) {
    if (!el || !movable(el)) return;
    const avoid = selectionRect();
    if (!avoid) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;
    const view = viewportRect?.() ?? { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    const bounds = { left: view.left + 8, top: view.top + 8, right: view.right - 8, bottom: view.bottom - 8 };
    const next = placeClear({ left: rect.left, top: rect.top }, rect, avoid, bounds);
    if (next.left === rect.left && next.top === rect.top) return;
    el.style.left = `${Math.round(next.left)}px`;
    el.style.top = `${Math.round(next.top)}px`;
  }

  function movable(el: HTMLElement) {
    return (el.ownerDocument?.defaultView ?? window).getComputedStyle(el).position === "fixed";
  }

  watch();
  return { settle, schedule, watch, winner: () => arbitrate(wanting(), priority) };
}

const installed = defineLocal("floatingArbiter", () => ({ arbiter: null as FloatingArbiter | null }));

export function installFloatingArbiter(arbiter: FloatingArbiter, scope: DocsScope = currentScope()): FloatingArbiter {
  installed(scope).arbiter = arbiter;
  return arbiter;
}

export function noteFloatingChange(scope: DocsScope) {
  installed(scope).arbiter?.schedule();
}

export function miniToolbarOpacity(rect: ClientBox, x: number, y: number, near = 24, far = 160): number {
  const dx = Math.max(rect.left - x, 0, x - rect.right);
  const dy = Math.max(rect.top - y, 0, y - rect.bottom);
  const distance = Math.hypot(dx, dy);
  if (distance <= near) return 1;
  if (distance >= far) return 0;
  return Math.round((1 - (distance - near) / (far - near)) * 100) / 100;
}

export function paintedSelectionRect(root: ParentNode): ClientBox | null {
  const marks = root.querySelectorAll(".overlay .highlight, .overlay .table-cell-selection");
  const parts = marks.length ? marks : root.querySelectorAll(".overlay .caret");
  let box: ClientBox | null = null;
  for (const el of parts) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    box = box
      ? {
          left: Math.min(box.left, r.left),
          top: Math.min(box.top, r.top),
          right: Math.max(box.right, r.right),
          bottom: Math.max(box.bottom, r.bottom),
        }
      : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  }
  return box;
}
