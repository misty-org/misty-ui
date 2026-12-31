// SPDX-License-Identifier: Apache-2.0

import { createContext, useContext } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { EditorContext } from "./main";
import { mountedDocsRoot } from "./domRoot";

/** Direct refs to the imperative document surface elements only (canvas pages host,
 *  viewport scroller, rulers, file pickers, a11y mirror). No UI chrome controls live here. */
export interface DocsSurfaceRefs {
  workarea: HTMLDivElement | null;
  viewport: HTMLElement | null;
  pages: HTMLDivElement | null;
  ruler: HTMLDivElement | null;
  rulerTrack: HTMLDivElement | null;
  runningMarker: HTMLDivElement | null;
  fileInput: HTMLInputElement | null;
  insertFromFileInput: HTMLInputElement | null;
  a11yDocument: HTMLDivElement | null;
}

/** One open document's editor: its state, its page and its controller. Two documents open at once have two scopes
 *  and share nothing. */
export interface DocsScope {
  readonly html: HTMLElement;
  readonly body: HTMLElement;
  readonly signal: AbortSignal;
  readonly stores: Map<string, StoreApi<object>>;
  readonly locals: Map<string, object>;
  readonly surface: DocsSurfaceRefs;
  ed: EditorContext | null;
}

const scopesByRoot = new WeakMap<HTMLElement, DocsScope>();

export function createScope(root: { html: HTMLElement; body: HTMLElement; signal: AbortSignal }): DocsScope {
  const scope: DocsScope = {
    ...root,
    stores: new Map(),
    locals: new Map(),
    surface: {
      workarea: null,
      viewport: null,
      pages: null,
      ruler: null,
      rulerTrack: null,
      runningMarker: null,
      fileInput: null,
      insertFromFileInput: null,
      a11yDocument: null,
    },
    ed: null,
  };
  scopesByRoot.set(root.html, scope);
  return scope;
}

export function currentScope(): DocsScope {
  const root = mountedDocsRoot();
  if (!root) throw new Error("The document editor isn't mounted.");
  const scope = scopesByRoot.get(root.html);
  if (!scope) throw new Error("The document editor has no scope.");
  return scope;
}

export function maybeCurrentScope(): DocsScope | null {
  const root = mountedDocsRoot();
  return root ? (scopesByRoot.get(root.html) ?? null) : null;
}

export function surfaceOf(scope: DocsScope = currentScope()): DocsSurfaceRefs {
  return scope.surface;
}

export const ScopeContext = createContext<DocsScope | null>(null);

export function useScope(): DocsScope {
  const scope = useContext(ScopeContext);
  if (!scope) throw new Error("A document editor part is rendered outside its editor.");
  return scope;
}

export function useEd(): EditorContext | null {
  const scope = useScope();
  return useSlice(bootSlice, (state) => state.booted) ? scope.ed : null;
}

export interface Slice<T extends object> {
  readonly key: string;
  of(scope: DocsScope): StoreApi<T>;
  get(scope: DocsScope): T;
  set(scope: DocsScope, patch: Partial<T> | ((state: T) => Partial<T>)): void;
  use<U>(selector: (state: T) => U): U;
}

const keys = new Set<string>();

export function defineSlice<T extends object>(key: string, init: () => T): Slice<T> {
  if (keys.has(key)) throw new Error(`Two editor slices are named ${key}.`);
  keys.add(key);
  const of = (scope: DocsScope): StoreApi<T> => {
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

const localKeys = new Set<string>();

export function defineLocal<T extends object>(key: string, init: () => T): (scope: DocsScope) => T {
  if (localKeys.has(key)) throw new Error(`Two editor locals are named ${key}.`);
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

export function commit(write: () => void): void {
  flushSync(write);
}
