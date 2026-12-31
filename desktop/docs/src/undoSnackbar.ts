// SPDX-License-Identifier: Apache-2.0

import { setDocsUi } from "./docsUiStore";
import type { DocsScope } from "./scope";

export function showUndoSnackbar(text: string, onUndo: () => void, scope?: DocsScope): void {
  setDocsUi({ undoSnackbar: { text, onUndo } }, scope);
}

export function withdrawUndoSnackbarOnEdit(_reasonOrScope?: unknown, scope?: DocsScope): void {
  setDocsUi({ undoSnackbar: null }, scope);
}
