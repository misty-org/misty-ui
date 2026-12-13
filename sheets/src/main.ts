// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { setSheetsRoot, type SheetsRoot } from "./dom_root";
import { setSheetsHost, type SheetsHost } from "./sheets_host";
import { bootSlice, type SheetsScope } from "./scope";
import { bootCoreEditor, stopCoreEditor } from "./editor.core";

export interface BootSheetsOptions {
  root: SheetsRoot;
  scope: SheetsScope;
  host: SheetsHost;
}

/** Mount and boot the spreadsheet editor inside `root`, wired to `host`. Returns a teardown callback. */
export function bootEditor({ root, scope, host }: BootSheetsOptions): () => void {
  scope.host = host;
  setSheetsRoot(root);
  setSheetsHost(host);
  void bootCoreEditor(root, host)
    .then(() => {
      if (!root.signal.aborted) bootSlice.set(scope, { booted: true });
    })
    .catch((err: unknown) => {
      console.error("[sheets] boot failed", err);
    });
  return () => {
    bootSlice.set(scope, { booted: false });
    stopCoreEditor();
    scope.host = null;
    setSheetsHost(null);
    setSheetsRoot(null);
  };
}
