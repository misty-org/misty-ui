// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The Macros window and the autostart offer (`MACRO-02`, docs/99 §3).
//
// **View ▸ Macros** (ONLYOFFICE's place), **Developer ▸ Macros** and **Alt+F8**
// (Excel's) open one window: the workbook's macros on the left — New, Rename,
// Delete, the Autostart flag — and an editor beside the list, with Run and an
// inline result line that names the line a failure came from.
//
// The macros live in the workbook (`misty-sheets-model` `MacroLibrary`, saved as
// ONLYOFFICE's `xl/jsaProject.bin`), so every change here is an engine edit —
// one undo step, refused by the engine in a read-only session, sent to
// collaborators as an operation. Typing in the editor is not a change: the
// source is committed when it is run, when another macro is selected, and when
// the window closes, so a paragraph of typing is one step and not hundreds.
//
// **Script source is untrusted input everywhere it is displayed** (docs/99 §5):
// names and code reach the page as text nodes and textarea values only.
//
// The autostart offer: a workbook whose macros ask to run on open gets a
// non-modal message bar — Run / Not now — and nothing runs until the person
// chooses Run. Never offered read-only, never where the mode withholds
// `canRunMacros` (embedded and WOPI by default), and the choice is remembered
// for this document for the life of the tab only.

import { currentScope, elementOf } from "./scope";
import { modalFrame, messageBox } from "./editor.dialogs";
import { runMacro } from "./editor.macros";
import { customFunctionErrors, customFunctionInfo, customFunctionsSettledForTest, trustCustomFunctions } from "./editor.custom-functions";
import {
  canvas,
  el,
  errText,
  getCapabilities,
  status,
  statusError,
  wasm,
} from "./editor.core";

interface MacroRecord {
  guid: string;
  name: string;
  source: string;
  autostart?: boolean;
}

