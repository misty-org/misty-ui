// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The command registry. Copied from Misty Sheets's `webapp/commands.js` at `b23c67c`
// (webapp/README.md, owner instruction 42), with its `oc` prefixes renamed `op`.
// One change: a command this build names but cannot run yet is registered with
// `enabled: () => false`, so the ribbon shows it present and disabled (owner,
// 2026-11-08) where Misty Sheets leaves it out. Misty Sheets's notes follow.
//
// The command registry (UX-SHELL-06).
//
// One place that answers "what does command X do, and may it run now?" for the
// ribbon, the File page and command search. Before this, the ribbon looked a
// command up as whatever DOM node happened to carry its `data-misty-slides-command`, so a
// verb that lived only in the right-click menu — Format Cells, Paste Special,
// Insert Function — simply did not exist as far as the ribbon was concerned:
// 23 of the 197 it names were absent at boot, and it hid the buttons.
//
// Two kinds of entry, one lookup:
//
//  - **registered** — `register(id, {label, run, ...})`, for commands that have
//    no menu node of their own. The editor core registers these at boot.
//  - **owned by a node** — every `[data-misty-slides-command]` in the menus and the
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

import { hasSlidesRoot, htmlEl } from "./dom_root";
import { defineLocal, maybeCurrentScope } from "./scope";

export interface CommandPolicy {
  hidden: boolean;
  disabled: boolean;
}

export interface CommandSpec {
  label?: string;
  run: () => void;
  shortcut?: string;
  reason?: string;
  enabled?: () => boolean;
  checked?: () => boolean;
  hidden?: () => boolean;
  value?: () => string;
  pick?: (tile: string) => void;
  selected?: () => string | null;
}

export interface Command extends CommandSpec {
  id: string;
  node?: HTMLElement;
  hidden: () => boolean;
  enabled: () => boolean;
}

interface RegisteredCommand extends CommandSpec {
  id: string;
}

interface CommandsState {
  registered: Map<string, RegisteredCommand>;
  policy: (id: string) => CommandPolicy;
  root: ParentNode | null;
}

const createCommandsState = (): CommandsState => ({
  registered: new Map<string, RegisteredCommand>(),
  policy: () => ({ hidden: false, disabled: false }),
  root: null,
});

const localCommands = defineLocal("commands", createCommandsState);
const fallbackCommands = createCommandsState();
const commandsState = (): CommandsState => {
  const s = maybeCurrentScope();
  return s ? localCommands(s) : fallbackCommands;
};

/// The editor's command rules, installed by `editor.selection.js` so this
/// module needs no import back into the editor: `(id) => {hidden, disabled}`.
export function setPolicy(fn: (id: string) => CommandPolicy): void { commandsState().policy = fn; }
export function isRegistered(id: string): boolean { return commandsState().registered.has(id); }
export function registeredIds(): string[] { return [...commandsState().registered.keys()]; }

/// Register a command that has no DOM node. `spec`: `{ label, run, shortcut?,
/// enabled?: () => boolean, checked?: () => boolean, hidden?: () => boolean }`.
export function register(id: string, spec: CommandSpec): void {
  commandsState().registered.set(id, { id, ...spec });
}

/// The `Document` or `ShadowRoot` the editor's menus and toolbar live in.
export function setRoot(r: ParentNode | null): void { commandsState().root = r; }
const scope = (): ParentNode | null => commandsState().root || (hasSlidesRoot() ? htmlEl() : null);

function nodeFor(id: string): HTMLElement | null {
  const r = scope();
  if (!r) return null;
  return r.querySelector<HTMLElement>(`[data-misty-slides-command="${CSS.escape(id)}"]:not(.misty-slides-ribbon *):not(.rb-backstage *)`);
}

/// The command, or `null` if this build has no such verb.
export function command(id: string): Command | null {
  const st = commandsState();
  const r = st.registered.get(id);
  if (r) {
    return {
      ...r,
      // A rule (`policy`) or the command itself (`spec.hidden`: a verb that is
      // only there when the document has the thing it acts on) can hide it.
      hidden: () => st.policy(id).hidden || (r.hidden ? r.hidden() : false),
      enabled: () => { const p = st.policy(id); return !p.hidden && !p.disabled && !(r.hidden && r.hidden()) && (r.enabled ? r.enabled() : true); },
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
    hidden: () => n.classList.contains("misty-slides-cmd-hidden"),
    enabled: () => !("disabled" in n && Boolean((n as { disabled?: boolean }).disabled)) && !n.classList.contains("misty-slides-cmd-hidden"),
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
  for (const id of commandsState().registered.keys()) {
    const c = command(id);
    if (c && !c.hidden()) out.set(id, c);
  }
  const r = scope();
  if (r) {
    for (const n of r.querySelectorAll<HTMLElement>("[data-misty-slides-command]")) {
      const id = n.dataset.mistySlidesCommand;
      if (!id || out.has(id) || !id.includes(".")) continue;
      if (n.closest(".misty-slides-ribbon, .rb-backstage")) continue;
      const c = command(id);
      if (c && c.label && !c.hidden()) out.set(id, c);
    }
  }
  return [...out.values()];
}
