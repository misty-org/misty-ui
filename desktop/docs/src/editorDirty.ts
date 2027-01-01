// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { CAPTURE_REASON } from "./versionHistory";
import { withdrawUndoSnackbarOnEdit } from "./undoSnackbar";
import { docsHost } from "./docsHost";
import { currentScope } from "./scope";

export interface EditorDirtyEd {
  doc: WasmDocument | null;
  revisionUnreadable: boolean;
  currentRevision: number;
  restoredFromDraft: boolean;
  documentEpoch: number;
  currentName: string;
  reviewMode: string;
  objectPresence: { forget(): void };
  spellChecker: { noteEdited(): void };
  reviewTracking: {
    follow(trackRevisions: boolean | undefined, mode: string, adopt: (mode: string) => unknown): void;
  };
  versionHistory: { capture(reason: string): unknown };
  clearFindParagraphCache(): void;
  setDocumentState(state: string): void;
  noteDraftDirty(): void;
  setReviewMode(mode: string, opts?: { restoreFocus?: boolean }): unknown;
  discardOwnDraft(): unknown;
}

export function createDirtyTracking(ed: EditorDirtyEd) {
  const scope = currentScope();
  const host = docsHost();
  let savedRevision = 0;

  let savedName = "";

  function noteDocumentEdited(revision: number | null | undefined) {
    ed.clearFindParagraphCache();
    ed.objectPresence.forget();
    if (revision === null || revision === undefined) ed.revisionUnreadable = true;
    else ed.currentRevision = revision;
    withdrawUndoSnackbarOnEdit({ unreadable: revision === null || revision === undefined }, scope);
    ed.setDocumentState("edited");
    ed.noteDraftDirty();
    ed.spellChecker.noteEdited();
    host?.changed?.();
    ed.reviewTracking.follow(ed.doc?.trackRevisions, ed.reviewMode, (mode) => ed.setReviewMode(mode, { restoreFocus: false }));
  }

  function resetDirtyTracking(name: string) {
    ed.documentEpoch += 1;
    savedRevision = 0;
    ed.currentRevision = 0;
    savedName = name;
    ed.revisionUnreadable = false;
    ed.restoredFromDraft = false;
    withdrawUndoSnackbarOnEdit({ replaced: true }, scope);
  }

  function markDocumentSaved() {
    savedRevision = ed.currentRevision;
    savedName = ed.currentName;
    ed.revisionUnreadable = false;
    ed.restoredFromDraft = false;
    ed.setDocumentState("downloaded");
    ed.versionHistory.capture(CAPTURE_REASON.SAVE);
    ed.discardOwnDraft();
  }

  function documentIsDirty(): boolean {
    if (!ed.doc) return false;
    if (ed.revisionUnreadable || ed.restoredFromDraft) return true;
    return ed.currentRevision !== savedRevision || ed.currentName !== savedName;
  }

  return { documentIsDirty, markDocumentSaved, noteDocumentEdited, resetDirtyTracking };
}
