// SPDX-License-Identifier: Apache-2.0

// The command registry: one source of truth for every presentation command,
// powering the compact menu bar, formatting toolbar, context menus, shortcuts,
// and the command palette.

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
  hidden: () => boolean;
  enabled: () => boolean;
}

interface RegisteredCommand extends CommandSpec {
  id: string;
}

interface CommandsState {
  registered: Map<string, RegisteredCommand>;
  policy: (id: string) => CommandPolicy;
}

const createCommandsState = (): CommandsState => ({
  registered: new Map<string, RegisteredCommand>(),
  policy: () => ({ hidden: false, disabled: false }),
});

const localCommands = defineLocal("commands", createCommandsState);
const fallbackCommands = createCommandsState();
const commandsState = (): CommandsState => {
  const s = maybeCurrentScope();
  return s ? localCommands(s) : fallbackCommands;
};

export function registeredIds(): string[] {
  return [...commandsState().registered.keys()];
}

export function register(id: string, spec: CommandSpec): void {
  commandsState().registered.set(id, { id, ...spec });
}

export function command(id: string): Command | null {
  const st = commandsState();
  const r = st.registered.get(id);
  if (!r) return null;
  return {
    ...r,
    hidden: () => st.policy(id).hidden || (r.hidden ? r.hidden() : false),
    enabled: () => {
      const p = st.policy(id);
      return !p.hidden && !p.disabled && !(r.hidden && r.hidden()) && (r.enabled ? r.enabled() : true);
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
  for (const id of commandsState().registered.keys()) {
    const c = command(id);
    if (c && !c.hidden()) out.push(c);
  }
  return out;
}
