// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// Messages between the editor and the app that renders it: an id and its values, both ways.

type Values = Record<string, unknown>;
type Handler = (values: Values) => void;

const handlers = new Map<string, Set<Handler>>();
let local: ((id: string, values: Values) => void) | null = null;

/** Where the app hears the editor's messages. */
export function setLocalHost(fn: ((id: string, values: Values) => void) | null) {
  local = fn;
}

/** Sends the editor a message from the app. */
export function sendToEditor(id: string, values: Values = {}) {
  handlers.get(id)?.forEach((f) => f(values));
}

export function postToHost(id: string, values: Values = {}) {
  local?.(id, values);
}

export function onHost(id: string, fn: Handler): () => void {
  let s = handlers.get(id);
  if (!s) handlers.set(id, (s = new Set()));
  s.add(fn);
  return () => void s!.delete(fn);
}
