// SPDX-License-Identifier: Apache-2.0

import { useCallback } from "react";
import { useEd, useScope } from "../src/scope";
import { DocsChrome } from "./DocsChrome";
import { DocsModalHost } from "./DocsModalHost";
import { DocsStatusBar } from "./DocsStatusBar";
import { DocsViewport } from "./DocsViewport";

export function EditorMarkup() {
  const ed = useEd();
  const scope = useScope();

  const fileInputRef = useCallback(
    (el: HTMLInputElement | null) => {
      scope.surface.fileInput = el;
    },
    [scope],
  );
  const imageInputRef = useCallback(
    (el: HTMLInputElement | null) => {
      scope.surface.insertFromFileInput = el;
    },
    [scope],
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[var(--misty-theme-bg)] text-[var(--misty-theme-text)]">
      <input
        ref={fileInputRef}
        type="file"
        accept=".docx,.odt,.rtf,.html,.htm,.md,.txt"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file || !ed) return;
          void file.arrayBuffer().then((buf) => ed.openBytes(new Uint8Array(buf), file.name));
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file || !ed?.doc || !ed?.selection) return;
          void file.arrayBuffer().then(async (buf) => {
            const bytes = new Uint8Array(buf);
            const mime = file.type || "image/png";
            try {
              await ed.runToolbarEdit((a, b, c, d) =>
                (ed.doc as any).insertImage(a, b, c, d, bytes, mime, 3600000, 2700000),
              );
            } catch {
              ed.setStatus("Could not insert image.", "error");
            }
          });
        }}
      />
      <DocsChrome />
      <DocsViewport />
      <DocsStatusBar />
      <DocsModalHost />
    </div>
  );
}
