// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { createContext, useCallback, useContext } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import type { EditorContext } from "./main";
import { mountedDocsRoot } from "./dom_root";

/** One open document's editor: its state, its page and its controller. Two documents open at once have two scopes
 *  and share nothing. */
export interface DocsScope {
  readonly html: HTMLElement;
  readonly body: HTMLElement;
  readonly signal: AbortSignal;
  readonly stores: Map<string, StoreApi<object>>;
  readonly locals: Map<string, object>;
  readonly elements: Map<string, HTMLElement>;
  ed: EditorContext | null;
}

const scopesByRoot = new WeakMap<HTMLElement, DocsScope>();

export function createScope(root: { html: HTMLElement; body: HTMLElement; signal: AbortSignal }): DocsScope {
  const scope: DocsScope = { ...root, stores: new Map(), locals: new Map(), elements: new Map(), ed: null };
  scopesByRoot.set(root.html, scope);
  return scope;
}

/** The scope of the editor that is running now: what `htmlEl()` is to the page, this is to its state. For module
 *  code that holds neither `ed` nor a scope; code that holds `ed` uses `ed.scope`. Only while an editor is mounted. */
export function currentScope(): DocsScope {
  const root = mountedDocsRoot();
  if (!root) throw new Error("The document editor isn't mounted.");
  const scope = scopesByRoot.get(root.html);
  if (!scope) throw new Error("The document editor has no scope.");
  return scope;
}

/** `currentScope()`, or null when no editor is mounted (a module exercised on its own). */
export function maybeCurrentScope(): DocsScope | null {
  const root = mountedDocsRoot();
  return root ? (scopesByRoot.get(root.html) ?? null) : null;
}

export const ScopeContext = createContext<DocsScope | null>(null);

export function useScope(): DocsScope {
  const scope = useContext(ScopeContext);
  if (!scope) throw new Error("A document editor part is rendered outside its editor.");
  return scope;
}

/** The editor's controller once it has booted, null before. */
export function useEd(): EditorContext | null {
  const scope = useScope();
  return useSlice(bootSlice, (state) => state.booted) ? scope.ed : null;
}

/** One part of an editor's state, kept per open document in its own Zustand store. A module defines its slice at
 *  the top level; components read it with `slice.use(selector)`, and code holding the scope (or `ed.scope`) reads and
 *  writes it with `slice.get(scope)` and `slice.set(scope, patch)`. */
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

/** Per-document bookkeeping that nothing renders (a modal's stack, the listeners a manager has installed, where
 *  focus goes back to): one object per scope, made on first use and mutated in place. Anything a component shows
 *  belongs in a slice instead. */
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

/** A ref callback that hands a rendered element to module code under `name`: the component renders
 *  `<button ref={useElementRef("wordCountDone")}>`, the module reads it with `elementOf(scope, "wordCountDone")`.
 *  For the imperative work the port allows (focus, measuring, positioning), never to write what JSX renders. */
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

/** The element a component handed over with `useElementRef(name)`, or null while it isn't mounted. */
export function elementOf<T extends HTMLElement = HTMLElement>(scope: DocsScope, name: string): T | null {
  return (scope.elements.get(name) as T | undefined) ?? null;
}

/** Runs `write` (slice updates) and has React render what it changed before returning, so the code after it can
 *  measure or focus what was just rendered (a menu's rows, before it is placed). Only from an event handler or a
 *  listener: never during a render or inside an effect, where React can't render synchronously. */
export function commit(write: () => void): void {
  flushSync(write);
}
