// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { installHeaderModeMenu } from "./header_mode";
import { registerPopover } from "./popover_manager";
import { currentScope, elementOf } from "./scope";

/** The header menu's rows, in order: each is a converted control under `reviewMode:<mode>`, and module code reaches
 *  it by the same name. */
export const REVIEW_MODES = ["editing", "suggesting", "viewing"] as const;

export function installHeaderModeWiring() {
  const scope = currentScope();
  return {
    get reviewModeButtons(): HTMLButtonElement[] {
      const buttons: HTMLButtonElement[] = [];
      for (const mode of REVIEW_MODES) {
        const button = elementOf<HTMLButtonElement>(scope, `reviewMode:${mode}`);
        if (button) buttons.push(button);
      }
      return buttons;
    },
  };
}

export function installHeaderModeMenuWiring(find: (id: string) => HTMLElement | null) {
  const scope = currentScope();
  return installHeaderModeMenu({
    button: find("headerModeBtn"),
    text: find("headerModeText"),
    icon: find("headerModeIcon"),
    menu: elementOf(scope, "headerModeMenu"),
    registerPopover,
  });
}
