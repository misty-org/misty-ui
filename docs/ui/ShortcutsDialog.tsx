// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { dialogsLocal } from "../src/editor_dialogs";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope } from "../src/scope";
import { ShortcutsReference } from "./ShortcutsReference";

/** `editor.html` line 1673: Help ▸ Keyboard shortcuts, whose sections are `ShortcutsReference`. The File page's
 *  Shortcuts pane borrows the overlay as `shortcutsDialog`. */
export function ShortcutsDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("shortcuts");
  const panel = useElementRef<HTMLDivElement>("shortcutsDialog");
  const overlayRef = overlay.ref;
  const ref = useCallback(
    (element: HTMLDivElement | null) => {
      overlayRef(element);
      panel(element);
    },
    [overlayRef, panel],
  );
  const dismiss = () => dialogsLocal(scope).closeShortcuts();
  return (
    <div id="shortcutsDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="shortcutsTitle" aria-describedby="shortcutsDescription" {...overlay} ref={ref}>
      <section className="dialog-card dialog-card-reference shortcuts-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="shortcutsTitle">{t("shortcutsDialog.keyboardShortcuts")}</h2>
              {" "}
              <p id="shortcutsDescription">{t("shortcutsDialog.everyCommandHasOne")}</p>
            </div>
          </div>
          {" "}
          <button ref={useElementRef("shortcutsClose")} data-shortcuts-dismiss="" id="shortcutsClose" type="button" className="dialog-close" title={t("shortcutsDialog.close.title")} aria-label={t("shortcutsDialog.closeKeyboardShortcuts.label")} onClick={dismiss}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        {" "}
        <div id="shortcutsBody" className="dialog-body shortcuts-body">
          <ShortcutsReference />
        </div>
        {" "}
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button data-shortcuts-dismiss="" id="shortcutsDone" type="button" className="dialog-button dialog-button-primary" onClick={dismiss}>
              {t("shortcutsDialog.closeButton")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
