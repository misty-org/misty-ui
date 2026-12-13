// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { KeyboardEvent } from "react";
import { autoCorrectActions, autoCorrectSlice } from "../src/autocorrect_dialog";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

const SWITCHES = [
  { key: "smartQuotes", label: "autoCorrectDialog.smartQuotes" },
  { key: "dashes", label: "autoCorrectDialog.dashes" },
  { key: "hyperlinks", label: "autoCorrectDialog.hyperlinks" },
  { key: "lists", label: "autoCorrectDialog.lists" },
  { key: "capitalise", label: "autoCorrectDialog.capitalise" },
  { key: "capitaliseCells", label: "autoCorrectDialog.capitaliseCells" },
  { key: "autocorrect", label: "autoCorrectDialog.replace" },
] as const;

/** One as-you-type switch. Its `checked` is `autocorrect.ts`'s, which reflects every checkbox of a switch together. */
function AutoCorrectSwitch({ name, label }: { name: string; label: string }) {
  const { t } = useT();
  const ref = useElementRef<HTMLInputElement>(`autocorrectSwitch:${name}`);
  return (
    <label className="dialog-check">
      <input ref={ref} type="checkbox" data-autocorrect-switch={name} defaultChecked />
      <span>{t(label)}</span>
    </label>
  );
}

/** `editor.html` line 1915: Tools ▸ AutoCorrect options, from `autoCorrectSlice` (`autocorrect_dialog.ts`). */
export function AutoCorrectDialog() {
  const { t } = useT();
  const scope = useScope();
  const overlay = useModalOverlay("autoCorrect");
  const state = useSlice(autoCorrectSlice, (s) => s);
  const act = () => autoCorrectActions(scope);
  // Enter in either field adds, as it does in Word's dialog.
  const onEntryKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    act().add();
  };
  return (
    <div id="autoCorrectDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="autoCorrectTitle" aria-describedby="autoCorrectDescription" {...overlay}>
      <section className="dialog-card dialog-card-wide autocorrect-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="autoCorrectTitle">{t("autoCorrectDialog.title")}</h2>
              <p id="autoCorrectDescription">{t("autoCorrectDialog.description")}</p>
            </div>
          </div>
          <button data-autocorrect-dismiss="" id="autoCorrectClose" type="button" className="dialog-close" title={t("autoCorrectDialog.close.title")} aria-label={t("autoCorrectDialog.close.label")} onClick={() => act().done()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body autocorrect-body">
          <fieldset className="autocorrect-group">
            <legend>{t("autoCorrectDialog.asYouType")}</legend>
            {SWITCHES.map((item) => (
              <AutoCorrectSwitch key={item.key} name={item.key} label={item.label} />
            ))}
          </fieldset>
          <div className="autocorrect-language-row">
            <label htmlFor="autoCorrectLanguage">{t("autoCorrectDialog.language")}</label>
            <select id="autoCorrectLanguage" className="dialog-select" value={state.language} onChange={(event) => act().language(event.currentTarget.value)}>
              {state.languages.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button id="autoCorrectReset" type="button" className="dialog-button" disabled={state.resetDisabled} onClick={() => act().reset()}>
              {t("autoCorrectDialog.reset")}
            </button>
          </div>
          <fieldset className="autocorrect-group">
            <legend>{t("autoCorrectDialog.replaceTable")}</legend>
            <div className="autocorrect-entry">
              <label htmlFor="autoCorrectFrom">{t("autoCorrectDialog.from")}</label>
              <input id="autoCorrectFrom" type="text" autoComplete="off" spellCheck="false" maxLength={255} value={state.from} onChange={(event) => act().from(event.currentTarget.value)} onKeyDown={onEntryKey} />
              <label htmlFor="autoCorrectTo">{t("autoCorrectDialog.to")}</label>
              <input id="autoCorrectTo" type="text" autoComplete="off" spellCheck="false" maxLength={255} value={state.to} onChange={(event) => act().to(event.currentTarget.value)} onKeyDown={onEntryKey} />
            </div>
            <select id="autoCorrectList" className="dialog-listbox" size={5} aria-label={t("autoCorrectDialog.entries.label")} value={state.entry} onChange={(event) => act().pickEntry(event.currentTarget.value)}>
              {state.entries.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <div className="dialog-actions">
              <button id="autoCorrectDelete" type="button" className="dialog-button" disabled={!state.entry} onClick={() => act().remove()}>
                {t("autoCorrectDialog.delete")}
              </button>
              <button id="autoCorrectAdd" type="button" className="dialog-button" disabled={!state.from.trim()} onClick={() => act().add()}>
                {t(state.exists ? "autocorrect.replaceEntry" : "autocorrect.addEntry")}
              </button>
            </div>
          </fieldset>
          <fieldset className="autocorrect-group">
            <legend>{t("autoCorrectDialog.exceptions")}</legend>
            <div className="autocorrect-entry">
              <label htmlFor="autoCorrectExceptionInput">{t("autoCorrectDialog.exceptionLabel")}</label>
              <input
                id="autoCorrectExceptionInput"
                type="text"
                autoComplete="off"
                spellCheck="false"
                maxLength={255}
                placeholder={t("autoCorrectDialog.exceptionExample.placeholder")}
                value={state.exceptionInput}
                onChange={(event) => act().exceptionInput(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  act().addException();
                }}
              />
            </div>
            <select id="autoCorrectExceptionList" className="dialog-listbox" size={4} aria-label={t("autoCorrectDialog.exceptionList.label")} value={state.exception} onChange={(event) => act().pickException(event.currentTarget.value)}>
              {state.exceptions.map((word) => (
                <option key={word} value={word}>
                  {word}
                </option>
              ))}
            </select>
            <div className="dialog-actions">
              <button id="autoCorrectExceptionDelete" type="button" className="dialog-button" disabled={!state.exception} onClick={() => act().removeException()}>
                {t("autoCorrectDialog.deleteException")}
              </button>
              <button id="autoCorrectExceptionAdd" type="button" className="dialog-button" disabled={!state.exceptionInput.trim()} onClick={() => act().addException()}>
                {t("autoCorrectDialog.addException")}
              </button>
            </div>
          </fieldset>
          <p id="autoCorrectNote" className="dialog-field-note" role="status" aria-live="polite">
            {state.note}
          </p>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button data-autocorrect-dismiss="" id="autoCorrectDone" type="button" className="dialog-button dialog-button-primary" onClick={() => act().done()}>
              {t("autoCorrectDialog.done")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
