// SPDX-License-Identifier: Apache-2.0

// Opening a file: the picker, and drag and drop onto the window.

import { editorSignal } from "./domRoot";
import { surfaceOf } from "./scope";
import { setSlidesUi } from "./slidesUiStore";

export interface InitFilesOptions {
  onOpen: (name: string, bytes: ArrayBuffer) => void | Promise<void>;
}

let onOpen: ((name: string, bytes: ArrayBuffer) => void | Promise<void>) | null = null;

export function download(data: Uint8Array, name: string, type: string): Promise<string | null> {
  const blob = new Blob([new Uint8Array(data)], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 0);
  return Promise.resolve(name);
}

export function openFilePicker(): void {
  const input = surfaceOf().fileInput;
  if (!input) return;
  input.value = "";
  input.click();
}

export async function openFileFromInput(file: File | undefined): Promise<void> {
  if (!file || !onOpen) return;
  const bytes = await file.arrayBuffer();
  await onOpen(file.name, bytes);
}

export function initFiles(opts: InitFilesOptions): void {
  onOpen = opts.onOpen;
  const signal = editorSignal();

  let depth = 0;
  const hasFiles = (e: DragEvent): boolean => [...(e.dataTransfer?.types || [])].includes("Files");
  window.addEventListener("dragenter", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth++;
    setSlidesUi({ dropActive: true });
  }, { signal });
  window.addEventListener("dragover", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
  }, { signal });
  window.addEventListener("dragleave", (e) => {
    if (!hasFiles(e)) return;
    depth = Math.max(0, depth - 1);
    if (!depth) setSlidesUi({ dropActive: false });
  }, { signal });
  window.addEventListener("drop", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    setSlidesUi({ dropActive: false });
    void openFileFromInput(e.dataTransfer?.files?.[0]);
  }, { signal });
}
