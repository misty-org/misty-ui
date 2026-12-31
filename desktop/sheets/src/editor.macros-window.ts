// SPDX-License-Identifier: Apache-2.0

// Macros window & autostart banner — UI rendered in React via `SheetsModalHost.tsx` & `SheetsBanners.tsx`.

import { runMacro } from "./editor.macros";
import { customFunctionErrors, customFunctionInfo, trustCustomFunctions } from "./editor.custom-functions";
import { canvas, errText, status, statusError, wasm } from "./editor.core";
import { setSheetsUi } from "./sheetsUiStore";

export interface MacroRecord {
  guid: string;
  name: string;
  source: string;
  autostart?: boolean;
}

export interface MacroEntry {
  guid: string;
  name: string;
  source: string;
  autostart: boolean;
  kind: "macro" | "function";
}

interface MacroLibraryPayload {
  macros?: MacroRecord[];
  customFunctions?: MacroRecord[];
}

export const NEW_MACRO_SOURCE = "(function()\n{\n    // Enter your code here.\n})();\n";
export const NEW_FUNCTION_SOURCE = "(function()\n{\n    /**\n     * Function that returns the argument\n     * @customfunction\n     * @param {any} arg Any data.\n     * @returns {any} The argument of the function.\n     */\n    function myFunction(arg) {\n        return arg;\n    }\n    Api.AddCustomFunction(myFunction);\n})();\n";

function library(): MacroRecord[] {
  try {
    const lib = JSON.parse(wasm.session_macros()) as MacroLibraryPayload;
    return Array.isArray(lib.macros) ? lib.macros : [];
  } catch {
    return [];
  }
}

export function macroEntries(): MacroEntry[] {
  let lib: MacroLibraryPayload = { macros: [], customFunctions: [] };
  try { lib = JSON.parse(wasm.session_macros()) as MacroLibraryPayload; } catch {}
  return [
    ...(lib.macros || []).map((m): MacroEntry => ({ ...m, autostart: !!m.autostart, kind: "macro" })),
    ...(lib.customFunctions || []).map((f): MacroEntry => ({ ...f, autostart: false, kind: "function" })),
  ];
}

export function macrosEditable(): boolean {
  let readOnly = false;
  try { readOnly = !!wasm.session_read_only(); } catch {}
  return !readOnly;
}

export function newMacroGuid(): string {
  try { if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID(); } catch {}
  let s = "";
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}

export function nextMacroName(list: readonly { name: string }[], word = "Macro"): string {
  const taken = new Set(list.map((m) => m.name.toLowerCase()));
  for (let n = 1; ; n++) if (!taken.has(`${word.toLowerCase()} ${n}`)) return `${word} ${n}`;
}

export function saveMacroEntry(entry: MacroEntry): string | null {
  try {
    if (entry.kind === "function") {
      wasm.session_set_custom_function_source(entry.guid, entry.name, entry.source);
      trustCustomFunctions();
    } else {
      wasm.session_set_macro(entry.guid, entry.name, entry.source, entry.autostart);
    }
    return null;
  } catch (e) {
    return errText(e);
  }
}

export function deleteMacroEntry(entry: MacroEntry): string | null {
  try {
    wasm.session_delete_macro(entry.guid);
    return null;
  } catch (e) {
    return errText(e);
  }
}

export async function runMacroEntry(entry: MacroEntry): Promise<{ ok: boolean; message: string; line?: number }> {
  const res = await runMacro(entry.source, { name: entry.name, guid: entry.guid });
  if (res.ok) return { ok: true, message: `Ran "${entry.name}".` };
  const line = Number(res.error?.line) || 0;
  return {
    ok: false,
    line,
    message: line ? `Line ${line}: ${res.error?.message ?? ""}` : res.error?.message || "The macro failed.",
  };
}

export { customFunctionErrors, customFunctionInfo };

export function openMacrosWindow(): void {
  setSheetsUi({ modal: { kind: "macros" }, contextMenu: null, popover: null });
}

const answers = new Map<string, "run" | "later">();

function autostartKey(name: string | null | undefined): string {
  const autos = library().filter((m) => m.autostart).map((m) => [m.guid, m.name, m.source]);
  return `${name || ""}\u0000${JSON.stringify(autos)}`;
}

function mayRunMacros(): boolean {
  let readOnly = false;
  try { readOnly = !!wasm.session_read_only(); } catch {}
  return !readOnly;
}

async function runAutostart(): Promise<void> {
  const autos = library().filter((m) => m.autostart);
  let ran = 0;
  for (const m of autos) {
    const res = await runMacro(m.source, { name: m.name, guid: m.guid });
    if (!res.ok) {
      const line = Number(res.error?.line) || 0;
      statusError(`autostart macro "${m.name}" failed${line ? ` at line ${line}` : ""}: ${res.error?.message ?? "error"}`);
      return;
    }
    ran++;
  }
  status.textContent = `ran ${ran} autostart macro${ran === 1 ? "" : "s"}`;
}

export function offerAutostartMacros(name?: string | null): void {
  setSheetsUi({ macroBar: null });
  let has = false;
  try { has = !!wasm.session_has_autostart_macros(); } catch {}
  if (!has || !mayRunMacros()) return;
  const key = autostartKey(name);
  const answered = answers.get(key);
  if (answered === "later") return;
  if (answered === "run") {
    void runAutostart();
    return;
  }
  setSheetsUi({
    macroBar: {
      message: "This workbook has macros set to run when it opens. Run them?",
      actionLabel: "Run",
      secondaryLabel: "Not now",
      onAction: () => {
        answers.set(key, "run");
        setSheetsUi({ macroBar: null });
        void runAutostart();
      },
      onSecondary: () => {
        answers.set(key, "later");
        setSheetsUi({ macroBar: null });
        canvas.focus();
      },
    },
  });
}
