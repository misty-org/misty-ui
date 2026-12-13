// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { ColorMenuRows } from "./kit/ColorPicker";

/** `editor.html` line 2781. Its rows are built by `editor_font_color.ts`, which reaches it as `elementOf(scope, "highlightMenu")`. */
export function HighlightMenu() {
  const { t } = useT();
  return (
    <div ref={useElementRef("highlightMenu")} id="highlightMenu" className="context-menu color-menu" hidden role="dialog" aria-label={t("ui.highlightColor.label")}>
      <ColorMenuRows menu="highlight" />
    </div>
  );
}
