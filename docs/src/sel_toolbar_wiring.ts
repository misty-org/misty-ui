// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, elementOf } from "./scope";

export function installSelToolbarWiring() {
  const scope = currentScope();
  return {
    // Floating selection-toolbar color/highlight pickers: mirror the ribbon swatch
    // menus but anchored to buttons that sit near the selection. Declared up here so
    // the shared reflect helpers can update their swatch bars during early init.
    get selTextColorBtn() { return elementOf<HTMLButtonElement>(scope, "selTextColorBtn")!; },
    get selHighlightBtn() { return elementOf<HTMLButtonElement>(scope, "selHighlightBtn")!; },
    get selTextColorMenu() { return elementOf<HTMLElement>(scope, "selTextColorMenu")!; },
    get selHighlightMenu() { return elementOf<HTMLElement>(scope, "selHighlightMenu")!; },
    get selTextColorBar() { return elementOf<HTMLElement>(scope, "selTextColorBar")!; },
    get selHighlightBar() { return elementOf<HTMLElement>(scope, "selHighlightBar")!; },
    get selComment() { return elementOf<HTMLButtonElement>(scope, "selComment")!; },
  };
}
