// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The command registry (UX-SHELL-06).
//
// One place that answers "what does command X do, and may it run now?" for the
// ribbon, the File page and command search. Before this, the ribbon looked a
// command up as whatever DOM node happened to carry its `data-misty-sheets-command`, so a
// verb that lived only in the right-click menu — Format Cells, Paste Special,
// Insert Function — simply did not exist as far as the ribbon was concerned:
// 23 of the 197 it names were absent at boot, and it hid the buttons.
//
// Two kinds of entry, one lookup:
//
//  - **registered** — `register(id, {label, run, ...})`, for commands that have
//    no menu node of their own. The editor core registers these at boot.
//  - **owned by a node** — every `[data-misty-sheets-command]` in the menus and the
//    hidden toolbar. Running one clicks that node, so the behaviour is the
//    menu's own, never a second copy of it.
//
// Imported without a query string by both `editor.core.js` and `ribbon.js`, so
// there is exactly one instance per editor module graph (the `MNT-005` rule
// `editor.js` documents). It is instanced *with* the editor and never apart from
// it: a registered command's `run` is a closure over that editor's own state.
//
// **Node lookup is scoped to the editor's root**, which the editor sets with
// `setRoot()` when it is mounted. An `<misty-sheets-sheet>` lives in a shadow root,
// and `document.querySelector` cannot see into one: every node-owned command —
// most of the ribbon — was absent there.

import { hasSheetsRoot, htmlEl } from "./dom_root";
import { defineLocal, maybeCurrentScope } from "./scope";

export interface CommandPolicy {
  hidden: boolean;
  disabled: boolean;
}

export interface CommandComboOption {
  label: string;
  v: string;
  font?: string;
}

export type CommandMenuEntry =
  | "-"
  | {
      label: string;
      title?: string;
      run: () => void;
    };

export interface CommandSpec {
  label: string;
  title?: string;
  description?: string;
  run: (value?: string) => void;
  shortcut?: string;
  enabled?: () => boolean;
  checked?: () => boolean;
  hidden?: () => boolean;
  entries?: () => CommandMenuEntry[] | Promise<CommandMenuEntry[]>;
  combo?: boolean;
  readOnly?: boolean;
  current?: () => string;
  values?: () => CommandComboOption[];
}

export interface Command extends CommandSpec {
  id: string;
  node?: HTMLElement;
  hidden: () => boolean;
  enabled: () => boolean;
}

type RegisteredCommand = CommandSpec & { id: string };

interface CommandStore {
  registered: Map<string, RegisteredCommand>;
  policy: (id: string) => CommandPolicy;
  root: ParentNode | null;
}

const createCommandStore = (): CommandStore => ({
  registered: new Map<string, RegisteredCommand>(),
  policy: () => ({ hidden: false, disabled: false }),
  root: null,
});

const localCommands = defineLocal<CommandStore>("commands", createCommandStore);
const fallbackCommands = createCommandStore();

function store(): CommandStore {
  const s = maybeCurrentScope();
  return s ? localCommands(s) : fallbackCommands;
}

/// The editor's command rules, installed by `editor.selection.js` so this
/// module needs no import back into the editor: `(id) => {hidden, disabled}`.
export function setPolicy(fn: (id: string) => CommandPolicy): void { store().policy = fn; }
export function isRegistered(id: string): boolean { return store().registered.has(id); }
export function registeredIds(): string[] { return [...store().registered.keys()]; }

/// Register a command that has no DOM node. `spec`: `{ label, run, shortcut?,
/// enabled?: () => boolean, checked?: () => boolean, hidden?: () => boolean }`.
export function register(id: string, spec: CommandSpec): void {
  // Descriptors rather than a spread, so a getter stays a getter: a label
  // that follows state ("Freeze Panes" / "Unfreeze Panes") is read each time
  // the command is looked up, not once at boot.
  store().registered.set(id, Object.defineProperties({ id }, Object.getOwnPropertyDescriptors(spec)) as RegisteredCommand);
}

/// The `Document` or `ShadowRoot` the editor's menus and toolbar live in.
export function setRoot(r: ParentNode | null): void { store().root = r; }
const scope = (): ParentNode | null => store().root || (hasSheetsRoot() ? htmlEl() : null);

function nodeFor(id: string): HTMLElement | null {
  const r = scope();
  if (!r) return null;
  return r.querySelector<HTMLElement>(`[data-misty-sheets-command="${CSS.escape(id)}"]:not(.misty-sheets-ribbon *):not(.rb-backstage *)`);
}

function isDisabled(n: HTMLElement): boolean {
  return "disabled" in n && Boolean((n as HTMLButtonElement).disabled);
}

/// The command, or `null` if this build has no such verb.
export function command(id: string): Command | null {
  const s = store();
  const r = s.registered.get(id);
  if (r) {
    return {
      ...r,
      // A rule (`policy`) or the command itself (`spec.hidden`: a verb that is
      // only there when the document has the thing it acts on) can hide it.
      hidden: () => s.policy(id).hidden || (r.hidden ? r.hidden() : false),
      enabled: () => { const p = s.policy(id); return !p.hidden && !p.disabled && !(r.hidden && r.hidden()) && (r.enabled ? r.enabled() : true); },
    };
  }
  const n = nodeFor(id);
  if (!n) return null;
  return {
    id,
    node: n,
    // A command's name, not its tooltip sentence: "Format painter — click to
    // pick up…" is cut at the dash, "Bold (Ctrl+B)" at the bracket.
    label: (n.querySelector(".mi-label")?.textContent || n.getAttribute("aria-label") || n.textContent || "")
      .trim().split(/\s+[—–-]\s+|\s*\(/)[0].trim(),
    run: () => n.click(),
    hidden: () => n.classList.contains("misty-sheets-cmd-hidden"),
    enabled: () => !isDisabled(n) && !n.classList.contains("misty-sheets-cmd-hidden"),
    checked: () => {
      const p = n.getAttribute("aria-pressed") ?? n.getAttribute("aria-checked");
      return p === "true";
    },
  };
}

export function has(id: string): boolean { return !!command(id); }

/// Run a command. Returns false when the command is absent or disabled.
export function run(id: string): boolean {
  const c = command(id);
  if (!c) return false;
  if (c.enabled && !c.enabled()) return false;
  c.run();
  return true;
}

/// Every command this build can run, for search. Registered ones first, then
/// node-owned ones that are verbs (a bare family id like `data` is a menu's own
/// button, not a command).
export function all(): Command[] {
  const out = new Map<string, Command>();
  for (const id of store().registered.keys()) {
    const c = command(id);
    if (c && !c.hidden()) out.set(id, c);
  }
  const r = scope();
  if (r) {
    for (const n of r.querySelectorAll<HTMLElement>("[data-misty-sheets-command]")) {
      const id = n.dataset.mistySheetsCommand;
      if (!id || out.has(id) || !id.includes(".")) continue;
      if (n.closest(".misty-sheets-ribbon, .rb-backstage")) continue;
      const c = command(id);
      if (c && c.label && !c.hidden()) out.set(id, c);
    }
  }
  return [...out.values()];
}
