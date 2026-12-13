// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { styleAdvancedHooks, styleAdvancedSlice } from "../src/style_advanced";

/** Presses keep the document's selection, as `onButton` does. */
const keep = (event: { preventDefault(): void }) => event.preventDefault();

/** The paragraph panel's Manage paragraph styles section, from `styleAdvancedSlice` (`style_advanced.ts`). */
export function StyleAdvancedSection() {
  const { t } = useT();
  const scope = useScope();
  const hooks = styleAdvancedHooks(scope);
  const state = useSlice(styleAdvancedSlice, (s) => s);
  const targetRef = useElementRef<HTMLSelectElement>("styleAdvancedTarget");
  const press = (run: () => void) => (event: { preventDefault(): void }) => {
    event.preventDefault();
    run();
  };
  return (
    <fieldset className="dialog-group property-section">
      <legend>{t("styleAdvanced.title")}</legend>
      <label className="dialog-field">
        <span>{t("styleAdvanced.target")}</span>
        <select ref={targetRef} id="styleAdvancedTarget" className="dialog-select" value={state.target} disabled={state.disabled} onChange={(event) => hooks.target(event.currentTarget.value)}>
          {state.targets.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="dialog-field">
        <span>{t("styleAdvanced.next")}</span>
        <select id="styleAdvancedNext" className="dialog-select" value={state.next} disabled={state.disabled} onChange={(event) => hooks.next(event.currentTarget.value)}>
          {state.nexts.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <button id="styleAdvancedNextApply" type="button" className="chip-btn" disabled={state.disabled} onMouseDown={keep} onClick={press(() => hooks.applyNext())}>
        {t("styleAdvanced.applyNext")}
      </button>
      {" "}
      <button id="styleAdvancedDelete" type="button" className="chip-btn" disabled={state.disabled} onMouseDown={keep} onClick={press(() => hooks.deleteStyle())}>
        {t("styleAdvanced.delete")}
      </button>
      <button id="styleAdvancedRestore" type="button" className="chip-btn" disabled={state.disabled} onMouseDown={keep} onClick={press(() => hooks.restore())}>
        {t("styleAdvanced.restore")}
      </button>
      <p className="dialog-note">{t("styleAdvanced.notice")}</p>
    </fieldset>
  );
}
