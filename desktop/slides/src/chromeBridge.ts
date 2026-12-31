// SPDX-License-Identifier: Apache-2.0

// Compact chrome bridge: notifies the React + Zustand presentation chrome whenever
// command availability, contextual selection state, or right-click menus change.

import { run } from "./commands";
import { maybeCurrentScope } from "./scope";
import { setSlidesUi } from "./slidesUiStore";

type ContextualPredicate = (kind: string) => boolean;

let contextualCheck: ContextualPredicate | null = null;
let syncScheduled = false;

export function setContextual(pred: ContextualPredicate): void {
  contextualCheck = pred;
}

export function queueSync(): void {
  if (syncScheduled) return;
  syncScheduled = true;
  queueMicrotask(() => {
    syncScheduled = false;
    const scope = maybeCurrentScope();
    if (!scope) return;
    const contextual = {
      shape: contextualCheck ? contextualCheck("shape") : false,
      table: contextualCheck ? contextualCheck("table") : false,
      chart: contextualCheck ? contextualCheck("chart") : false,
      picture: contextualCheck ? contextualCheck("picture") : false,
    };
    setSlidesUi((s) => ({ syncTick: s.syncTick + 1, contextual }), scope);
  });
}

export function contextMenu(x: number, y: number, ids: readonly (string | null)[]): void {
  setSlidesUi({ contextMenu: { x, y, ids } });
}

export function closeContextMenu(): void {
  setSlidesUi({ contextMenu: null });
}

export function openBackstage(_page?: string): void {
  run("file.properties");
}

export function closeBackstage(): void {
  setSlidesUi({ modal: null });
}

export function selectTab(_id: string): void {
  // Compact mode uses contextual toolbar groups instead of switching ribbon tabs.
  queueSync();
}
