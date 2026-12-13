// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useStore as useZustand } from "zustand";
import { createStore as createZustand, type StoreApi } from "zustand/vanilla";

/** One observable value in a Zustand store, for state that lives outside React (editor plugins, Yjs). */
export interface Store<T> {
  get(): T;
  set(v: T | ((prev: T) => T)): void;
  subscribe(fn: () => void): () => void;
  api: StoreApi<{ value: T }>;
}

export function createStore<T>(initial: T): Store<T> {
  const api = createZustand<{ value: T }>()(() => ({ value: initial }));
  return {
    api,
    get: () => api.getState().value,
    set(n) {
      const prev = api.getState().value;
      const next = typeof n === "function" ? (n as (p: T) => T)(prev) : n;
      if (Object.is(next, prev)) return;
      api.setState({ value: next }, true);
    },
    subscribe: (fn) => api.subscribe(() => fn()),
  };
}

export function useStore<T>(s: Store<T>): T {
  return useZustand(s.api, (state) => state.value);
}

// ---------- toasts ----------

export interface ToastMsg {
  id: number;
  icon?: string;
  avatar?: { name: string; color: string };
  text: string;
  action?: { label: string; run: () => void };
}

export const toastStore = createStore<ToastMsg | null>(null);
let toastSeq = 0;
let toastTimer: number | undefined;

/** `ms`: how long it shows (default 3 s, 5 s with an action; a restore's Undo stays 30 s). */
export function toast(text: string, opts: { icon?: string; avatar?: ToastMsg["avatar"]; action?: ToastMsg["action"]; ms?: number } = {}) {
  // A toast with an action (Undo) is not replaced by a passive one: the person would lose the
  // only way to undo. The passive message is dropped while the action toast shows.
  const cur = toastStore.get();
  if (cur?.action && !opts.action) return;
  const id = ++toastSeq;
  const { ms, ...rest } = opts;
  toastStore.set({ id, text, ...rest });
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    if (toastStore.get()?.id === id) toastStore.set(null);
  }, ms ?? (opts.action ? 5000 : 3000));
}
