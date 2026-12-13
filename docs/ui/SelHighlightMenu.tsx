// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useElementRef } from "../src/scope";
import { ColorMenuRows } from "./kit/ColorPicker";

/** `editor.html` line 2804: the floating selection toolbar's picker, the popover `selHighlight` (`editor_font_color.ts`). */
export function SelHighlightMenu() {
  const { t } = useT();
  const { ref: popoverRef, ...menu } = usePopoverMenu("selHighlight");
  const own = useElementRef("selHighlightMenu");
  const ref = useCallback((element: HTMLDivElement | null) => {
    popoverRef(element);
    own(element);
  }, [popoverRef, own]);
  return (
    <div ref={ref} id="selHighlightMenu" className="context-menu color-menu" role="dialog" aria-label={t("ui.highlightColor.label2")} {...menu}>
      <ColorMenuRows menu="selHighlight" />
    </div>
  );
}
