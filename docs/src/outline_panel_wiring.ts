// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, elementOf } from "./scope";

export function installOutlinePanelWiring() {
  const scope = currentScope();
  const outlinePanel = elementOf<HTMLElement>(scope, "outlinePanel")!;
  const outlineClose = elementOf<HTMLButtonElement>(scope, "outlineClose")!;
  const outlineBody = elementOf<HTMLElement>(scope, "outlineBody")!;
  return {
    outlinePanel, outlineClose, outlineBody,
  };
}
