// SPDX-License-Identifier: Apache-2.0

import { formatInfo } from "./formatIo";
import { commit, currentScope, defineSlice, type DocsScope } from "./scope";

export const compatibilityChipSlice = defineSlice("compatibilityChip", () => ({ shown: false, text: "", title: "" }));

export const saveFormatsSlice = defineSlice("saveFormats", () => ({
  options: null as ReadonlyArray<{ value: string; label: string }> | null,
  value: "",
}));

export interface ElementFactory {
  createElement: Document["createElement"];
}

export function showCompatibilityFindings(chip: HTMLElement | null | undefined, count: number, phase: string, scope: DocsScope = currentScope()): void {
  if (!chip) return;
  compatibilityChipSlice.set(scope, {
    shown: count !== 0,
    text: count === 0 ? "" : `${count.toLocaleString()} ${phase} finding${count === 1 ? "" : "s"}`,
    title:
      count === 0
        ? ""
        : `${count.toLocaleString()} compatibility finding${count === 1 ? "" : "s"} reported during ${phase}`,
  });
}

export function populateSaveFormats(
  select: HTMLSelectElement | null,
  formats: readonly string[] | null | undefined,
  sourceFormat: string,
  view: ElementFactory,
  scope: DocsScope = currentScope(),
): void {
  if (!select) return;
  const options = (formats ?? []).map((formatId) => ({ value: formatId, label: formatInfo(formatId).label }));
  const value = options.some((option) => option.value === sourceFormat) ? sourceFormat : (options[0]?.value ?? "");
  commit(() => saveFormatsSlice.set(scope, { options, value }));
}

export function downloadBytes(bytes: BlobPart | Uint8Array, mimeType: string, name: string, view: ElementFactory): string {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: mimeType }));
  const anchor = view.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
  return anchor.download;
}
