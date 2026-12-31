// SPDX-License-Identifier: Apache-2.0

import { setSlidesRoot, type SlidesRoot } from "./domRoot";
import { setSlidesHost, type SlidesHost } from "./slidesHost";
import { bootSlice, type SlidesScope } from "./scope";
import { bootCoreEditor, stopCoreEditor } from "./editor.core";

export interface BootSlidesOptions {
  root: SlidesRoot;
  scope: SlidesScope;
  host: SlidesHost;
}

/** Mount and boot the presentation editor inside `root`, wired to `host`. Returns a teardown callback. */
export function bootEditor({ root, scope, host }: BootSlidesOptions): () => void {
  scope.host = host;
  setSlidesRoot(root);
  setSlidesHost(host);
  void bootCoreEditor(root, host)
    .then(() => {
      if (!root.signal.aborted) bootSlice.set(scope, { booted: true });
    })
    .catch((err: unknown) => {
      console.error("[slides] boot failed", err);
    });
  return () => {
    bootSlice.set(scope, { booted: false });
    stopCoreEditor();
    scope.host = null;
    setSlidesHost(null);
    setSlidesRoot(null);
  };
}
