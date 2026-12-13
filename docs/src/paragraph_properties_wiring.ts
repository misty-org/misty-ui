// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, defineSlice, elementOf } from "./scope";

export const paraPanelStylesSlice = defineSlice("paraPanelStyles", () => ({
  options: [] as readonly [string, string][],
}));

export function installParagraphPropertiesWiring() {
  const scope = currentScope();
  const mounted = <T extends HTMLElement>(name: string): T => elementOf<T>(scope, name)!;
  return {
    get paragraphPropertiesPanel() { return mounted<HTMLElement>("paragraphPropertiesPanel"); },
    get paragraphPropertiesContext() { return mounted<HTMLElement>("paragraphPropertiesContext"); },
    get paraPanelStyle() { return mounted<HTMLSelectElement>("paraPanelStyle"); },
    get paraPanelAlign() { return mounted<HTMLElement>("paraPanelAlign"); },
    get paraLineSpacing() { return mounted<HTMLSelectElement>("paraLineSpacing"); },
    get paraSpaceBefore() { return mounted<HTMLInputElement>("paraSpaceBefore"); },
    get paraSpaceAfter() { return mounted<HTMLInputElement>("paraSpaceAfter"); },
    get paraShade() { return mounted<HTMLInputElement>("paraShade"); },
    get paraShadeNone() { return mounted<HTMLButtonElement>("paraShadeNone"); },
    get paraShadeMixed() { return mounted<HTMLElement>("paraShadeMixed"); },
    get paraBordersMixed() { return mounted<HTMLElement>("paraBordersMixed"); },
    get pgKeepNext() { return mounted<HTMLInputElement>("pgKeepNext"); },
    get pgKeepLines() { return mounted<HTMLInputElement>("pgKeepLines"); },
    get pgBreakBefore() { return mounted<HTMLInputElement>("pgBreakBefore"); },
    get indentLeftInput() { return mounted<HTMLInputElement>("indentLeft"); },
    get indentRightInput() { return mounted<HTMLInputElement>("indentRight"); },
    get indentSpecialSel() { return mounted<HTMLSelectElement>("indentSpecial"); },
    get indentSpecialByInput() { return mounted<HTMLInputElement>("indentSpecialBy"); },
  };
}
