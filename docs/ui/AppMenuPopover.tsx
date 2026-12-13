// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { appMenuHooks, appMenuSlice } from "../src/command_menu";
import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { CommandRows } from "./kit/CommandRows";

/** `editor.html` line 374: the compact menu bar's one popover, its rows, `hidden` and name from `command_menu.ts`'s
 *  `createMenuBar`. The element reaches it and `menu_sheet.ts` through `elementOf(scope, "appMenuPopover")`. */
export function AppMenuPopover() {
  const { t } = useT();
  const scope = useScope();
  const ref = useElementRef<HTMLDivElement>("appMenuPopover");
  const open = useSlice(appMenuSlice, (state) => state.open);
  const label = useSlice(appMenuSlice, (state) => state.label);
  return (
    <div
      ref={ref}
      id="appMenuPopover"
      className="app-menu-popover"
      role="menu"
      aria-label={label ?? t("ui.applicationMenu.label")}
      hidden={!open}
      onKeyDown={(event) => appMenuHooks(scope).keydown?.(event.nativeEvent)}
    >
      <CommandRows surface="appMenu" />
    </div>
  );
}
