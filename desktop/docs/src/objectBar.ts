// SPDX-License-Identifier: Apache-2.0

// Lightweight object bar coordinator for Compact-only Misty Docs.
// Contextual object actions are rendered in React (`DocsChrome` & `DocsSidePanels`).

import { openDocsPanel } from "./docsUiStore";
import { currentScope, defineLocal, defineSlice } from "./scope";

export const OBJECT_BAR_CHORD = { key: "F10", altKey: true };

export const objectBarSlice = defineSlice("objectBar", () => ({
  shown: false,
  label: "",
  controls: [] as readonly { id: string; icon: string; title: string; active?: boolean; disabled?: boolean }[],
}));

export const objectBarHooks = defineLocal("objectBarHooks", () => ({
  press: (_id: string) => {},
}));

export function createObjectBar(_io: Record<string, unknown>) {
  const scope = currentScope();
  return {
    update: () => {},
    reposition: () => {},
    hide: () => objectBarSlice.set(scope, { shown: false }),
    focusFirst: () => {
      openDocsPanel("object", scope);
      return true;
    },
    contains: () => false,
    destroy: () => {},
  };
}
