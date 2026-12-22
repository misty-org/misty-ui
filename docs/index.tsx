// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useEffect, useRef, useState } from "react";
import "./styles/fonts.css";
import "./styles/style.css";
import "./styles/font_advanced.css";
import type { DocsHost } from "./src/docs_host";
import { bootEditor } from "./src/main";
import { createScope, ScopeContext, type DocsScope } from "./src/scope";
import { renderRootState } from "./src/root_state";
import { EditorMarkup } from "./ui/EditorMarkup";
import { ensureDocsWasm } from "./src/wasm_ready";

export type { DocsHost } from "./src/docs_host";

/** Pre-compiles and instantiates the Docs WebAssembly engine in the background. */
export async function warmDocsEngine(): Promise<void> {
  await ensureDocsWasm();
}

/** The whole document editor (misty-docs's), filling its parent, over the document its host hands in. Mount it with a
 *  `key` per document: the host is read once, when it boots. */
export function DocsEditor({ host }: { host: DocsHost }) {
  const latest = useRef(host);
  latest.current = host;
  const html = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [scope, setScope] = useState<DocsScope | null>(null);
  useEffect(() => {
    if (!html.current || !body.current) return undefined;
    const controller = new AbortController();
    const created = createScope({ html: html.current, body: body.current, signal: controller.signal });
    const stopRootState = renderRootState(created);
    setScope(created);
    return () => {
      stopRootState();
      controller.abort();
      setScope(null);
    };
  }, []);
  useEffect(() => {
    if (!scope) return undefined;
    return bootEditor({
      root: { html: scope.html, body: scope.body, signal: scope.signal },
      scope,
      host: {
        document: latest.current.document,
        save: (file) => latest.current.save?.(file),
        changed: () => latest.current.changed?.(),
        bindSave: (save) => latest.current.bindSave?.(save),
        bindRemoteBytes: (apply) => latest.current.bindRemoteBytes?.(apply),
      },
    });
  }, [scope]);
  return (
    <div ref={html} className="misty-docs-html" lang="en" dir="ltr">
      <div ref={body} className="misty-docs-root">
        {scope ? (
          <ScopeContext.Provider value={scope}>
            <EditorMarkup />
          </ScopeContext.Provider>
        ) : null}
      </div>
    </div>
  );
}
