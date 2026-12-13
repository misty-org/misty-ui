// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { findActions, findSlice, type FindOption } from "../src/editor_find";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** `editor.html` line 4338: Find and replace, from `findSlice` (`editor_find.ts`). */
export function FindPanel() {
  const { t } = useT();
  const scope = useScope();
  const actions = findActions(scope);
  const shown = useSlice(findSlice, (s) => s.shown);
  const find = useSlice(findSlice, (s) => s.find);
  const replace = useSlice(findSlice, (s) => s.replace);
  const status = useSlice(findSlice, (s) => s.status);
  const miss = useSlice(findSlice, (s) => s.miss);
  const invalid = useSlice(findSlice, (s) => s.invalid);
  const matchCase = useSlice(findSlice, (s) => s.matchCase);
  const wholeWord = useSlice(findSlice, (s) => s.wholeWord);
  const inSelection = useSlice(findSlice, (s) => s.inSelection);
  const regex = useSlice(findSlice, (s) => s.regex);
  const findRef = useElementRef<HTMLInputElement>("findInput");
  const replaceRef = useElementRef<HTMLInputElement>("replaceInput");
  const option = (name: FindOption) => (e: { currentTarget: HTMLInputElement }) => actions.option?.(name, e.currentTarget.checked);
  return (
    <div id="findPanel" className="find-panel" role="dialog" aria-label={t("ui.findReplace.label")} hidden={!shown}>
      <strong className="find-panel-title sr-only">{t("findPanel.findReplace")}</strong>
      <div className="find-panel-body">
        <div className="find-search-row">
          <input
            ref={findRef}
            id="findInput"
            type="text"
            placeholder={t("findPanel.find.placeholder")}
            autoComplete="off"
            spellCheck="false"
            aria-label={t("findPanel.find.label")}
            aria-describedby="findStatus"
            aria-invalid={invalid ? "true" : undefined}
            value={find}
            onChange={(e) => actions.findInput?.(e.currentTarget.value)}
            onFocus={() => actions.findFocus?.()}
            onKeyDown={(e) => actions.findKeyDown?.(e.nativeEvent)}
          />
          <span id="findStatus" className={miss ? "find-status miss" : "find-status"}>
            {status}
          </span>
          <button id="findPrev" type="button" className="btn icon-only" title={t("findPanel.previousMatchShiftEnter.title")} aria-label={t("findPanel.previousMatch.label")} onClick={() => actions.prev?.()}>
            <span className="ms" aria-hidden="true">
              keyboard_arrow_up
            </span>
          </button>
          <button id="findNext" type="button" className="btn icon-only" title={t("findPanel.nextMatchEnter.title")} aria-label={t("findPanel.nextMatch.label")} onClick={() => actions.next?.()}>
            <span className="ms" aria-hidden="true">
              keyboard_arrow_down
            </span>
          </button>
          <button id="findClose" type="button" className="dialog-close" title={t("findPanel.closeEsc.title")} aria-label={t("findPanel.closeFind.label")} onClick={() => actions.close?.()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </div>
        <div className="find-options" role="group" aria-label={t("findPanel.findOptions.label")}>
          <label className="find-option">
            <input id="findCase" type="checkbox" checked={matchCase} onChange={option("matchCase")} />
            {` ${t("findPanel.matchCase")}`}
          </label>
          {" "}
          <label className="find-option">
            <input id="findWholeWord" type="checkbox" checked={wholeWord} onChange={option("wholeWord")} />
            {` ${t("findPanel.wholeWords")}`}
          </label>
          {" "}
          <label className="find-option">
            <input id="findSelection" type="checkbox" checked={inSelection} onChange={option("inSelection")} />
            {` ${t("findPanel.selectionOnly")}`}
          </label>
          {" "}
          <label className="find-option">
            <input id="findRegex" type="checkbox" checked={regex} onChange={option("regex")} />
            {" "}
            <span>{t("findPanel.regex")}</span>
          </label>
        </div>
        <div className="find-replace-row">
          <input
            ref={replaceRef}
            id="replaceInput"
            className="find-replacement"
            type="text"
            placeholder={t("findPanel.replace.placeholder")}
            autoComplete="off"
            spellCheck="false"
            aria-label={t("findPanel.replace.label")}
            value={replace}
            onChange={(e) => actions.replaceInput?.(e.currentTarget.value)}
            onKeyDown={(e) => actions.replaceKeyDown?.(e.nativeEvent)}
          />
          {" "}
          <button id="replaceOne" type="button" className="dialog-button" onClick={() => void actions.replaceOne?.()}>
            {t("findPanel.replace")}
          </button>
          {" "}
          <button id="replaceAll" type="button" className="dialog-button dialog-button-primary" onClick={() => void actions.replaceAll?.()}>
            {t("findPanel.replaceAll")}
          </button>
        </div>
      </div>
    </div>
  );
}
