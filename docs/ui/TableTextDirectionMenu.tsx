// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useScope, useSlice } from "../src/scope";
import { chooseTableTextDirection, tableToolsSlice } from "../src/table_tools";
import { TableChoiceRows } from "./TableChoiceRows";

/** `editor.html` line 2765: cell text direction, from `tableToolsSlice` (`table_tools.ts`). */
export function TableTextDirectionMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("tableTextDirection");
  const rows = useSlice(tableToolsSlice, (state) => state.directionRows);
  return (
    <div id="tableTextDirectionMenu" className="context-menu" role="menu" aria-label={t("panelTable.textDirection.label")} {...menu}>
      <TableChoiceRows rows={rows} role="menuitemradio" onChoose={(row) => chooseTableTextDirection(scope, row.value)} />
    </div>
  );
}
