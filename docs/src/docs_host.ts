// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, defineLocal, type DocsScope } from "./scope";

/** The app the editor runs inside: it hands the document in, keeps what is saved and hears about edits, in place of
 *  the file picker, the download and the startup URL. */
export interface DocsHost {
  document?: { bytes: Uint8Array; name: string } | null;
  save?(file: { bytes: Uint8Array; name: string; mimeType: string; format: string }): void | Promise<void>;
  changed?(): void;
  bindSave?(save: () => void): void;
  bindRemoteBytes?(apply: (bytes: Uint8Array) => void | Promise<void>): void;
}

const hostLocal = defineLocal("docsHost", () => ({ current: null as DocsHost | null }));

export function setDocsHost(host: DocsHost | null, scope: DocsScope = currentScope()) {
  hostLocal(scope).current = host;
}

export function clearDocsHost(host: DocsHost | null, scope: DocsScope = currentScope()) {
  const local = hostLocal(scope);
  if (local.current === host) local.current = null;
}

export const docsHost = (scope: DocsScope = currentScope()): DocsHost | null => hostLocal(scope).current;
