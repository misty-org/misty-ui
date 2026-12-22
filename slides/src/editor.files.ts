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

interface MistySlidesNative {
  save?: (data: Uint8Array, ext: string, name: string) => Promise<string | null> | string | null;
  open?: () => Promise<{ name: string; bytes: ArrayBuffer } | null>;
}

export interface InitFilesOptions {
  onOpen: (name: string, bytes: ArrayBuffer) => void | Promise<void>;
}

function getNative(): MistySlidesNative | undefined {
  return (globalThis as unknown as { __mistySlidesNative?: MistySlidesNative }).__mistySlidesNative;
}

let onOpen: ((name: string, bytes: ArrayBuffer) => void | Promise<void>) | null = null;

/// Hand a produced file to whatever can put it somewhere (`VS-04`).
///
/// Copied from Misty Sheets's `download` in `webapp/editor.clipboard.js` at `b23c67c`
/// (webapp/README.md), with its native hook renamed: Save and every Export funnel
/// through here, so the desktop shell intercepts at this one point. When the
/// shell has installed `window.__mistySlidesNative`, the bytes and the extension
/// cross to it, never a path, and its `save` decides where the file goes; its
/// promise resolves to the written name, or `null` if the user cancelled. In a
/// browser tab it is an anchor download, and resolves at once.
export function download(data: Uint8Array, name: string, type: string): Promise<string | null> {
  const native = getNative();
  if (native && typeof native.save === "function") {
    const dot = name.lastIndexOf(".");
    const ext = dot === -1 ? "" : name.slice(dot + 1);
    return Promise.resolve(native.save(data, ext, name));
  }
  const blob = new Blob([new Uint8Array(data)], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  // Revoked on the next task, once the click has started the download.
  setTimeout(() => URL.revokeObjectURL(a.href), 0);
  return Promise.resolve(name);
}

/// Show the file picker: the platform's own Open panel in the desktop app
/// (`desktop/src/main.rs`, `VS-03`), the browser's picker otherwise.
export function openFilePicker(): void {
  const native = getNative();
  if (native && native.open) {
    native.open()
      .then((o) => o && onOpen && onOpen(o.name, o.bytes))
      .catch((e: unknown) => console.error("[misty-slides] open", e));
    return;
  }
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
