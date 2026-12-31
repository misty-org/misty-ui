// SPDX-License-Identifier: Apache-2.0

import { currentScope, elementOf } from "./scope";

export function installPagesPanelWiring() {
  const scope = currentScope();
  return {
    get pagesPanel() { return elementOf<HTMLElement>(scope, "pagesPanel")!; },
    get pagesClose() { return elementOf<HTMLButtonElement>(scope, "pagesClose")!; },
    get pagesBody() { return elementOf<HTMLElement>(scope, "pagesBody")!; },
  };
}
