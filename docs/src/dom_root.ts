// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

/** The editor's own page inside the app's: `.misty-docs-html` stands in for `<html>`, `.misty-docs-root` for `<body>`,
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

/** Aborts when the editor unmounts: pass it to every listener added on `window` or `document`. */
export const editorSignal = (): AbortSignal => root().signal;
