// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useEffect, useRef, useState } from "react";
import "./styles/editor.css";
import "./styles/ribbon.tokens.css";
import "./styles/ribbon.css";
import type { SlidesHost } from "./src/slides_host";
import { bootEditor } from "./src/main";
import { warmSlidesEngine } from "./src/editor.core";
import { createScope, ScopeContext, type SlidesScope } from "./src/scope";
import { renderRootState } from "./src/root_state";
import { EditorMarkup } from "./ui/EditorMarkup";

export type { SlidesHost } from "./src/slides_host";
export { warmSlidesEngine };

/** The whole presentation editor (misty-slides's), filling its parent, over the deck its host hands in. Mount it with a
 *  `key` per presentation: the host is read once, when it boots. */
export function SlidesEditor({ host }: { host: SlidesHost }) {
  const latest = useRef(host);
  latest.current = host;
  const html = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [scope, setScope] = useState<SlidesScope | null>(null);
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
    <div ref={html} className="misty-slides-html">
      <div ref={body} className="misty-slides-root editor-body">
        {scope ? (
          <ScopeContext.Provider value={scope}>
            <EditorMarkup />
          </ScopeContext.Provider>
        ) : null}
      </div>
    </div>
  );
}
