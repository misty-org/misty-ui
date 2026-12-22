// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, defineSlice, type DocsScope } from "./scope";

export type RootTarget = "html" | "body";

/** What the editor says about itself on its stand-ins for `<html>` (`.misty-docs-html`) and `<body>` (`.misty-docs-root`): classes
 *  (`doc-loaded`, `modal-open`, the chrome mode), attributes (`data-chrome`, `lang`, `dir`, `data-*`) and inline
 *  styles (the cursor a gesture owns). A null attribute or an empty style is removed. */
export interface RootState {
  readonly classes: Readonly<Record<string, boolean>>;
  readonly attributes: Readonly<Record<string, string | null>>;
  readonly styles: Readonly<Record<string, string>>;
}

const empty = (): RootState => ({ classes: {}, attributes: {}, styles: {} });

export const rootSlice = defineSlice("root", () => ({ html: empty(), body: empty() }));

function update(target: RootTarget, change: (state: RootState) => RootState | null, scope: DocsScope): void {
  rootSlice.set(scope, (state) => {
    const next = change(state[target]);
    return next ? { [target]: next } : {};
  });
}

/** `classList.toggle(name, on)` on `.misty-docs-html` or `.misty-docs-root`, through the root slice. */
export function setRootClass(target: RootTarget, name: string, on: boolean, scope: DocsScope = currentScope()): void {
  update(target, (state) => (!!state.classes[name] === on ? null : { ...state, classes: { ...state.classes, [name]: on } }), scope);
}

/** `setAttribute(name, value)`, or `removeAttribute(name)` for null, through the root slice. */
export function setRootAttribute(target: RootTarget, name: string, value: string | null, scope: DocsScope = currentScope()): void {
  update(target, (state) => (state.attributes[name] === value ? null : { ...state, attributes: { ...state.attributes, [name]: value } }), scope);
}

/** `dataset[key] = value`, or `delete dataset[key]` for null, through the root slice. */
export function setRootData(target: RootTarget, key: string, value: string | null, scope: DocsScope = currentScope()): void {
  setRootAttribute(target, `data-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, value, scope);
}

/** `style[property] = value` (an empty string clears it), through the root slice. `property` is the CSS name. */
export function setRootStyle(target: RootTarget, property: string, value: string, scope: DocsScope = currentScope()): void {
  update(target, (state) => ((state.styles[property] ?? "") === value ? null : { ...state, styles: { ...state.styles, [property]: value } }), scope);
}

function apply(element: HTMLElement, next: RootState, previous: RootState): void {
  for (const [name, on] of Object.entries(next.classes)) if (previous.classes[name] !== on) element.classList.toggle(name, on);
  for (const [name, value] of Object.entries(next.attributes)) {
    if (previous.attributes[name] === value) continue;
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }
  for (const [property, value] of Object.entries(next.styles)) {
    if ((previous.styles[property] ?? "") !== value) element.style.setProperty(property, value);
  }
}

/** Renders the root slice onto the scope's `.misty-docs-html` and `.misty-docs-root`, as it changes and synchronously, so a class
 *  set before a measurement is there for it. It toggles what the slice names and leaves everything else on the two
 *  elements alone, so writers not yet converted keep working beside it. `DocsEditor` installs it once per scope,
 *  before the editor boots; it returns the uninstall. */
export function renderRootState(scope: DocsScope): () => void {
  const store = rootSlice.of(scope);
  const initial = store.getState();
  apply(scope.html, initial.html, empty());
  apply(scope.body, initial.body, empty());
  return store.subscribe((next, previous) => {
    if (next.html !== previous.html) apply(scope.html, next.html, previous.html);
    if (next.body !== previous.body) apply(scope.body, next.body, previous.body);
  });
}
