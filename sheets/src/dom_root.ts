// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

/** The editor's own page inside the app's: `.misty-sheets-html` stands in for `<html>`, `.misty-sheets-root` for `<body>`,
 *  so every lookup and every element the editor adds stays inside the editor that made it. */
export interface SheetsRoot {
  html: HTMLElement;
  body: HTMLElement;
  signal: AbortSignal;
}

let current: SheetsRoot | null = null;

export function setSheetsRoot(root: SheetsRoot | null) {
  current = root;
}

function root(): SheetsRoot {
  if (!current) throw new Error("The spreadsheet editor isn't mounted.");
  return current;
}

export function hasSheetsRoot(): boolean {
  return current !== null;
}

export function mountedSheetsRoot(): SheetsRoot | null {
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
