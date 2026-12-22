// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Content controls, Protect form and form roles (`docs/109` RM-34), wired to
// the editor context `ed` (docs/177). The surfaces are `content_controls.mjs`
// and `form_roles.mjs`; this module only hands them the editor's seams.
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { createContentControls } from "./content_controls";
import { createFormRoles } from "./form_roles";
import { elementOf, type DocsScope } from "./scope";

type FormRolesIo = Parameters<typeof createFormRoles>[0];
type ContentControlsIo = Parameters<typeof createContentControls>[0];

export interface FormsPosition {
  node: string;
  offset: number;
}

export interface FormsSelection {
  anchor: FormsPosition;
  focus: FormsPosition;
}

export interface FormsContext {
  readonly scope: DocsScope;
  readonly doc: WasmDocument | null;
  selection: FormsSelection | null;
  readonly currentName: string;
  readonly currentRevision: number;
  readonly pagesEl: HTMLElement;
  documentProtection: { open(): unknown };
  SESSION: { refusalFor(command: string): ReturnType<FormRolesIo["participantRefusal"]> };
  drawSelection(): void;
  scrollCaretIntoView(): void;
  updateToolbar(): void;
  focusEditorSurface(): void;
  runEdit: FormRolesIo["runEdit"] & ContentControlsIo["runEdit"];
  setStatus(text: string, kind?: string): void;
}

/** Installs the forms domain on `ed` and returns what the rest of the editor
 *  calls. Runs once, from `main.js`. */
export function createForms(ed: FormsContext) {
  /** Puts a collapsed caret at `node`/`offset` and shows it — Go to, and the
   *  press that opens a chooser. */
  const select = (node: string, start: number, end: number = start) => {
    ed.selection = { anchor: { node, offset: start }, focus: { node, offset: end } };
    ed.drawSelection();
    ed.scrollCaretIntoView();
    ed.updateToolbar();
    ed.focusEditorSurface();
  };
  let contentControls: ReturnType<typeof createContentControls> | null = null;
  const formRoles = createFormRoles({
    getDoc: () => ed.doc,
    fileName: () => ed.currentName,
    runEdit: (thunk, options) => ed.runEdit(thunk, options),
    openRestrictEditing: () => ed.documentProtection.open(),
    select,
    setStatus: (text, kind) => ed.setStatus(text, kind),
    participantRefusal: () => ed.SESSION.refusalFor("review.protectForm"),
    changed: () => {
      contentControls?.forget();
      ed.updateToolbar();
    },
    fallbackFocus: () => elementOf(ed.scope, "popover:insertControls:button") ?? ed.pagesEl,
    kindLabel: (kind) => contentControls?.kindLabel({ kind }) ?? kind,
  });
  contentControls = createContentControls({
    getDoc: () => ed.doc,
    getSelection: () => ed.selection,
    select,
    runEdit: (thunk, options) => ed.runEdit(thunk, options),
    revision: () => ed.currentRevision,
    setStatus: (text, kind) => ed.setStatus(text, kind),
    roles: () => formRoles.roles(),
    protectForm: () => void formRoles.protectForm(),
    openRoles: () => formRoles.open(),
    fallbackFocus: () => elementOf(ed.scope, "popover:insertControls:button") ?? ed.pagesEl,
  });
  return { contentControls, formRoles };
}
