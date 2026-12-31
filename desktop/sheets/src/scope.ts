// SPDX-License-Identifier: Apache-2.0

import { createContext, useContext } from "react";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import { mountedSheetsRoot } from "./domRoot";
import type { SheetsHost } from "./sheetsHost";

/** Direct refs to the imperative spreadsheet canvas, inline cell editor, scrollbars, and file picker. */
export interface SheetsSurfaceRefs {
  gridWrap: HTMLDivElement | null;
  grid: HTMLCanvasElement | null;
  gridA11y: HTMLDivElement | null;
  gridLive: HTMLDivElement | null;
  inlineEdit: HTMLTextAreaElement | null;
  vscroll: HTMLDivElement | null;
  vthumb: HTMLDivElement | null;
  hscroll: HTMLDivElement | null;
  hthumb: HTMLDivElement | null;
  formulaInput: HTMLTextAreaElement | null;
  formulaBar: HTMLDivElement | null;
  cellRef: HTMLInputElement | null;
  fileInput: HTMLInputElement | null;
  sheetBar: HTMLDivElement | null;
  sheetTabs: HTMLDivElement | null;
}

/** One open workbook's editor: its state, its page and its host. Two workbooks open at once have two scopes
 *  and share nothing. */
export interface SheetsScope {
  readonly html: HTMLElement;
  readonly body: HTMLElement;
  readonly signal: AbortSignal;
  readonly stores: Map<string, StoreApi<object>>;
  readonly locals: Map<string, object>;
  readonly surface: SheetsSurfaceRefs;
  host: SheetsHost | null;
}

const scopesByRoot = new WeakMap<HTMLElement, SheetsScope>();

export function createScope(root: { html: HTMLElement; body: HTMLElement; signal: AbortSignal }): SheetsScope {
  const scope: SheetsScope = {
    ...root,
    stores: new Map(),
    locals: new Map(),
    surface: {
      gridWrap: null,
      grid: null,
      gridA11y: null,
      gridLive: null,
      inlineEdit: null,
      vscroll: null,
      vthumb: null,
      hscroll: null,
      hthumb: null,
      formulaInput: null,
      formulaBar: null,
      cellRef: null,
      fileInput: null,
      sheetBar: null,
      sheetTabs: null,
    },
    host: null,
  };
  scopesByRoot.set(root.html, scope);
  return scope;
}

export function currentScope(): SheetsScope {
  const root = mountedSheetsRoot();
  if (!root) throw new Error("The spreadsheet editor isn't mounted.");
  const scope = scopesByRoot.get(root.html);
  if (!scope) throw new Error("The spreadsheet editor has no scope.");
  return scope;
}

export function maybeCurrentScope(): SheetsScope | null {
  const root = mountedSheetsRoot();
  return root ? (scopesByRoot.get(root.html) ?? null) : null;
}

export function surfaceOf(scope: SheetsScope = currentScope()): SheetsSurfaceRefs {
  return scope.surface;
}

export const ScopeContext = createContext<SheetsScope | null>(null);

export function useScope(): SheetsScope {
  const scope = useContext(ScopeContext);
  if (!scope) throw new Error("A spreadsheet editor part is rendered outside its editor.");
  return scope;
}

export interface Slice<T extends object> {
  readonly key: string;
  of(scope: SheetsScope): StoreApi<T>;
  get(scope: SheetsScope): T;
  set(scope: SheetsScope, patch: Partial<T> | ((state: T) => Partial<T>)): void;
  use<U>(selector: (state: T) => U): U;
}

const keys = new Set<string>();

export function defineSlice<T extends object>(key: string, init: () => T): Slice<T> {
  if (keys.has(key)) throw new Error(`Two sheets slices are named ${key}.`);
  keys.add(key);
  const of = (scope: SheetsScope): StoreApi<T> => {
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

/** Shared reactive UI state for the spreadsheet chrome, kept per open workbook. */
export const chromeSlice = defineSlice("chrome", () => ({
  docName: "Untitled workbook",
  docState: "Saved",
  cellMode: "Ready",
  statusText: "",
  zoomPct: 100,
  formulaExpanded: false,
  sidePanelOpen: false,
  sidePanelTitle: "Panel",
}));

const localKeys = new Set<string>();

export function defineLocal<T extends object>(key: string, init: () => T): (scope: SheetsScope) => T {
  if (localKeys.has(key)) throw new Error(`Two sheets locals are named ${key}.`);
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
