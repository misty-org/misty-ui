// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { RotateMenuRows } from "./ObjectArrangeRows";

/** `editor.html` line 2796. Its rows are drawn by `object_arrange_chrome.ts`'s `renderRotateMenu`, given it by
 *  `editor_shape_chrome.ts` as `elementOf(scope, "objectRotateMenu")`. */
export function ObjectRotateMenu() {
  const { t } = useT();
  return (
    <div ref={useElementRef("objectRotateMenu")} id="objectRotateMenu" className="context-menu" hidden role="menu" aria-label={t("ui.objectRotate.label")}>
      <RotateMenuRows />
    </div>
  );
}
