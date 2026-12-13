// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRef, type KeyboardEvent } from "react";
import { dialogsLocal } from "../src/editor_dialogs";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope } from "../src/scope";

const FIELDS = [
  { kind: "page", icon: "tag", label: "fieldList.pageNumber", note: "fieldList.currentPageNumberUpdates" },
  { kind: "numpages", icon: "tag", label: "fieldList.numberPages", note: "fieldList.totalPageCountUpdates" },
  { kind: "date", icon: "calendar_today", label: "fieldList.date", note: "fieldList.todaySDate" },
  { kind: "time", icon: "schedule", label: "fieldList.time", note: "fieldList.currentTime" },
  { kind: "filename", icon: "description", label: "fieldList.fileName", note: "fieldList.documentSFileName" },
  { kind: "author", icon: "person", label: "fieldList.author", note: "fieldList.activeAuthor" },
] as const;

/** `editor.html` line 4122: Insert ▸ Field, whose choices run `editor_dialogs.ts`'s `chooseField`. */
export function FieldDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("field");
  const first = useElementRef<HTMLButtonElement>("fieldFirstChoice");
  const choices = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const items = choices.current.filter((item): item is HTMLButtonElement => item !== null);
      const index = items.indexOf(document.activeElement as HTMLButtonElement);
      const dir = event.key === "ArrowDown" ? 1 : -1;
      items[(index + dir + items.length) % items.length]?.focus();
    }
  };
  return (
    <div id="fieldDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="fieldTitle" aria-describedby="fieldDescription" {...overlay} onKeyDown={onKeyDown}>
      <section className="dialog-card field-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="fieldTitle">{t("fieldDialog.insertField")}</h2>
              {" "}
              <p id="fieldDescription">{t("fieldDialog.insertAutoUpdatingField")}</p>
            </div>
          </div>
          {" "}
          <button id="fieldClose" type="button" className="dialog-close" title={t("fieldDialog.close.title")} aria-label={t("fieldDialog.closeInsertField.label")} onClick={() => dialogsLocal(scope).closeField()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        {" "}
        <div className="dialog-body field-body">
          <ul id="fieldList" className="field-list" aria-label={t("fieldDialog.fieldTypes.label")}>
            {FIELDS.map((field, at) => (
              <li key={field.kind}>
                <button
                  ref={(element) => {
                    choices.current[at] = element;
                    if (at === 0) first(element);
                  }}
                  type="button"
                  className="field-choice"
                  data-field-kind={field.kind}
                  onClick={() => dialogsLocal(scope).chooseField(field.kind)}
                >
                  <span className="ms field-choice-icon" aria-hidden="true">
                    {field.icon}
                  </span>
                  <span className="field-choice-text">
                    <span className="field-choice-label">{t(field.label)}</span>
                    <span className="field-choice-note">{t(field.note)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        {" "}
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="fieldCancel" type="button" className="dialog-button" onClick={() => dialogsLocal(scope).closeField()}>
              {t("fieldDialog.cancel")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
