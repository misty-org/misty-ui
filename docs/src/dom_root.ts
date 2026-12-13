// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

/** The editor's own page inside the app's: `.od-html` stands in for `<html>`, `.od-root` for `<body>`,
 *  so every lookup and every element the editor adds stays inside the editor that made it. */
export interface DocsRoot {
  html: HTMLElement;
  body: HTMLElement;
  signal: AbortSignal;
}

let current: DocsRoot | null = null;

export function setDocsRoot(root: DocsRoot | null) {
  current = root;
}

export function clearDocsRoot(root: DocsRoot) {
  if (current === root) current = null;
}

/** The editor's root while one is mounted, else null: what `scope.ts` keys the running editor's scope by. */
export const mountedDocsRoot = (): DocsRoot | null => current;

function root(): DocsRoot {
  if (!current) throw new Error("The document editor isn't mounted.");
  return current;
}

/** `document.documentElement`, for the editor. */
export const htmlEl = (): HTMLElement => root().html;

/** `document.body`, for the editor. */
export const bodyEl = (): HTMLElement => root().body;

/** Aborts when the editor unmounts: pass it to every listener added on `window` or `document`. */
export const editorSignal = (): AbortSignal => root().signal;

/** `document.getElementById`, inside the editor. */
export function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return root().html.querySelector<T>(`#${CSS.escape(id)}`);
}

/** `document.querySelector`, inside the editor. */
export function query<T extends Element = HTMLElement>(selector: string): T | null {
  return root().html.querySelector<T>(selector);
}

/** `document.querySelectorAll`, inside the editor. */
export function queryAll<T extends Element = HTMLElement>(selector: string): T[] {
  return Array.from(root().html.querySelectorAll<T>(selector));
}
