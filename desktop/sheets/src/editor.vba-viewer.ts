// SPDX-License-Identifier: Apache-2.0

// Read-only VBA project inspection — modal rendered in React via `SheetsModalHost.tsx`.

import { errText, wasm } from "./editor.core";
import { setSheetsUi } from "./sheetsUiStore";

export interface VbaFolderDef {
  kind: string;
  label: string;
}

export interface VbaModule {
  name: string;
  kind: string;
  source?: string;
  error?: string;
}

export interface VbaProject {
  present: boolean;
  name?: string;
  error?: string;
  codePage?: number;
  codePageSupported?: boolean;
  modules: VbaModule[];
}

export const VBA_FOLDERS: readonly VbaFolderDef[] = [
  { kind: "document", label: "Microsoft Excel Objects" },
  { kind: "designer", label: "Forms" },
  { kind: "standard", label: "Modules" },
  { kind: "class", label: "Class Modules" },
];

export function vbaProject(): VbaProject {
  let p: VbaProject;
  try {
    p = JSON.parse(wasm.session_vba_modules()) as VbaProject;
  } catch (e: unknown) {
    return { present: false, error: errText(e), modules: [] };
  }
  if (p.present) return p;
  let names: string[] = [];
  try { names = JSON.parse(wasm.session_sheet_names()) as string[]; } catch {}
  const modules: VbaModule[] = names.map((name, i) => ({ name: `Sheet${i + 1} (${name})`, kind: "document", source: "" }));
  modules.push({ name: "ThisWorkbook", kind: "document", source: "" });
  return { present: true, name: "VBAProject", modules };
}

export function visibleSource(source: unknown): string {
  const lines = String(source ?? "").split(/\r\n|\r|\n/);
  let i = 0;
  while (i < lines.length && /^Attribute VB_/.test(lines[i])) i++;
  return lines.slice(i).join("\n");
}

export function openVbaViewer(): void {
  setSheetsUi({ modal: { kind: "vba" }, contextMenu: null, popover: null });
}
