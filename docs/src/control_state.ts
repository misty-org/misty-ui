// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, type ChangeEvent, type MouseEvent as ReactMouseEvent } from "react";
import { currentScope, defineLocal, defineSlice, maybeCurrentScope, useScope, type DocsScope, useSlice } from "./scope";
import { RIBBON_FACES } from "./ribbon_faces";

/** What the reflect path says about one control: whether it can run, whether it is on, whether its menu is open,
 *  its tooltip, its value (a field's text) and whether it shows. `undefined` leaves a part as it was; a `title` of
 *  null removes the tooltip. */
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

/** Every converted control's state, by its key (its id, usually). */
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

/**
 * The one way the reflect path writes a control: `reflectControl(button, { disabled: !hasSel, pressed: "mixed" })`
 * in place of `button.disabled = …` / `setAttribute("aria-pressed", …)` / `button.title = …`.
 *
 * A control a component renders through `useControl` / `useCommandControl` has its state written to
 * `controlSlice`, which the component renders; the same attributes go onto the mounted element at once, so code
 * that reads the control in the same task (a focus filter on `:disabled`, a tooltip restore) sees the new state.
 * A control not yet converted has the attributes written to it, as before. Either way the caller doesn't know which.
 */
export function reflectControl(element: Element | null | undefined, patch: ControlState, scope?: DocsScope): void {
  if (!element) return;
  const owner = scope ?? maybeCurrentScope();
  const key = owner ? controlLocal(owner).keys.get(element) : undefined;
  if (owner && key !== undefined) {
    controlSlice.set(owner, (state) => ({ byKey: { ...state.byKey, [key]: { ...state.byKey[key], ...patch } } }));
  }
  mirror(element, patch);
}

/** The rendered side of `reflectControl`: a ref that makes the element a converted control under `key`, and its
 *  state. Spread `controlProps(state)` onto the element. */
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

/** A control's state as JSX attributes: `disabled`, `aria-pressed`, `aria-checked`, `aria-expanded`, `title`,
 *  `hidden`. Parts the reflect path has never written are left to the JSX's own defaults (`fallback`). */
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

/** The handler behind a command's controls, for the module that implements it: what used to be
 *  `onButton(button, handler)` on the control becomes `bindCommand("format.bold", handler)`, and the converted
 *  control runs it with `useCommandControl`. Returns the unbind. */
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

/** Runs `command` as its control would: the handler bound with `bindCommand`, or, when none is, the registry's
 *  row for it (`ed.editorCommands`), only while that row is enabled, given the control as its anchor. */
export function runCommand(command: string, anchor: HTMLElement | null = null, event: Event | null = null, scope: DocsScope = currentScope()): void {
  const bound = controlLocal(scope).commands.get(command);
  if (bound) {
    bound(anchor, event);
    return;
  }
  const row = scope.ed?.editorCommands({ surface: "palette" }).find((candidate) => candidate.id === command);
  if (row && row.enabled !== false) row.run?.(anchor ?? undefined);
}

/** The `data-command` or `data-command-family` a ribbon control carries, from `RIBBON_FACES`, so a converted
 *  control declares its face from the one table: `<button id="bold" {...ribbonFace("#bold")}>`. */
export function ribbonFace(select: string): { "data-command"?: string; "data-command-family"?: string } {
  for (const entries of Object.values(RIBBON_FACES)) {
    const face = entries.find((entry) => entry.select === select);
    if (face?.command) return { "data-command": face.command };
    if (face?.family) return { "data-command-family": face.family };
  }
  return {};
}

/**
 * A converted command control (a ribbon button, a toolbar field): its ref, its rendered state, and `run`.
 *
 * `props` is for a button: it keeps the document's selection as `onButton` does (`mousedown` prevented) and runs
 * `command` on click. `<button id="bold" className="tb" {...ribbonFace("#bold")} {...bold.props}>`.
 *
 * `fieldProps` is for a field: its `value` is the one the reflect path writes (`reflectControl(el, { value })`),
 * and what is typed is kept in `controlSlice` until then; the field's own keys call `run` when it applies.
 */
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
