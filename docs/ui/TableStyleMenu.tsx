// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef } from "../src/scope";
import { TableStyleChoices } from "./TableStyleChoices";

/** `editor.html` line 2763. Its rows are built by `editor_formatting.ts`, which reaches it as `elementOf(scope, "tableStyleMenu")`. */
export function TableStyleMenu() {
  const { t } = useT();
  return <div ref={useElementRef("tableStyleMenu")} id="tableStyleMenu" className="context-menu table-style-menu" hidden role="menu" aria-label={t("ui.tableStyles.label")}><TableStyleChoices /></div>;
}
