// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { editorSignal } from "./dom_root";
import { currentScope, elementOf } from "./scope";
import { releaseSettingsPanel } from "./file_pane";

export interface PanelFileEd {
  selectRibbonTab(name: string | undefined): void;
  focusEditorSurface(): void;
}

export function installPanelFileWiring(ed: PanelFileEd) {
  // Declared with the other chrome elements rather than beside `renderFilePage`:
  // `selectRibbonTab` reaches for it, and a `const` in the temporal dead zone
  // would throw on the first tab switch of the boot sweep.
  const scope = currentScope();
  const signal = editorSignal();
  const filePageBody = elementOf<HTMLElement>(scope, "filePageBody");

  /** Leaves the File page for the document. Both Escape and the explicit Back
   *  button land here: a full-window route whose only exit is another tab is a
   *  trap, and ONLYOFFICE's own page carries a "Back to Document" item. */
  function closeFilePage() {
    if (!scope.body.classList.contains("file-page-open")) return false;
    // The settings form lives in the pane while the page is open; it has to go
    // back before the page does, or the document is left with its only settings
    // form inside a hidden panel.
    releaseSettingsPanel(scope);
    ed.selectRibbonTab("home");
    ed.focusEditorSurface();
    return true;
  }

  function installEscape() {
    // Capture, so Escape leaves the page before any of the editor's own Escape
    // handlers see the key. Without capture the first handler to claim the event
    // would decide, and which one that is depends on binding order — the
    // light-dismiss contract this repo already enforces for dialogs.
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (closeFilePage()) event.stopPropagation();
    }, { capture: true, signal });
  }

  return { filePageBody, closeFilePage, installEscape };
}
