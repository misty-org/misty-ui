// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useScope, useSlice } from "../src/scope";
import { chooseTableLook, tableToolsSlice } from "../src/table_tools";
import { TableChoiceRows } from "./TableChoiceRows";

/** `editor.html` line 2764: Table style options, from `tableToolsSlice` (`table_tools.ts`). */
export function TableLookMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("tableLook");
  const rows = useSlice(tableToolsSlice, (state) => state.lookRows);
  return (
    <div id="tableLookMenu" className="context-menu" role="menu" aria-label={t("panelTable.styleOptions.label")} {...menu}>
      <TableChoiceRows rows={rows} role="menuitemcheckbox" onChoose={(row) => chooseTableLook(scope, row.value, row.on)} />
    </div>
  );
}
