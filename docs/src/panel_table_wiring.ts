// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, elementOf } from "./scope";

export function installPanelTableWiring() {
  const scope = currentScope();
  const tableBtn = elementOf<HTMLButtonElement>(scope, "tableBtn")!;
  const tableFmtMenu = elementOf<HTMLElement>(scope, "tableMenu")!;
  // The cell-format popover's six controls are looked up where they are PASSED to
  // `bindCellFormatMenu`, their only reader.
  const tableContext = elementOf<HTMLElement>(scope, "tableContext")!;
  const tableRibbon = elementOf<HTMLElement>(scope, "ribbonPanel:table")!;
  // The band's authored tooltips, captured at BOOT before any catalogue exists —
  // the same fallback the Layout and References bands take. Without it, restoring a
  // title after a disabled state could hand back the REASON the control was given
  // (`docs/141` TBL-03), because `authoredTitle` falls back to the live `title`.
  for (const control of tableRibbon.querySelectorAll("button")) control.dataset.enabledTitle = control.title;
  const tablePropertiesBtn = elementOf<HTMLButtonElement>(scope, "tablePropertiesBtn")!;
  const tableStyleBtn = elementOf<HTMLButtonElement>(scope, "tableStyleBtn")!;
  const tableStyleMenu = elementOf<HTMLElement>(scope, "tableStyleMenu")!;
  const mergeCellsBtn = elementOf<HTMLButtonElement>(scope, "mergeCellsBtn")!;
  const splitCellBtn = elementOf<HTMLButtonElement>(scope, "splitCellBtn")!;
  return { tableBtn, tableFmtMenu, tableContext, tableRibbon, tablePropertiesBtn, tableStyleBtn, tableStyleMenu, mergeCellsBtn, splitCellBtn };
}