interface MacroEntry {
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

/// What ONLYOFFICE's Macros window puts in a new macro, so a macro started
/// here looks like one started there.
const NEW_MACRO = "(function()\n{\n    // Enter your code here.\n})();\n";
/// A new custom function (`MACRO-04`): ONLYOFFICE's shape — a JSDoc block with
/// the required `@customfunction` tag, then `Api.AddCustomFunction`.
const NEW_FUNCTION = "(function()\n{\n    /**\n     * Function that returns the argument\n     * @customfunction\n     * @param {any} arg Any data.\n     * @returns {any} The argument of the function.\n     */\n    function myFunction(arg) {\n        return arg;\n    }\n    Api.AddCustomFunction(myFunction);\n})();\n";
const INDENT = "    ";

/// Selection and scroll survive closing and reopening, as the Name Manager's do
/// — which is what lets Delete close the window for its confirmation and come
/// back to the same place. Excel asks over the dialog instead; that is a
/// difference still to convert (XL-UX-169's audit), not a rule.
const mwState: { selected: string | null } = { selected: null };

function library(): MacroRecord[] {
  try {
    const lib = JSON.parse(wasm.session_macros()) as MacroLibraryPayload;
    return Array.isArray(lib.macros) ? lib.macros : [];
  } catch {
    return [];
  }
}

/// Macros, then custom-function sources (`MACRO-04`), as the window lists
/// them — ONLYOFFICE's Macros window keeps the two under their own headings.
function entries(): MacroEntry[] {
  let lib: MacroLibraryPayload = { macros: [], customFunctions: [] };
  try { lib = JSON.parse(wasm.session_macros()) as MacroLibraryPayload; } catch {}
  return [
    ...(lib.macros || []).map((m): MacroEntry => ({ ...m, autostart: !!m.autostart, kind: "macro" })),
    ...(lib.customFunctions || []).map((f): MacroEntry => ({ ...f, autostart: false, kind: "function" })),
  ];
}

function newGuid(): string {
  try { if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID(); } catch {}
  let s = "";
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}

/// "Macro 1", "Macro 2", … — ONLYOFFICE's naming, first number not taken;
/// "Function 1", … for custom functions.
function nextName(macros: readonly { name: string }[], word = "Macro"): string {
  const taken = new Set(macros.map((m) => m.name.toLowerCase()));
  for (let n = 1; ; n++) if (!taken.has(`${word.toLowerCase()} ${n}`)) return `${word} ${n}`;
}

function editable(): boolean {
  let readOnly = false;
  try { readOnly = !!wasm.session_read_only(); } catch {}
  return !readOnly && !getCapabilities().readOnly;
}

/// Open the Macros window.
export function openMacrosWindow(): void {
  const canEdit = editable();
  let renaming: { input: HTMLInputElement; guid: string } | null = null;
  let dirty = false;

  const frame = modalFrame("Macros", {
    onCancel: () => finish(),
    onKey: (e: KeyboardEvent) => {
      const active = document.activeElement;
      if (renaming && active === renaming.input) {
        if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); endRename(false); return true; }
        if (e.key === "Enter") { e.stopPropagation(); e.preventDefault(); endRename(true); return true; }
        return true;
      }
      if (active === code) {
        // The editor's own keys: Enter is a newline, Tab indents.
        if (e.key === "Enter") return true;
        if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && canEdit) {
          e.preventDefault();
          e.stopPropagation();
          indent();
          return true;
        }
        return false;
      }
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && list.contains(active)) {
        e.preventDefault();
        const rows = [...list.querySelectorAll<HTMLElement>(".misty-sheets-mw-row")];
        const i = rows.findIndex((r) => r.classList.contains("on"));
        const next = rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))];
        next?.click();
        next?.focus();
        return true;
      }
      if (e.key === "Delete" && list.contains(active) && canEdit) {
        e.preventDefault();
        del.click();
        return true;
      }
      return false;
    },
  });
  const { body } = frame;

  const root = el("div", "misty-sheets-mw");
  root.id = "misty-sheets-mw";
  const bar = el("div", "misty-sheets-mw-bar");
  const neu = el("button", "misty-sheets-btn", "New") as HTMLButtonElement;
  neu.id = "misty-sheets-mw-new";
  const neuFn = el("button", "misty-sheets-btn", "New function") as HTMLButtonElement;
  neuFn.id = "misty-sheets-mw-new-function";
  const ren = el("button", "misty-sheets-btn", "Rename") as HTMLButtonElement;
  ren.id = "misty-sheets-mw-rename";
  const del = el("button", "misty-sheets-btn", "Delete") as HTMLButtonElement;
  del.id = "misty-sheets-mw-delete";
  if (canEdit) bar.append(neu, neuFn, ren, del);

  const split = el("div", "misty-sheets-mw-split");
  const list = el("div", "misty-sheets-mw-list");
  list.id = "misty-sheets-mw-list";
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", "Macros");

  const pane = el("div", "misty-sheets-mw-pane");
  const editorBox = el("div", "misty-sheets-mw-editor");
  const gutter = el("div", "misty-sheets-mw-gutter");
  gutter.setAttribute("aria-hidden", "true");
  const code = document.createElement("textarea");
  code.id = "misty-sheets-mw-code";
  code.className = "misty-sheets-mw-code mono";
  code.spellcheck = false;
  code.autocomplete = "off";
  code.setAttribute("autocapitalize", "off");
  code.setAttribute("aria-label", "Macro code");
  code.wrap = "off";
  code.readOnly = !canEdit;
  editorBox.append(gutter, code);

  const autoRow = el("label", "misty-sheets-mw-auto");
  const auto = document.createElement("input");
  auto.type = "checkbox";
  auto.id = "misty-sheets-mw-autostart";
  autoRow.append(auto, document.createTextNode(" Autostart — offer to run this macro when the workbook opens"));
  if (!canEdit) autoRow.hidden = true;

  const result = el("div", "misty-sheets-mw-result");
  result.id = "misty-sheets-mw-result";
  result.setAttribute("role", "status");
  result.hidden = true;

  pane.append(editorBox, autoRow, result);
  split.append(list, pane);
  root.append(bar, split);

  const actions = el("div", "misty-sheets-confirm-actions");
  const runBtn = el("button", "misty-sheets-btn primary", "Run") as HTMLButtonElement;
  runBtn.id = "misty-sheets-mw-run";
  const closeBtn = el("button", canEdit ? "misty-sheets-btn" : "misty-sheets-btn primary", "Close") as HTMLButtonElement;
  closeBtn.id = "misty-sheets-mw-close";
  if (canEdit) actions.append(runBtn);
  actions.append(closeBtn);
  body.append(root, actions);

  let macros: MacroEntry[] = [];
  const selected = (): MacroEntry | null => macros.find((m) => m.guid === mwState.selected) ?? null;

  /// What a custom-function source registered, or why it did not.
  function functionReport(m: MacroEntry): { text: string; bad: boolean; line: number } {
    const errors = customFunctionErrors().filter((e) => !e.guid || e.guid === m.guid);
    if (errors.length) {
      const e = errors[0];
      return { text: e.line ? `Line ${e.line}: ${e.message}` : e.message, bad: true, line: Number(e.line) || 0 };
    }
    const names = customFunctionInfo().map((f) => f.name);
    return { text: names.length ? `Registered: ${names.join(", ")}. Use them in a formula, as =${names[0]}(…).` : "No functions registered yet.", bad: false, line: 0 };
  }

  function numberLines(errorLine = 0): void {
    const n = Math.max(1, code.value.split("\n").length);
    gutter.textContent = "";
    for (let i = 1; i <= n; i++) {
      const d = el("div", i === errorLine ? "bad" : null, String(i));
      gutter.appendChild(d);
    }
    gutter.scrollTop = code.scrollTop;
  }

  function showSelected(): void {
    const m = selected();
    code.value = m ? m.source : "";
    code.disabled = !m;
    auto.checked = !!m?.autostart;
    auto.disabled = !m;
    // A custom function is not run; it is saved, and the sandbox registers it.
    const isFn = m?.kind === "function";
    autoRow.hidden = !canEdit || isFn;
    runBtn.textContent = isFn ? "Save" : "Run";
    code.setAttribute("aria-label", isFn ? "Custom function code" : "Macro code");
    runBtn.disabled = !m;
    ren.disabled = !m;
    del.disabled = !m;
    dirty = false;
    numberLines();
  }

  function render(): void {
    macros = entries();
    if (!macros.some((m) => m.guid === mwState.selected)) mwState.selected = macros[0]?.guid ?? null;
    list.textContent = "";
    const heading = (text: string): void => {
      const h = el("div", "misty-sheets-mw-heading", text);
      h.setAttribute("role", "presentation");
      list.appendChild(h);
    };
    const anyMacros = macros.some((m) => m.kind === "macro");
    const anyFns = macros.some((m) => m.kind === "function");
    if (anyFns) heading("Macros");
    let fnHeading = false;
    for (const m of macros) {
      if (m.kind === "function" && !fnHeading) {
        if (!anyMacros) list.appendChild(el("div", "panel-hint misty-sheets-mw-empty", "No macros."));
        heading("Custom functions");
        fnHeading = true;
      }
      const row = el("div", "misty-sheets-mw-row");
      row.setAttribute("role", "option");
      row.tabIndex = -1;
      row.dataset.guid = m.guid;
      row.dataset.kind = m.kind;
      // Text nodes: a macro name is workbook text.
      const name = el("span", "misty-sheets-mw-name", m.name);
      name.title = m.name;
      row.appendChild(name);
      if (m.autostart) {
        const tag = el("span", "misty-sheets-mw-tag", "Autostart");
        row.appendChild(tag);
      }
      const on = m.guid === mwState.selected;
      row.classList.toggle("on", on);
      row.setAttribute("aria-selected", String(on));
      row.addEventListener("click", () => {
        if (renaming) endRename(true);
        if (m.guid === mwState.selected) return;
        commitSource();
        mwState.selected = m.guid;
        render();
        result.hidden = true;
      });
      list.appendChild(row);
    }
    if (!macros.length) {
      list.appendChild(el("div", "panel-hint misty-sheets-mw-empty", canEdit ? "No macros yet. Choose New to write one." : "This workbook has no macros."));
    }
    showSelected();
  }

  /// Put the editor's text into the workbook — one edit, and only when it
  /// changed. Returns false (with the reason shown inline) when refused.
  function commitSource(): boolean {
    const m = selected();
    if (!m || !dirty || !canEdit) return true;
    try {
      wasm.session_set_macro_source(m.guid, code.value);
      m.source = code.value;
      dirty = false;
      if (m.kind === "function") trustCustomFunctions();
      return true;
    } catch (e: unknown) {
      say(`Not saved: ${errText(e)}`, true);
      return false;
    }
  }

  function say(text: string, bad = false, line = 0): void {
    result.textContent = text;
    result.classList.toggle("bad", bad);
    result.hidden = false;
    numberLines(line);
  }

  function indent(): void {
    const { selectionStart: a, selectionEnd: b, value } = code;
    code.value = value.slice(0, a) + INDENT + value.slice(b);
    code.selectionStart = code.selectionEnd = a + INDENT.length;
    dirty = true;
    numberLines();
  }

  function startRename(): void {
    const m = selected();
    const row = m && list.querySelector(`.misty-sheets-mw-row[data-guid="${CSS.escape(m.guid)}"]`);
    if (!row || !m) return;
    const input = document.createElement("input");
    input.type = "text";
    input.id = "misty-sheets-mw-rename-input";
    input.className = "misty-sheets-mw-rename-input";
    input.value = m.name;
    input.setAttribute("aria-label", "Macro name");
    row.textContent = "";
    row.appendChild(input);
    renaming = { input, guid: m.guid };
    input.addEventListener("blur", () => { if (renaming?.input === input) endRename(true); });
    input.focus();
    input.select();
  }

  function endRename(keep: boolean): void {
    const r = renaming;
    if (!r) return;
    renaming = null;
    const name = r.input.value.trim();
    if (keep && name) {
      try { wasm.session_rename_macro(r.guid, name); } catch (e: unknown) { say(`Not renamed: ${errText(e)}`, true); }
    } else if (keep && !name) {
      say("A macro needs a name.", true);
    }
    render();
    list.querySelector<HTMLElement>(".misty-sheets-mw-row.on")?.focus();
  }

  code.addEventListener("input", () => { dirty = true; numberLines(); });
  code.addEventListener("scroll", () => { gutter.scrollTop = code.scrollTop; });
  code.addEventListener("blur", () => commitSource());

  auto.addEventListener("change", () => {
    const m = selected();
    if (!m) return;
    commitSource();
    try { wasm.session_set_macro_autostart(m.guid, auto.checked); } catch (e: unknown) { say(errText(e), true); }
    render();
  });

  neuFn.addEventListener("click", () => {
    if (renaming) endRename(true);
    commitSource();
    const guid = newGuid();
    try {
      wasm.session_set_custom_function_source(guid, nextName(macros.filter((m) => m.kind === "function"), "Function"), NEW_FUNCTION);
    } catch (e: unknown) {
      say(`Not created: ${errText(e)}`, true);
      return;
    }
    // Written here, by the person: this workbook's functions may run.
    trustCustomFunctions();
    mwState.selected = guid;
    render();
    result.hidden = true;
    code.focus();
  });

  neu.addEventListener("click", () => {
    if (renaming) endRename(true);
    commitSource();
    const guid = newGuid();
    try {
      wasm.session_set_macro(guid, nextName(macros), NEW_MACRO, false);
    } catch (e: unknown) {
      say(`Not created: ${errText(e)}`, true);
      return;
    }
    mwState.selected = guid;
    render();
    result.hidden = true;
    code.focus();
    // Inside the function body, where ONLYOFFICE puts the cursor.
    const at = code.value.indexOf("//");
    code.selectionStart = code.selectionEnd = at >= 0 ? at : code.value.length;
  });

  ren.addEventListener("click", () => { commitSource(); startRename(); });

  del.addEventListener("click", () => {
    const m = selected();
    if (!m) return;
    commitSource();
    // Asked over the window, which stays open, as Excel asks (XL-UX-174).
    const what = m.kind === "function" ? "custom function source" : "macro";
    messageBox(`Delete the ${what} "${m.name}"? This can be undone with Undo.`, { buttons: "yesNo" }).then((answer: unknown) => {
      if (answer !== "yes") return;
      try { wasm.session_delete_macro(m.guid); mwState.selected = null; }
      catch (e: unknown) { statusError(errText(e)); }
      render();
    });
  });

  runBtn.addEventListener("click", async () => {
    const m = selected();
    if (!m) return;
    if (!commitSource()) return;
    if (m.kind === "function") {
      runBtn.disabled = true;
      say(`Registering ${m.name}…`);
      trustCustomFunctions();
      try { await customFunctionsSettledForTest(); } finally { runBtn.disabled = false; }
      if (!root.isConnected) return;
      const r = functionReport(selected() ?? m);
      say(r.text, r.bad, r.line);
      if (r.line) selectLine(r.line);
      return;
    }
    runBtn.disabled = true;
    say(`Running ${m.name}…`);
    let res;
    try {
      res = await runMacro(m.source, { name: m.name, guid: m.guid });
    } finally {
      runBtn.disabled = false;
    }
    if (!root.isConnected) return;
    if (res.ok) {
      const n = res.operations.length;
      say(n ? `Ran ${m.name}: ${n} change${n === 1 ? "" : "s"}, one undo step.` : `Ran ${m.name}: nothing changed.`);
    } else {
      const line = Number(res.error?.line) || 0;
      say(line ? `Line ${line}: ${res.error?.message ?? ""}` : res.error?.message || "The macro failed.", true, line);
      if (line) selectLine(line);
    }
  });

  function selectLine(line: number): void {
    const lines = code.value.split("\n");
    let start = 0;
    for (let i = 0; i < line - 1 && i < lines.length; i++) start += lines[i].length + 1;
    const end = start + (lines[line - 1] ?? "").length;
    code.focus();
    code.setSelectionRange(start, end);
  }

  const finish = (): void => {
    if (renaming) endRename(true);
    commitSource();
    frame.close();
    canvas.focus();
  };
  closeBtn.addEventListener("click", finish);

  render();
  (list.querySelector<HTMLElement>(".misty-sheets-mw-row.on") ?? (canEdit ? neu : closeBtn)).focus();
}

