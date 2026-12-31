// SPDX-License-Identifier: Apache-2.0

// Declarative side-panel host backed by `slidesUiSlice` + `SlidesSidePanel.tsx`.

import { changed } from "./editor.core";
import { editorSignal } from "./domRoot";
import { surfaceOf } from "./scope";
import { setSlidesUi, type SlidesPaneId } from "./slidesUiStore";

export interface PaneOpenOptions {
  focus?: boolean;
  compose?: boolean;
}

export interface PaneSpec {
  title: string;
  open?: (opts: PaneOpenOptions) => void;
  refresh?: () => void;
  closed?: () => void;
}

const registry = new Map<SlidesPaneId, PaneSpec>();
let active: SlidesPaneId | null = null;

export function registerPane(id: SlidesPaneId, spec: PaneSpec): void {
  registry.set(id, spec);
}

export const isOpen = (id: SlidesPaneId): boolean => active === id;

export function open(id: SlidesPaneId, opts: PaneOpenOptions = {}): void {
  const spec = registry.get(id);
  if (!spec) return;
  if (active && active !== id) registry.get(active)?.closed?.();
  active = id;
  setSlidesUi({ activePane: id });
  spec.open?.(opts);
  changed();
  editorSignal().addEventListener("abort", () => {
    active = null;
  }, { once: true });
}

export function close(id?: SlidesPaneId): void {
  if (!active || (id && id !== active)) return;
  const spec = registry.get(active);
  active = null;
  setSlidesUi({ activePane: null });
  spec?.closed?.();
  changed();
  surfaceOf().stage?.focus({ preventScroll: true });
}

export function toggle(id: SlidesPaneId, opts?: PaneOpenOptions): void {
  if (active === id) close();
  else open(id, opts);
}

export function refresh(): void {
  if (active) registry.get(active)?.refresh?.();
}

export function paneTitle(id: SlidesPaneId): string {
  return registry.get(id)?.title ?? "";
}
