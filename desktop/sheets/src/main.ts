// SPDX-License-Identifier: Apache-2.0

import { setSheetsRoot, type SheetsRoot } from "./domRoot";
import { setSheetsHost, type SheetsHost } from "./sheetsHost";
import { bootSlice, type SheetsScope } from "./scope";
import { setSheetsUi } from "./sheetsUiStore";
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
      const msg = String((err as { message?: unknown } | null)?.message ?? err);
      if (!root.signal.aborted) setSheetsUi({ statusText: `Engine failed: ${msg}`, statusKind: "error" }, scope);
    });
  return () => {
    bootSlice.set(scope, { booted: false });
    stopCoreEditor();
    scope.host = null;
    setSheetsHost(null);
    setSheetsRoot(null);
  };
}
