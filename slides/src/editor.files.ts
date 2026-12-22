// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Opening a file: the picker, and drag and drop onto the window.
//
// Shaped after Misty Sheets's `webapp/editor.files.js` at `b23c67c` (webapp/README.md):
// the file is read in the page with `File.arrayBuffer()` and handed to the
// engine; nothing is uploaded and nothing is fetched. What is a presentation is
// the engine's to decide, so any dropped file is passed on and a refusal comes
// back with the engine's code rather than being guessed here from its name.

import { editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";

export interface InitFilesOptions {
  onOpen: (name: string, bytes: ArrayBuffer) => void | Promise<void>;
}

let onOpen: ((name: string, bytes: ArrayBuffer) => void | Promise<void>) | null = null;

/// Hand a produced file to whatever can put it somewhere (`VS-04`).
///
/// Every Export and Download a Copy funnels through here as an anchor download, which
/// resolves at once to the name written.
export function download(data: Uint8Array, name: string, type: string): Promise<string | null> {
  const blob = new Blob([new Uint8Array(data)], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  // Revoked on the next task, once the click has started the download.
  setTimeout(() => URL.revokeObjectURL(a.href), 0);
  return Promise.resolve(name);
}

/// Show the file picker.
export function openFilePicker(): void {
  const input = elementOf<HTMLInputElement>(currentScope(), "file-input");
  if (!input) return;
  input.value = "";
  input.click();
}

async function openFile(file: File | undefined): Promise<void> {
  if (!file || !onOpen) return;
  const bytes = await file.arrayBuffer();
  await onOpen(file.name, bytes);
}

/// Wire the picker, the empty state's button and the window's drop target.
/// `onOpen(name, arrayBuffer)` opens what the user chose.
export function initFiles(opts: InitFilesOptions): void {
  onOpen = opts.onOpen;
  const signal = editorSignal();
  elementOf<HTMLInputElement>(currentScope(), "file-input")?.addEventListener("change", (e) => {
    const target = e.target as HTMLInputElement | null;
    void openFile(target?.files?.[0]);
  });
  elementOf(currentScope(), "open-button")?.addEventListener("click", openFilePicker);

  // Drag and drop anywhere on the window. A counter, not a flag: `dragleave`
  // fires on every child the pointer crosses.
  const veil = elementOf(currentScope(), "drop-veil");
  let depth = 0;
  const hasFiles = (e: DragEvent): boolean => [...(e.dataTransfer?.types || [])].includes("Files");
  window.addEventListener("dragenter", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth++;
    if (veil) veil.hidden = false;
  }, { signal });
  window.addEventListener("dragover", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
  }, { signal });
  window.addEventListener("dragleave", (e) => {
    if (!hasFiles(e)) return;
    depth = Math.max(0, depth - 1);
    if (!depth && veil) veil.hidden = true;
  }, { signal });
  window.addEventListener("drop", (e) => {
    if (!hasFiles(e)) return;
    // Always prevented, so a dropped file never navigates the tab away to itself.
    e.preventDefault();
    depth = 0;
    if (veil) veil.hidden = true;
    void openFile(e.dataTransfer?.files?.[0]);
  }, { signal });
}
