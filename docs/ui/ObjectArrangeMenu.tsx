// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { ArrangeMenuRows } from "./ObjectArrangeRows";

/** `editor.html` line 2795. Its rows are drawn by `object_arrange_chrome.ts`'s `renderArrangeMenu`, given it by
 *  `editor_shape_chrome.ts` as `elementOf(scope, "objectArrangeMenu")`. */
export function ObjectArrangeMenu() {
  const { t } = useT();
  return (
    <div ref={useElementRef("objectArrangeMenu")} id="objectArrangeMenu" className="context-menu" hidden role="menu" aria-label={t("ui.objectArrange.label")}>
      <ArrangeMenuRows />
    </div>
  );
}
