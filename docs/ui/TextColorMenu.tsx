// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { ColorMenuRows } from "./kit/ColorPicker";

/** `editor.html` line 2780. Its rows are built by `editor_font_color.ts`, which reaches it as `elementOf(scope, "textColorMenu")`. */
export function TextColorMenu() {
  const { t } = useT();
  return (
    <div ref={useElementRef("textColorMenu")} id="textColorMenu" className="context-menu color-menu" hidden role="dialog" aria-label={t("ui.textColor.label")}>
      <ColorMenuRows menu="text" />
    </div>
  );
}
