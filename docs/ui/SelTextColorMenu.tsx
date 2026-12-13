// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useElementRef } from "../src/scope";
import { ColorMenuRows } from "./kit/ColorPicker";

/** `editor.html` line 2803: the floating selection toolbar's picker, the popover `selTextColor` (`editor_font_color.ts`). */
export function SelTextColorMenu() {
  const { t } = useT();
  const { ref: popoverRef, ...menu } = usePopoverMenu("selTextColor");
  const own = useElementRef("selTextColorMenu");
  const ref = useCallback((element: HTMLDivElement | null) => {
    popoverRef(element);
    own(element);
  }, [popoverRef, own]);
  return (
    <div ref={ref} id="selTextColorMenu" className="context-menu color-menu" role="dialog" aria-label={t("ui.textColor.label2")} {...menu}>
      <ColorMenuRows menu="selText" />
    </div>
  );
}
