// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { dictionarySlice, viewTextHooks } from "../src/editor_view_text";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** `editor.html` line 1880: Tools ▸ Personal dictionary, from `dictionarySlice` (`editor_view_text.ts`). */
export function DictionaryDialog() {
  const { t } = useT();
  const scope = useScope();
  const hooks = viewTextHooks(scope);
  const overlay = useModalOverlay("dictionary");
  const wordRef = useElementRef<HTMLInputElement>("dictionaryWord");
  const words = useSlice(dictionarySlice, (s) => s.words);
  const status = useSlice(dictionarySlice, (s) => s.status);
  const word = useSlice(dictionarySlice, (s) => s.word);
  return (
    <div id="dictionaryDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="dictionaryTitle" aria-describedby="dictionaryDescription" {...overlay}>
      <section className="dialog-card dialog-card-compact dictionary-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="dictionaryTitle">{t("dictionaryDialog.title")}</h2>
              <p id="dictionaryDescription">{t("dictionaryDialog.descriptionShort")}</p>
            </div>
          </div>
          <button data-dictionary-dismiss="" id="dictionaryClose" type="button" className="dialog-close" title={t("dictionaryDialog.close.title")} aria-label={t("dictionaryDialog.close.label")} onClick={() => hooks.closeDictionary()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body">
          <form
            id="dictionaryAddForm"
            className="dictionary-add"
            onSubmit={(event) => {
              event.preventDefault();
              hooks.addWord();
            }}
          >
            <label className="dialog-field">
              <span>{t("dictionaryDialog.word")}</span>
              <input ref={wordRef} id="dictionaryWord" type="text" autoComplete="off" spellCheck="false" maxLength={64} value={word} onChange={(event) => hooks.wordInput(event.currentTarget.value)} />
            </label>
            <button id="dictionaryAdd" type="submit" className="dialog-button">
              {t("dictionaryDialog.add")}
            </button>
          </form>
          <ul id="dictionaryWords" className="dictionary-words" aria-label={t("dictionaryDialog.list.label")}>
            {words?.map((entry) => (
              <li key={entry} className="dictionary-word">
                <span>{entry}</span>
                <button type="button" className="dialog-button dictionary-remove" aria-label={t("dictionaryDialog.removeWord", { word: entry })} onClick={() => hooks.removeWord(entry)}>
                  {t("dictionaryDialog.remove")}
                </button>
              </li>
            ))}
          </ul>
          <p id="dictionaryEmpty" className="dialog-note" hidden={words === null || words.length > 0}>
            {t("dictionaryDialog.empty")}
          </p>
          <p id="dictionaryStatus" className="dialog-note" role="status">
            {status}
          </p>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="dictionaryClear" type="button" className="dialog-button dialog-button-utility" disabled={words !== null && words.length === 0} onClick={() => hooks.clearDictionary()}>
              {t("dictionaryDialog.clear")}
            </button>
            <button data-dictionary-dismiss="" id="dictionaryDone" type="button" className="dialog-button dialog-button-primary" onClick={() => hooks.closeDictionary()}>
              {t("dictionaryDialog.done")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
