// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { createContext, useCallback, useContext } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import { mountedSlidesRoot } from "./dom_root";
import type { SlidesHost } from "./slides_host";

/** One open presentation's editor: its state, its page and its host. Two presentations open at once have two scopes
 *  and share nothing. */
export interface SlidesScope {
  readonly html: HTMLElement;
  readonly body: HTMLElement;
  readonly signal: AbortSignal;
  readonly stores: Map<string, StoreApi<object>>;
  readonly locals: Map<string, object>;
  readonly elements: Map<string, HTMLElement>;
  host: SlidesHost | null;
}

const scopesByRoot = new WeakMap<HTMLElement, SlidesScope>();

export function createScope(root: { html: HTMLElement; body: HTMLElement; signal: AbortSignal }): SlidesScope {
  const scope: SlidesScope = { ...root, stores: new Map(), locals: new Map(), elements: new Map(), host: null };
  scopesByRoot.set(root.html, scope);
  return scope;
}

export function currentScope(): SlidesScope {
  const root = mountedSlidesRoot();
  if (!root) throw new Error("The presentation editor isn't mounted.");
  const scope = scopesByRoot.get(root.html);
  if (!scope) throw new Error("The presentation editor has no scope.");
  return scope;
}

export function maybeCurrentScope(): SlidesScope | null {
  const root = mountedSlidesRoot();
  return root ? (scopesByRoot.get(root.html) ?? null) : null;
}

export const ScopeContext = createContext<SlidesScope | null>(null);

export function useScope(): SlidesScope {
  const scope = useContext(ScopeContext);
  if (!scope) throw new Error("A presentation editor part is rendered outside its editor.");
  return scope;
}

export interface Slice<T extends object> {
  readonly key: string;
  of(scope: SlidesScope): StoreApi<T>;
  get(scope: SlidesScope): T;
  set(scope: SlidesScope, patch: Partial<T> | ((state: T) => Partial<T>)): void;
  use<U>(selector: (state: T) => U): U;
}

const keys = new Set<string>();

export function defineSlice<T extends object>(key: string, init: () => T): Slice<T> {
  if (keys.has(key)) throw new Error(`Two slides slices are named ${key}.`);
  keys.add(key);
  const of = (scope: SlidesScope): StoreApi<T> => {
    let store = scope.stores.get(key) as StoreApi<T> | undefined;
    if (!store) {
      store = createStore<T>()(init);
      scope.stores.set(key, store as unknown as StoreApi<object>);
    }
    return store;
  };
  const slice: Slice<T> = {
    key,
    of,
    get: (scope) => of(scope).getState(),
    set: (scope, patch) => of(scope).setState(patch),
    use: (selector) => useSlice(slice, selector),
  };
  return slice;
}

export function useSlice<T extends object, U>(slice: Slice<T>, selector: (state: T) => U): U {
  return useStore(slice.of(useScope()), selector);
}

export const bootSlice = defineSlice("boot", () => ({ booted: false }));

/** Shared reactive UI state for the presentation chrome, kept per open deck. */
export const chromeSlice = defineSlice("chrome", () => ({
  docName: "Misty Slides",
  docState: "",
  statusText: "",
  slideIndicator: "",
  zoomPct: 100,
  notesOpen: true,
  hasDeck: false,
}));

const localKeys = new Set<string>();

export function defineLocal<T extends object>(key: string, init: () => T): (scope: SlidesScope) => T {
  if (localKeys.has(key)) throw new Error(`Two slides locals are named ${key}.`);
  localKeys.add(key);
  return (scope) => {
    let value = scope.locals.get(key) as T | undefined;
    if (!value) {
      value = init();
      scope.locals.set(key, value);
    }
    return value;
  };
}

export function useElementRef<T extends HTMLElement = HTMLElement>(name: string): (element: T | null) => void {
  const scope = useScope();
  return useCallback(
    (element: T | null) => {
      if (element) scope.elements.set(name, element);
      else scope.elements.delete(name);
    },
    [scope, name],
  );
}

export function elementOf<T extends HTMLElement = HTMLElement>(scope: SlidesScope, name: string): T | null {
  return (scope.elements.get(name) as T | undefined) ?? scope.html.querySelector<T>(`#${CSS.escape(name)}`);
}

export function commit(write: () => void): void {
  flushSync(write);
}
