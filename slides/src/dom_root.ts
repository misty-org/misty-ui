// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

/** The editor's own page inside the app's: `.misty-slides-html` stands in for `<html>`, `.misty-slides-root` for `<body>`,
 *  so every lookup and every element the editor adds stays inside the editor that made it. */
export interface SlidesRoot {
  html: HTMLElement;
  body: HTMLElement;
  signal: AbortSignal;
}

let current: SlidesRoot | null = null;

export function setSlidesRoot(root: SlidesRoot | null) {
  current = root;
}

function root(): SlidesRoot {
  if (!current) throw new Error("The presentation editor isn't mounted.");
  return current;
}

export function hasSlidesRoot(): boolean {
  return current !== null;
}

export function mountedSlidesRoot(): SlidesRoot | null {
  return current;
}

/** `document.documentElement`, for the editor. */
export const htmlEl = (): HTMLElement => root().html;

/** `document.body`, for the editor. */
export const bodyEl = (): HTMLElement => root().body;

/** Aborts when the editor unmounts: pass it to every listener added on `window` or `document`. */
export const editorSignal = (): AbortSignal => root().signal;

/** `document.querySelector`, inside the editor. */
export function query<T extends Element = HTMLElement>(selector: string): T | null {
  return root().html.querySelector<T>(selector);
}

/** `document.querySelectorAll`, inside the editor. */
export function queryAll<T extends Element = HTMLElement>(selector: string): T[] {
  return Array.from(root().html.querySelectorAll<T>(selector));
}
