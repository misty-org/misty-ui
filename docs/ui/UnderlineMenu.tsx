// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { UnderlineMenuRows } from "./kit/ColorPicker";

/** `editor.html` line 2782. Its rows are built by `editor_font_color.ts`, which reaches it as `elementOf(scope, "underlineMenu")`. */
export function UnderlineMenu() {
  const { t } = useT();
  return (
    <div ref={useElementRef("underlineMenu")} id="underlineMenu" className="context-menu color-menu underline-menu" hidden role="dialog" aria-label={t("ui.underlineStyleColor.label")}>
      <UnderlineMenuRows />
    </div>
  );
}