// ---- Autostart, safely (docs/99 §3 "Trust") ---------------------------------

/// This tab's answers, per document: `"run"` or `"later"`. Keyed by the
/// document's name **and** its autostart macros, so a different file that
/// happens to share a name — or this one with its macros changed — is asked
/// again rather than trusted on the strength of the old answer.
const answers = new Map<string, "run" | "later">();

function autostartKey(name: string | null | undefined): string {
  const autos = library().filter((m) => m.autostart).map((m) => [m.guid, m.name, m.source]);
  return `${name || ""}\u0000${JSON.stringify(autos)}`;
}

function bar(): HTMLElement | null { return elementOf(currentScope(), "misty-sheets-macro-bar"); }

function hideBar(): void {
  const b = bar();
  if (b) { b.hidden = true; b.replaceChildren(); }
}

/// Whether this editor may offer to run a workbook's macros at all.
function mayRunMacros(): boolean {
  const caps = getCapabilities();
  if (caps.readOnly || caps.canRunMacros === false) return false;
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

/// Called after a workbook opens. Offers — never runs — its autostart macros.
export function offerAutostartMacros(name?: string | null): void {
  hideBar();
  let has = false;
  try { has = !!wasm.session_has_autostart_macros(); } catch {}
  if (!has || !mayRunMacros()) return;
  const key = autostartKey(name);
  const answered = answers.get(key);
  if (answered === "later") return;
  if (answered === "run") {
    // Agreed to earlier in this tab, for exactly these macros.
    runAutostart();
    return;
  }
  const b = bar();
  if (!b) return;
  const row = el("div", "misty-sheets-recovery-row");
  row.appendChild(el("strong", null, "Macros"));
  row.appendChild(el("span", "misty-sheets-recovery-detail", " — This workbook has macros set to run when it opens. Run them?"));
  const actions = el("span", "misty-sheets-recovery-actions");
  const runIt = el("button", "misty-sheets-btn primary", "Run") as HTMLButtonElement;
  runIt.id = "misty-sheets-macro-bar-run";
  const later = el("button", "misty-sheets-btn", "Not now") as HTMLButtonElement;
  later.id = "misty-sheets-macro-bar-later";
  actions.append(runIt, later);
  row.appendChild(actions);
  b.replaceChildren(row);
  b.hidden = false;
  runIt.addEventListener("click", () => {
    answers.set(key, "run");
    hideBar();
    runAutostart();
  });
  later.addEventListener("click", () => {
    answers.set(key, "later");
    hideBar();
    canvas.focus();
  });
}

/// Test hook: forget this tab's answers, as a new tab would.
export function forgetMacroAnswersForTest(): void {
  answers.clear();
}
