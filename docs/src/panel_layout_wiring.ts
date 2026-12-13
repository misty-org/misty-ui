// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, elementOf } from "./scope";

export function installPanelLayoutWiring() {
  const scope = currentScope();
  return {
    get lineNumbersBtn() { return elementOf<HTMLButtonElement>(scope, "lineNumbersBtn")!; },
    get watermarkBtn() { return elementOf<HTMLButtonElement>(scope, "watermarkBtn")!; },
    get layoutSendBackwardBtn() { return elementOf<HTMLButtonElement>(scope, "layoutSendBackwardBtn")!; },
    get layoutGroupBtn() { return elementOf<HTMLButtonElement>(scope, "layoutGroupBtn")!; },
    get layoutUngroupBtn() { return elementOf<HTMLButtonElement>(scope, "layoutUngroupBtn")!; },
    get layoutRotateBtn() { return elementOf<HTMLButtonElement>(scope, "layoutRotateBtn")!; },
    // Layout band (docs/105 UX-010).
    get layoutMarginsBtn() { return elementOf<HTMLButtonElement>(scope, "layoutMarginsBtn")!; },
    get layoutOrientationBtn() { return elementOf<HTMLButtonElement>(scope, "layoutOrientationBtn")!; },
    get layoutSizeBtn() { return elementOf<HTMLButtonElement>(scope, "layoutSizeBtn")!; },
    get layoutColumnsBtn() { return elementOf<HTMLButtonElement>(scope, "layoutColumnsBtn")!; },
    get layoutIndentDecBtn() { return elementOf<HTMLButtonElement>(scope, "layoutIndentDecBtn")!; },
    get layoutIndentIncBtn() { return elementOf<HTMLButtonElement>(scope, "layoutIndentIncBtn")!; },
    get layoutIndentFieldsBtn() { return elementOf<HTMLButtonElement>(scope, "layoutIndentFieldsBtn")!; },
    get layoutSpacingFieldsBtn() { return elementOf<HTMLButtonElement>(scope, "layoutSpacingFieldsBtn")!; },
    get layoutWrapBtn() { return elementOf<HTMLButtonElement>(scope, "layoutWrapBtn")!; },
    get layoutPositionBtn() { return elementOf<HTMLButtonElement>(scope, "layoutPositionBtn")!; },
    get layoutBringForwardBtn() { return elementOf<HTMLButtonElement>(scope, "layoutBringForwardBtn")!; },
  };
}
