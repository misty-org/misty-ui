// SPDX-License-Identifier: Apache-2.0

// The command registry for Misty Sheets: one source of truth for the menu bar,
// compact toolbar, command palette, and keyboard shortcuts.

import { defineLocal, maybeCurrentScope } from "./scope";

export interface CommandPolicy {
  hidden: boolean;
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
  hidden: () => boolean;
  enabled: () => boolean;
}

type RegisteredCommand = CommandSpec & { id: string };

interface CommandStore {
  registered: Map<string, RegisteredCommand>;
  policy: (id: string) => CommandPolicy;
}

const createCommandStore = (): CommandStore => ({
  registered: new Map<string, RegisteredCommand>(),
  policy: () => ({ hidden: false }),
});

const localCommands = defineLocal<CommandStore>("commands", createCommandStore);
const fallbackCommands = createCommandStore();

function store(): CommandStore {
  const s = maybeCurrentScope();
  return s ? localCommands(s) : fallbackCommands;
}

export function setPolicy(fn: (id: string) => CommandPolicy): void {
  store().policy = fn;
}

export function isRegistered(id: string): boolean {
  return store().registered.has(id);
}

export function register(id: string, spec: CommandSpec): void {
  store().registered.set(id, Object.defineProperties({ id }, Object.getOwnPropertyDescriptors(spec)) as RegisteredCommand);
}

export function command(id: string): Command | null {
  const s = store();
  const r = s.registered.get(id);
  if (!r) return null;
  return {
    ...r,
    hidden: () => s.policy(id).hidden || (r.hidden ? r.hidden() : false),
    enabled: () => {
      const p = s.policy(id);
      return !p.hidden && !(r.hidden && r.hidden()) && (r.enabled ? r.enabled() : true);
    },
  };
}

export function run(id: string): boolean {
  const c = command(id);
  if (!c) return false;
  if (c.enabled && !c.enabled()) return false;
  c.run();
  return true;
}

export function all(): Command[] {
  const out: Command[] = [];
  for (const id of store().registered.keys()) {
    const c = command(id);
    if (c && !c.hidden()) out.push(c);
  }
  return out;
}
