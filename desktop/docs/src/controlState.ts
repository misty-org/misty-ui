// SPDX-License-Identifier: Apache-2.0

import { useCallback, type ChangeEvent, type MouseEvent as ReactMouseEvent } from "react";
import { currentScope, defineLocal, defineSlice, maybeCurrentScope, useScope, type DocsScope, useSlice } from "./scope";

export interface ControlState {
  disabled?: boolean;
  pressed?: boolean | "mixed";
  checked?: boolean | "mixed";
  expanded?: boolean;
  title?: string | null;
  value?: string;
  hidden?: boolean;
  ariaDisabled?: boolean;
}

export const controlSlice = defineSlice("controls", () => ({ byKey: {} as Readonly<Record<string, ControlState>> }));

const controlLocal = defineLocal("controls", () => ({
  keys: new WeakMap<Element, string>(),
  commands: new Map<string, (anchor: HTMLElement | null, event: Event | null) => void>(),
}));

function mirror(element: Element, patch: ControlState): void {
  const control = element as HTMLElement & { disabled?: boolean; value?: string };
  if (patch.disabled !== undefined && "disabled" in control) control.disabled = patch.disabled;
  if (patch.pressed !== undefined) control.setAttribute("aria-pressed", String(patch.pressed));
  if (patch.checked !== undefined) control.setAttribute("aria-checked", String(patch.checked));
  if (patch.expanded !== undefined) control.setAttribute("aria-expanded", String(patch.expanded));
  if (patch.title !== undefined) {
    if (patch.title === null) control.removeAttribute("title");
    else control.setAttribute("title", patch.title);
  }
  if (patch.value !== undefined && "value" in control) control.value = patch.value;
  if (patch.hidden !== undefined) control.hidden = patch.hidden;
  if (patch.ariaDisabled !== undefined) {
    if (patch.ariaDisabled) control.setAttribute("aria-disabled", "true");
    else control.removeAttribute("aria-disabled");
  }
}

export function reflectControl(element: Element | null | undefined, patch: ControlState, scope?: DocsScope): void {
  if (!element) return;
  const owner = scope ?? maybeCurrentScope();
  const key = owner ? controlLocal(owner).keys.get(element) : undefined;
  if (owner && key !== undefined) {
    controlSlice.set(owner, (state) => ({ byKey: { ...state.byKey, [key]: { ...state.byKey[key], ...patch } } }));
  }
  mirror(element, patch);
}

export function useControl<T extends HTMLElement = HTMLElement>(key: string) {
  const scope = useScope();
  const state = useSlice(controlSlice, (s) => s.byKey[key]) ?? EMPTY;
  const ref = useCallback(
    (element: T | null) => {
      if (element) controlLocal(scope).keys.set(element, key);
    },
    [scope, key],
  );
  return { ref, state };
}

const EMPTY: ControlState = {};

export function controlProps(state: ControlState, fallback: { title?: string } = {}) {
  return {
    disabled: state.disabled,
    "aria-pressed": state.pressed,
    "aria-checked": state.checked,
    "aria-expanded": state.expanded,
    title: state.title === undefined ? fallback.title : (state.title ?? undefined),
    hidden: state.hidden,
    "aria-disabled": state.ariaDisabled ? true : undefined,
  };
}

export function bindCommand(
  command: string,
  handler: (anchor: HTMLElement | null, event: Event | null) => void,
  scope: DocsScope = currentScope(),
): () => void {
  const commands = controlLocal(scope).commands;
  commands.set(command, handler);
  return () => {
    if (commands.get(command) === handler) commands.delete(command);
  };
}

export function runCommand(command: string, anchor: HTMLElement | null = null, event: Event | null = null, scope: DocsScope = currentScope()): void {
  const bound = controlLocal(scope).commands.get(command);
  if (bound) {
    bound(anchor, event);
    return;
  }
  const row = scope.ed?.editorCommands?.({ surface: "palette" })?.find((candidate: { id?: string }) => candidate.id === command);
  if (row && row.enabled !== false) row.run?.(anchor ?? undefined);
}

export function ribbonFace(_select: string): { "data-command"?: string; "data-command-family"?: string } {
  return {};
}

export function useCommandControl<T extends HTMLElement = HTMLButtonElement>(
  key: string,
  command: string,
  fallback: { title?: string; value?: string } = {},
) {
  const scope = useScope();
  const { ref, state } = useControl<T>(key);
  const onMouseDown = useCallback((event: ReactMouseEvent<T>) => event.preventDefault(), []);
  const onClick = useCallback(
    (event: ReactMouseEvent<T>) => {
      event.preventDefault();
      runCommand(command, event.currentTarget, event.nativeEvent, scope);
    },
    [scope, command],
  );
  const onChange = useCallback(
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const value = event.currentTarget.value;
      controlSlice.set(scope, (s) => ({ byKey: { ...s.byKey, [key]: { ...s.byKey[key], value } } }));
    },
    [scope, key],
  );
  const run = useCallback((anchor: HTMLElement | null = null) => runCommand(command, anchor, null, scope), [scope, command]);
  const rendered = controlProps(state, fallback);
  return {
    state,
    run,
    props: { ref, onMouseDown, onClick, ...rendered },
    fieldProps: { ref, onChange, ...rendered, value: state.value ?? fallback.value ?? "" },
  };
}
