// SPDX-License-Identifier: Apache-2.0

// Alt Text side pane state — rendered in React via `SlidesSidePanel.tsx`.

import { state, request } from "./editor.core";
import { register } from "./commands";
import * as host from "./editor.panehost";
import * as selection from "./editor.selection";
import { errorDialog } from "./editor.dialogs";
import { editorSignal } from "./domRoot";
import { setSlidesUi } from "./slidesUiStore";

interface AltTarget {
  index: number;
  node: number;
}

let target: AltTarget | null = null;
let savedValue = "";
let draftValue = "";
let timer = 0;

const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const one = (): boolean => !!state.deck && selection.selectedNodes().length === 1 && selection.selectedNode() != null;

export async function commitAltText(val?: string): Promise<void> {
  window.clearTimeout(timer);
  if (!target) return;
  const text = val !== undefined ? val : draftValue;
  draftValue = text;
  if (savedValue === text) return;
  const { index, node } = target;
  try {
    const r = await request({ op: "build", fn: "set_shape_alt_text", args: [index, node, text] }, { priority: 9 });
    if (r.undo) selection.noteUndoState(r.undo);
    if (target && target.node === node && target.index === index) {
      savedValue = text;
    }
  } catch (e) {
    errorDialog("Misty Slides could not set the alt text.", errorMessage(e));
  }
}

export function updateAltTextDraft(val: string): void {
  draftValue = val;
  if (target) {
    setSlidesUi({ altTextTarget: { key: `${target.index}:${target.node}`, value: val } });
  }
  window.clearTimeout(timer);
  timer = window.setTimeout(() => { void commitAltText(); }, 600);
}

async function read(): Promise<void> {
  if (!host.isOpen("alt-text")) return;
  const node = one() ? selection.selectedNode() : null;
  const index = state.current;
  if (target && (target.node !== node || target.index !== index)) {
    await commitAltText();
  }
  if (node == null) {
    target = null;
    savedValue = "";
    draftValue = "";
    setSlidesUi({ altTextTarget: null });
    return;
  }
  const same = target !== null && target.node === node && target.index === index;
  if (same && draftValue !== savedValue) return;
  target = { index, node };
  try {
    const r = await request({ op: "build", fn: "shape_alt_text", args: [index, node] }, { priority: 8 });
    if (!target || target.node !== node || target.index !== index) return;
    const val = typeof r.value === "string" ? r.value : "";
    savedValue = val;
    draftValue = val;
    setSlidesUi({ altTextTarget: { key: `${index}:${node}`, value: val } });
  } catch {
    target = null;
    setSlidesUi({ altTextTarget: null });
  }
}

export function init(): void {
  host.registerPane("alt-text", {
    title: "Alt Text",
    open: () => { target = null; void read(); },
    refresh: () => { void read(); },
    closed: () => { void commitAltText(); target = null; savedValue = ""; draftValue = ""; setSlidesUi({ altTextTarget: null }); },
  });
  register("shape.alt-text", { label: "Alt Text", enabled: one, checked: () => host.isOpen("alt-text"), run: () => host.toggle("alt-text") });
  let pending = 0;
  const signal = editorSignal();
  document.addEventListener("misty-slides-changed", () => {
    if (!host.isOpen("alt-text")) return;
    window.clearTimeout(pending);
    pending = window.setTimeout(() => { void read(); }, 60);
  }, { signal });
  signal.addEventListener("abort", () => {
    window.clearTimeout(timer);
    window.clearTimeout(pending);
    target = null;
  }, { once: true });
}
