// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";

/** `editor.html` line 1616: the ribbon's "⋯" menu. The groups that don't fit are moved into it, and it is shown and
 *  placed, by the overflow pass (`editor_ribbon.ts`), which reaches it as `elementOf(scope, "ribbonOverflowMenu")`. */
export function RibbonOverflowMenu() {
  const { t } = useT();
  const ref = useElementRef<HTMLDivElement>("ribbonOverflowMenu");
  return <div ref={ref} id="ribbonOverflowMenu" className="ribbon-overflow-menu" role="dialog" aria-label={t("ui.moreRibbonCommands.label")} hidden />;
}
