// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRef, type KeyboardEvent } from "react";
import { crossReferenceActions, crossReferenceSlice } from "../src/cross_reference_dialog";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** `editor.html` line 4084: References ▸ Cross-reference, from `crossReferenceSlice` (`cross_reference_dialog.ts`). */
export function CrossRefDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("crossReference");
  const typeRef = useElementRef<HTMLSelectElement>("crossRefType");
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const state = useSlice(crossReferenceSlice, (s) => s);
  const act = () => crossReferenceActions(scope);
  const targets = state.targets ?? [];
  const onListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const buttons = rows.current.slice(0, targets.length);
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "Enter" && at !== -1) {
      event.preventDefault();
      act().select(targets[at].node);
      act().insert();
      return;
    }
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step || at === -1) return;
    event.preventDefault();
    const index = Math.min(buttons.length - 1, Math.max(0, at + step));
    const next = buttons[index];
    next?.focus();
    if (next) act().select(targets[index].node);
  };
  return (
    <div id="crossRefDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="crossRefTitle" aria-describedby="crossRefDescription" {...overlay}>
      <section className="dialog-card crossref-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="crossRefTitle">{t("panelReferences.crossReference.label")}</h2>
              <p id="crossRefDescription">{t("crossRefDialog.pointSomethingElse")}</p>
            </div>
          </div>
          <button id="crossRefClose" type="button" className="dialog-close" title={t("fieldDialog.close.title")} aria-label={t("crossRefDialog.closeCrossReference.label")} onClick={() => act().close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body crossref-body">
          <div className="caption-pair">
            <label className="dialog-field">
              {t("crossRefDialog.referenceType")}
              <select ref={typeRef} id="crossRefType" className="dialog-select" value={state.type} onChange={(event) => act().type(event.currentTarget.value)}>
                {state.types.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="dialog-field">
              {t("crossRefDialog.insertReferenceTo")}
              <select id="crossRefTo" className="dialog-select" value={state.referenceTo} onChange={(event) => act().referenceTo(event.currentTarget.value)}>
                {state.referenceTos.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="dialog-check">
            <input id="crossRefHyperlink" type="checkbox" checked={state.hyperlink} onChange={(event) => crossReferenceSlice.set(scope, { hyperlink: event.currentTarget.checked })} />
            <span>{t("crossRefDialog.insertAsHyperlink")}</span>
          </label>
          <label className="dialog-check" id="crossRefAboveBelowRow" title={state.aboveBelowTitle ?? undefined}>
            <input id="crossRefAboveBelow" type="checkbox" disabled={state.aboveBelowDisabled} checked={state.aboveBelow} onChange={(event) => crossReferenceSlice.set(scope, { aboveBelow: event.currentTarget.checked })} />
            <span>{t("crossRefDialog.includeAboveBelow")}</span>
          </label>
          <div className="crossref-targets">
            <span id="crossRefWhich" className="bookmark-list-head">
              {state.which}
            </span>
            <ul
              id="crossRefList"
              className="bookmark-list crossref-list"
              role="listbox"
              aria-labelledby="crossRefWhich"
              hidden={state.targets !== null && targets.length === 0}
              onKeyDown={onListKeyDown}
            >
              {targets.map((target, index) => (
                <li key={target.node} className="bookmark-row">
                  <button
                    ref={(element) => {
                      rows.current[index] = element;
                    }}
                    type="button"
                    className={`bookmark-goto crossref-target${state.active === target.node ? " is-active" : ""}`}
                    data-node={target.node}
                    role="option"
                    aria-selected={target.node === state.selected}
                    onClick={() => act().select(target.node)}
                    // Double-click inserts, as ONLYOFFICE's list does (`item:dblclick` at `:177`).
                    onDoubleClick={() => act().insert()}
                  >
                    {target.text}
                  </button>
                </li>
              ))}
            </ul>
            <p id="crossRefEmpty" className="bookmark-empty" hidden={state.targets === null || targets.length > 0}>
              {t("crossRefDialog.nothingOfThisType")}
            </p>
          </div>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="crossRefDone" type="button" className="dialog-button" onClick={() => act().close()}>
              {t(state.doneKey)}
            </button>
            <button id="crossRefInsert" type="button" className="dialog-button dialog-button-primary" disabled={!state.selected} onClick={() => act().insert()}>
              {t("appMenuBar.insert")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
