// SPDX-License-Identifier: Apache-2.0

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

export const htmlEl = (): HTMLElement => root().html;

export const bodyEl = (): HTMLElement => root().body;

export const editorSignal = (): AbortSignal => root().signal;
