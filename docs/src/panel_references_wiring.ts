// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, elementOf } from "./scope";

export function installPanelReferencesWiring() {
  const scope = currentScope();
  return {
    // References band (the IA half of OO-001/OO-005).
    get refTocBtn() { return elementOf<HTMLButtonElement>(scope, "refTocBtn")!; },
    get refGoToHeadingBtn() { return elementOf<HTMLButtonElement>(scope, "refGoToHeadingBtn")!; },
    get refBookmarkBtn() { return elementOf<HTMLButtonElement>(scope, "refBookmarkBtn")!; },
    get refCaptionBtn() { return elementOf<HTMLButtonElement>(scope, "refCaptionBtn")!; },
    get refCrossRefBtn() { return elementOf<HTMLButtonElement>(scope, "refCrossRefBtn")!; },
    get refFootnoteBtn() { return elementOf<HTMLButtonElement>(scope, "refFootnoteBtn")!; },
    get refEndnoteBtn() { return elementOf<HTMLButtonElement>(scope, "refEndnoteBtn")!; },
    get refFieldBtn() { return elementOf<HTMLButtonElement>(scope, "refFieldBtn")!; },
    get refUpdateCaptionsBtn() { return elementOf<HTMLButtonElement>(scope, "refUpdateCaptionsBtn")!; },
    get refUpdateFieldsBtn() { return elementOf<HTMLButtonElement>(scope, "refUpdateFieldsBtn")!; },
  };
}
