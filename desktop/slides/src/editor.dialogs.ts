// SPDX-License-Identifier: Apache-2.0

// Declarative dialogs backed by `slidesUiSlice` + `SlidesModal.tsx`.

import { setSlidesUi, type SlidesModalState } from "./slidesUiStore";
import type { EngineRequest, EngineRequestOptions, EngineResponse } from "./editor.core";

export type EngineRequester = (msg: EngineRequest, opts?: EngineRequestOptions) => Promise<EngineResponse>;

let request: EngineRequester | null = null;

export function openModal(modal: SlidesModalState): void {
  setSlidesUi({ modal, popover: null, contextMenu: null });
}

export function closeModal(): void {
  setSlidesUi({ modal: null });
}

export function errorDialog(what: string, detail?: string): void {
  openModal({ kind: "message", title: "Misty Slides", text: what, detail });
}

export async function reportDialog(index: number): Promise<void> {
  if (!request) return;
  let lines: string[];
  try {
    lines = (await request({ op: "report", index }, { priority: 4 })).lines || [];
  } catch (e: unknown) {
    errorDialog("The report for this slide could not be made.", e instanceof Error ? e.message : String(e));
    return;
  }
  openModal({ kind: "report", title: `Slide ${index + 1}: what is not drawn yet`, lines });
}

export const SLIDES_SHORTCUTS: ReadonlyArray<readonly [string, string]> = [
  ["Open a presentation", "Ctrl+O"],
  ["Save", "Ctrl+S"],
  ["Command palette", "⌘K / Alt+Q"],
  ["Next slide", "→ ↓ Page Down Space"],
  ["Previous slide", "← ↑ Page Up"],
  ["First and last slide", "Home, End"],
  ["Slide show from the beginning", "F5"],
  ["Slide show from the current slide", "Shift+F5"],
  ["Presenter View", "Alt+F5"],
  ["Next slide in a show", "Space, Enter, N, Right, Page Down or click"],
  ["Previous slide in a show", "P, Backspace, Left or Page Up"],
  ["Go to slide number", "Number, then Enter"],
  ["Black or white screen", "B or W"],
  ["End the slide show", "Esc"],
];

export function shortcutsDialog(): void {
  openModal({ kind: "shortcuts" });
}

export function aboutDialog(version: string): void {
  openModal({
    kind: "message",
    title: "About Misty Slides",
    text: "An open-source presentation editor compatible with PowerPoint. Everything runs locally in Misty; your presentation is never uploaded.",
    detail: `Engine ${version || "not loaded yet"}.`,
  });
}

export function initDialogs(engineRequest: EngineRequester): void {
  request = engineRequest;
}
