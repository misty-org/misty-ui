// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { hideUndoSnackbar, pressUndoSnackbar, undoSnackbarSlice } from "../src/undo_snackbar";

/** `editor.html` line 2672: the offer `undo_snackbar.ts` makes, from `undoSnackbarSlice`. */
export function UndoSnackbar() {
  const { t } = useT();
  const scope = useScope();
  const shown = useSlice(undoSnackbarSlice, (state) => state.shown);
  const message = useSlice(undoSnackbarSlice, (state) => state.message);
  return (
    <div
      ref={useElementRef<HTMLDivElement>("undoSnackbar")}
      id="undoSnackbar"
      className="undo-snackbar"
      role="status"
      aria-live="polite"
      hidden={!shown}
      onKeyDown={(event) => {
        if (event.key === "Escape") hideUndoSnackbar(scope);
      }}
    >
      <span id="undoSnackbarText" className="undo-snackbar-text">
        {message}
      </span>
      {" "}
      <button id="undoSnackbarUndo" type="button" className="undo-snackbar-action" onClick={() => pressUndoSnackbar(scope)}>
        {t("undoSnackbar.undoButton")}
      </button>
    </div>
  );
}
