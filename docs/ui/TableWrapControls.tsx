// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useEffect, useRef } from "react";
import { useT } from "../src/localize";
import { useScope, useSlice } from "../src/scope";
import { tablePositionLocal, tablePositionSlice } from "../src/table_position_dialog";

const WRAPS = [
  { value: "none", label: "tablePropertiesPanel.wrapNone" },
  { value: "around", label: "tablePropertiesPanel.wrapAround" },
] as const;

/** The Table properties panel's text wrapping (`editor.html` line 4900's `#tableWrap`, `#tablePositionBtn`,
 *  `#tableWrapNote`), from `tablePositionSlice` (`table_position_dialog.ts`). */
export function TableWrapControls() {
  const { t } = useT();
  const scope = useScope();
  const wrap = useSlice(tablePositionSlice, (state) => state.wrap);
  const floatable = useSlice(tablePositionSlice, (state) => state.floatable);
  const checked = useSlice(tablePositionSlice, (state) => state.checked);
  const group = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const element = group.current;
    if (!element) return;
    // The panel commits its OWN fields on change; this group is not among
    // them, and this listener is the only thing that writes it.
    const onChange = (event: Event) => {
      event.stopPropagation();
      if (event.target instanceof HTMLInputElement && event.target.name === "tableWrap") {
        tablePositionSlice.set(scope, { checked: event.target.value });
        void tablePositionLocal(scope).active?.setWrap(event.target.value);
      }
    };
    element.addEventListener("change", onChange);
    return () => element.removeEventListener("change", onChange);
  }, [scope]);
  return (
    <>
      <div ref={group} id="tableWrap" className="dialog-field-grid" role="radiogroup" aria-label={t("tablePropertiesPanel.textWrapping.label")}>
        {WRAPS.map((item) => (
          <label key={item.value} className="dialog-check">
            <input type="radio" name="tableWrap" value={item.value} checked={item.value === checked} disabled={wrap === null || (item.value === "around" && !floatable)} readOnly />
            <span>{t(item.label)}</span>
          </label>
        ))}
      </div>
      {" "}
      <button id="tablePositionBtn" type="button" className="dialog-button" aria-haspopup="dialog" aria-controls="tablePositionDialog" disabled={wrap !== "around"} onClick={() => tablePositionLocal(scope).active?.open()}>
        {t("tablePropertiesPanel.positioning")}
      </button>
      {" "}
      <p id="tableWrapNote" className="dialog-field-note" hidden={wrap === null || floatable}>
        {t("tablePropertiesPanel.wrapNested")}
      </p>
    </>
  );
}
