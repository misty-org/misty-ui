// SPDX-License-Identifier: Apache-2.0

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

export const mountedDocsRoot = (): DocsRoot | null => current;

function root(): DocsRoot {
  if (!current) throw new Error("The document editor isn't mounted.");
  return current;
}

export const editorSignal = (): AbortSignal => root().signal;
