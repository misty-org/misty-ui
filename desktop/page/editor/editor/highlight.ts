// SPDX-License-Identifier: Apache-2.0

import { getExtensionField, type Editor } from "@tiptap/core";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import type { Plugin } from "@tiptap/pm/state";
import { common, createLowlight } from "lowlight";

export const lowlight = createLowlight(common);

export function detect(text: string): string | null {
  if (!text.trim()) return null;
  return lowlight.highlightAuto(text).data?.language ?? null;
}

export function installHighlight(editor: Editor) {
  const ext = CodeBlockLowlight.configure({ lowlight, defaultLanguage: null });
  const type = editor.schema.nodes.codeBlock;
  if (!type || editor.isDestroyed) return;
  const add = getExtensionField<(() => Plugin[]) | undefined>(ext, "addProseMirrorPlugins", {
    name: "codeBlock",
    options: ext.options,
    storage: {},
    editor,
    type,
  });
  const plugins = (add?.() ?? []).filter((p) => (p as unknown as { key: string }).key.startsWith("lowlight$"));
  for (const p of plugins) editor.registerPlugin(p);
}
