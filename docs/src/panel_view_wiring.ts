// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, elementOf, type DocsScope } from "./scope";

export interface PanelViewOutlineEd {
  toggleOutline(): unknown;
}

export function installPanelViewWiring(scope: DocsScope = currentScope()) {
  const viewOutlineBtn = elementOf<HTMLButtonElement>(scope, "viewOutlineBtn")!;
  const reviewBtn = elementOf<HTMLButtonElement>(scope, "reviewBtn")!;
  const pageSetupBtn = elementOf<HTMLButtonElement>(scope, "pageSetupBtn");

  function wireOutlineToggle(ed: PanelViewOutlineEd) {
    viewOutlineBtn.addEventListener("click", () => ed.toggleOutline());
  }

  return { viewOutlineBtn, reviewBtn, pageSetupBtn, wireOutlineToggle };
}
