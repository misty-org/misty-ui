// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { MouseEvent } from "react";
import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useScope, useSlice } from "../src/scope";
import { ADD_TEXT_LEVELS, addTextCommand, addTextLabel, tocHooks, tocUpdateSlice } from "../src/toc_commands";

/** `editor.html` line 2635: References ▸ Add text, its rows read from the catalogue on every render and the
 *  caret's level checked from `tocUpdateSlice` (`toc_commands.ts`), which writes it as the menu opens. */
export function RefAddTextMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("refAddText");
  const current = useSlice(tocUpdateSlice, (state) => state.addTextCurrent);
  // A row keeps the document's selection, as `onButton` does.
  const press = (event: MouseEvent<HTMLButtonElement>, level: number) => {
    event.preventDefault();
    tocHooks(scope).addText?.(level);
  };
  return (
    <div id="refAddTextMenu" className="context-menu" role="menu" aria-label={t("panelReferences.addText.label")} {...menu}>
      {current === null
        ? null
        : ADD_TEXT_LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              className="menu-item"
              role="menuitemradio"
              aria-checked={level === current}
              data-command={addTextCommand(level)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => press(event, level)}
            >
              {addTextLabel(level)}
            </button>
          ))}
    </div>
  );
}
