// SPDX-License-Identifier: Apache-2.0

import { setDocsUi } from "./docsUiStore";
import { defineSlice, maybeCurrentScope, type DocsScope } from "./scope";

export const footerCountsSlice = defineSlice("footerCounts", () => ({
  pagesShown: false,
  pages: null as string | null,
}));

export function reflectPageIndicator(text: string | null, scope?: DocsScope): void {
  const s = scope ?? maybeCurrentScope();
  if (!s) return;
  footerCountsSlice.set(s, { pagesShown: Boolean(text), pages: text });
  setDocsUi({ pageLabel: text ?? "Page 1 / 1" }, s);
}
