// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, defineSlice, type SheetsScope } from "./scope";

export type RootTarget = "html" | "body";

export interface RootState {
  readonly classes: Readonly<Record<string, boolean>>;
  readonly attributes: Readonly<Record<string, string | null>>;
  readonly styles: Readonly<Record<string, string>>;
}

const empty = (): RootState => ({ classes: {}, attributes: {}, styles: {} });

export const rootSlice = defineSlice("root", () => ({ html: empty(), body: empty() }));

function update(target: RootTarget, change: (state: RootState) => RootState | null, scope: SheetsScope): void {
  rootSlice.set(scope, (state) => {
    const next = change(state[target]);
    return next ? { [target]: next } : {};
  });
}

export function setRootClass(target: RootTarget, name: string, on: boolean, scope: SheetsScope = currentScope()): void {
  update(target, (state) => (!!state.classes[name] === on ? null : { ...state, classes: { ...state.classes, [name]: on } }), scope);
}

export function setRootAttribute(target: RootTarget, name: string, value: string | null, scope: SheetsScope = currentScope()): void {
  update(target, (state) => (state.attributes[name] === value ? null : { ...state, attributes: { ...state.attributes, [name]: value } }), scope);
}

export function setRootData(target: RootTarget, key: string, value: string | null, scope: SheetsScope = currentScope()): void {
  setRootAttribute(target, `data-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, value, scope);
}

export function setRootStyle(target: RootTarget, property: string, value: string, scope: SheetsScope = currentScope()): void {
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

export function renderRootState(scope: SheetsScope): () => void {
  const store = rootSlice.of(scope);
  const initial = store.getState();
  apply(scope.html, initial.html, empty());
  apply(scope.body, initial.body, empty());
  return store.subscribe((next, previous) => {
    if (next.html !== previous.html) apply(scope.html, next.html, previous.html);
    if (next.body !== previous.body) apply(scope.body, next.body, previous.body);
  });
}
