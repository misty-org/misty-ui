// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { contentControlsLocal, insertControlsMenuSlice } from "../src/content_controls";
import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useScope, useSlice } from "../src/scope";

const ROWS = [
  { command: "controls.insert.richText", label: "controls.kind.richText" },
  { command: "controls.insert.plainText", label: "controls.kind.plainText" },
  { command: "controls.insert.picture", label: "controls.kind.picture" },
  { command: "controls.insert.checkbox", label: "controls.kind.checkbox" },
  { command: "controls.insert.comboBox", label: "controls.kind.comboBox" },
  { command: "controls.insert.dropDownList", label: "controls.kind.dropDownList" },
  { command: "controls.insert.date", label: "controls.kind.date" },
  null,
  { command: "controls.fill", label: "controls.fillCommand" },
  { command: "controls.properties", label: "controls.propertiesCommand" },
  { command: "controls.remove", label: "controls.removeCommand" },
  null,
  { command: "review.protectForm", label: "forms.protectCommand" },
  { command: "forms.roles", label: "formRoles.command" },
] as const;

/** `editor.html` line 2639: the Insert band's Content controls dropdown, its rows' state from
 *  `insertControlsMenuSlice` (`content_controls.ts`). */
export function InsertControlsMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("insertControls");
  const rows = useSlice(insertControlsMenuSlice, (state) => state.rows);
  return (
    <div id="insertControlsMenu" className="context-menu" role="menu" aria-label={t("panelInsert.contentControls.label")} {...menu}>
      {ROWS.map((row, index) =>
          row === null ? (
            <div key={index} className="menu-divider" />
          ) : (
            <button
              key={index}
              type="button"
              role="menuitem"
              className="menu-item"
              data-command={row.command}
              disabled={rows[row.command]?.disabled}
              title={rows[row.command]?.title}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.preventDefault();
                contentControlsLocal(scope).handlers?.menuAction(row.command);
              }}
            >
              {t(row.label)}
            </button>
          ),
      )}
    </div>
  );
}
