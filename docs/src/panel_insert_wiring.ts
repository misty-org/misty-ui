// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, elementOf, type DocsScope } from "./scope";

function mounted<T extends HTMLElement>(scope: DocsScope, name: string): T {
  return elementOf<T>(scope, name)!;
}

export function installPanelInsertWiring() {
  const scope = currentScope();
  const button = (id: string) => mounted<HTMLButtonElement>(scope, id);
  return {
    get insertTableBtn() { return button("insertTableBtn"); },
    get insertPictureBtn() { return button("insertPictureBtn"); },
    get insertShapeBtn() { return button("insertShapeBtn"); },
    get insertChartBtn() { return button("insertChartBtn"); },
    get insertTextBoxBtn() { return button("insertTextBoxBtn"); },
    get insertLinkBtn() { return button("insertLinkBtn"); },
    get insertBookmarkBtn() { return button("insertBookmarkBtn"); },
    get insertFieldBtn() { return button("insertFieldBtn"); },
    get insertPageNumberBtn() { return button("insertPageNumberBtn"); },
    get insertDateBtn() { return button("insertDateBtn"); },
    get insertCommentBtn() { return button("insertCommentBtn"); },
    get insertDropCapBtn() { return button("insertDropCapBtn"); },
    get insertHeaderBtn() { return button("insertHeaderBtn"); },
    get insertFooterBtn() { return button("insertFooterBtn"); },
    get insertFirstPageVariantBtn() { return button("insertFirstPageVariantBtn"); },
    get insertEvenOddVariantBtn() { return button("insertEvenOddVariantBtn"); },
    get headerFooterSettingsBtn() { return button("headerFooterSettingsBtn"); },
    get insertSymbolBtn() { return button("insertSymbolBtn"); },
    get insertEmojiBtn() { return button("insertEmojiBtn"); },
    get insertTableMenu() { return mounted<HTMLElement>(scope, "insertTableMenu"); },
  };
}
