// SPDX-License-Identifier: Apache-2.0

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
