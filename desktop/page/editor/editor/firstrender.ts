// SPDX-License-Identifier: Apache-2.0

import type { Editor } from "@tiptap/core";
import { ySyncPluginKey } from "@tiptap/y-tiptap";

export const deferFirstRender = () => ({ mapping: new Map() });

export function renderContent(editor: Editor) {
  if (editor.isDestroyed) return;
  const binding = (ySyncPluginKey.getState(editor.state) as { binding?: { _forceRerender(): void } } | undefined)?.binding;
  binding?._forceRerender();
}
