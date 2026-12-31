// SPDX-License-Identifier: Apache-2.0

/** The editor's own page inside the app's: `.misty-sheets-html` stands in for `<html>`, `.misty-sheets-root` for `<body>`,
 *  so every lookup stays inside the editor that made it. */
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

export const htmlEl = (): HTMLElement => root().html;
export const bodyEl = (): HTMLElement => root().body;
export const editorSignal = (): AbortSignal => root().signal;
