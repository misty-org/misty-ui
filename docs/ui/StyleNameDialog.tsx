// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { namePromptHooks, namePromptSlice, namePromptValue, setNamePromptValue } from "../src/name_dialog";
import { useElementRef, useScope, useSlice } from "../src/scope";

const KEY = "styleNameDialog";

/** `editor.html` line 3455: Home ▸ Styles ▸ Create a style, its name from `namePromptSlice` (`name_dialog.ts`,
 *  opened by `editor_ribbon.ts`). */
export function StyleNameDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay(KEY);
  const input = useElementRef<HTMLInputElement>("styleNameInput");
  const value = useSlice(namePromptSlice, (state) => state.values[KEY] ?? "");
  const finish = (result: string | null) => namePromptHooks(scope).get(KEY)?.(result);
  return (
    <div id="styleNameDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="styleNameTitle" aria-describedby="styleNameDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="styleNameTitle">{t("styleNameDialog.createStyle")}</h2>
              <p id="styleNameDescription">{t("styleNameDialog.descriptionShort")}</p>
            </div>
          </div>
          <button id="styleNameClose" type="button" className="dialog-close" title={t("styleNameDialog.close.title")} aria-label={t("styleNameDialog.closeCreateStyleDialog.label")} onClick={() => finish(null)}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <label className="dialog-field field-wide">
            {t("styleNameDialog.styleName")}
            <input
              ref={input}
              id="styleNameInput"
              type="text"
              maxLength={253}
              autoComplete="off"
              spellCheck="false"
              placeholder={t("styleNameDialog.eGCallout.placeholder")}
              value={value}
              onChange={(event) => setNamePromptValue(scope, KEY, event.currentTarget.value)}
            />
          </label>
          <p id="styleNameNote" className="dialog-field-note">
            {t("styleNameDialog.newStyleBasedCurrent")}
          </p>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="styleNameCancel" type="button" className="dialog-button" onClick={() => finish(null)}>
              {t("styleNameDialog.cancel")}
            </button>
            <button id="styleNameConfirm" type="button" className="dialog-button dialog-button-primary" onClick={() => finish(namePromptValue(scope, KEY).trim())}>
              {t("styleNameDialog.create")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
