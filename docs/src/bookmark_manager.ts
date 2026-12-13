// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The bookmark manager dialog.
//
// A Word/Docs-style surface over the engine's `bookmarkEntries` /
// `createBookmark` / `renameBookmark` / `deleteBookmark` operations plus the
// existing `bookmarkPosition` navigation. Each mutation is one undoable action,
// grouped by the engine as a "Bookmark change".
//
// Extracted from `main.js` under `109` HF-085 — and, immediately, to pay for
// the spelling and grammar wiring under the line ratchet (`docs/114` §6). It is
// a good candidate for the same reason `glyph_picker.mjs` was: the dialog owns
// its own markup and its own list state, and everything it needs from the
// application is a verb it can be handed. Nothing about bookmarks is decided in
// `main.js` any more; what stays there is `applyBookmarkEdit`, which is about
// repainting pages, and the review-mode gate, which is about review mode.
//
// `bookmark-manager.spec.mjs` exercises the whole of this through the real
// dialog, so the extraction is covered end to end rather than by inspection.

import type { EditResult, WasmDocument } from "../pkg/casual_doc_wasm";
import { defineModal, type ModalController, type ModalOptions } from "./modal";
import { commit, currentScope, defineLocal, defineSlice, elementOf } from "./scope";

export interface BookmarkPosition {
  node: string;
  offset: number;
}

export interface BookmarkEntry {
  id: string;
  name: string;
}

export interface BookmarkManagerIo {
  getDoc: () => WasmDocument | null;
  applyEdit: (res: EditResult) => Promise<unknown>;
  mutationBlocked: () => boolean;
  hasRange: () => boolean | null;
  selectionEndpoints: () => [string, number, string, number] | null;
  navigateTo: (position: BookmarkPosition) => void;
  status: (text: string, kind?: string) => void;
  registerModal?: (dialog: HTMLElement, options: ModalOptions) => ModalController;
  fallbackFocus: () => HTMLElement | null;
}

/** One row of the list as the dialog shows it: the bookmark, and its buttons' words. */
export interface BookmarkRowView {
  id: string;
  name: string;
  gotoTitle: string;
  renameTitle: string;
  renameLabel: string;
  deleteTitle: string;
  deleteLabel: string;
}

/** What the Bookmarks dialog renders. `addNote` is null until the dialog first opens, when the markup's hint shows;
 *  `editing` is the id of the row whose name is being edited. */
export const bookmarkSlice = defineSlice("bookmarks", () => ({
  name: "",
  addNote: null as string | null,
  addNoteError: false,
  rows: [] as readonly BookmarkRowView[],
  editing: null as string | null,
  renameValue: "",
  renameLabel: "",
  sortLabel: "A–Z",
}));

/** The dialog's handlers, which the manager installs and the dialog's controls call. */
export const bookmarkHooks = defineLocal("bookmarkHooks", () => ({
  submit: () => {},
  nameInput: (_value: string) => {},
  sort: () => {},
  close: () => {},
  navigate: (_name: string) => {},
  beginRename: (_id: string, _name: string) => {},
  renameKeyDown: (_event: KeyboardEvent) => {},
  renameInput: (_value: string) => {},
  renameBlur: () => {},
  remove: (_id: string, _name: string) => {},
}));

export interface BookmarkManager {
  open: () => void;
  close: () => void;
  entries?: () => BookmarkEntry[];
}

/**
 * Builds the manager over the dialog already in the page.
 *
 * `io` is its entire contact with the application:
 *
 *   `getDoc()`             the open document, or null
 *   `applyEdit(res)`       Promise; repaints after an engine EditResult and
 *                          marks the document edited, WITHOUT moving the caret
 *   `mutationBlocked()`    true (having said why) when the current review mode
 *                          refuses a structural change
 *   `hasRange()`           whether there is a text selection to bookmark
 *   `selectionEndpoints()` `[sNode, sOff, eNode, eOff]` or null
 *   `navigateTo(position)` put the caret at `{ node, offset }` and show it
 *   `status(text, kind)`   the status line
 *   `registerModal(dialog, options)` the host's modal registry
 *   `fallbackFocus()`      where focus goes when the dialog closes
 */
export function createBookmarkManager(io: BookmarkManagerIo): BookmarkManager {
  const scope = currentScope();
  const nameInput = () => elementOf<HTMLInputElement>(scope, "bookmarkNameInput");
  const hooks = bookmarkHooks(scope);

  const ADD_HINT = "Select text in the document, then add a bookmark for it.";
  let sortAscending = true;

  const modal = defineModal("bookmark", {
    initialFocus: () => nameInput(),
    fallbackFocus: io.fallbackFocus,
  }, scope);

  /** The bookmark name's byte length under the engine's UTF-8 255-byte bound. */
  function nameByteLength(name: string): number {
    return new TextEncoder().encode(name).length;
  }

  /** A clean, user-facing validation message for `name`, or "" when valid. The
   *  engine enforces the same non-empty + 255-byte bound (its raw error name is
   *  internal vocabulary, so it is never shown directly). */
  function validateName(name: string): string {
    if (!name) return "Enter a name for the bookmark.";
    if (nameByteLength(name) > 255) return "That name is too long (max 255 characters).";
    return "";
  }

  function setAddNote(message: string, isError: boolean) {
    bookmarkSlice.set(scope, { addNote: message || ADD_HINT, addNoteError: !!isError && !!message });
  }

  /** The current bookmarks as `[{ id, name }]`, parsed from the engine's
   *  `"{id}\t{name}"` entries and ordered by the active sort direction. */
  function entries(): BookmarkEntry[] {
    const doc = io.getDoc();
    if (!doc) return [];
    const rows = (doc.bookmarkEntries?.() || []).map((row: string) => {
      const tab = row.indexOf("\t");
      return { id: row.slice(0, tab), name: row.slice(tab + 1) };
    });
    rows.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
    if (!sortAscending) rows.reverse();
    return rows;
  }

  function refresh() {
    const rows = entries();
    bookmarkSlice.set(scope, { rows: rows.map(({ id, name }) => buildRow(id, name)), editing: null });
  }

  /** One bookmark row: a Go-to button (name) plus Rename and Delete actions. */
  function buildRow(id: string, name: string): BookmarkRowView {
    return {
      id,
      name,
      gotoTitle: `Go to “${name}”`,
      renameTitle: "Rename",
      renameLabel: `Rename “${name}”`,
      deleteTitle: "Delete",
      deleteLabel: `Delete “${name}”`,
    };
  }

  /** Navigates to `name` (reusing the existing bookmarkPosition resolver) and
   *  places the caret there, closing the dialog so focus returns to the canvas. */
  function navigate(name: string) {
    const doc = io.getDoc();
    if (!doc) return;
    const encoded = doc.bookmarkPosition(name);
    const [node, offset] = encoded.split("\t");
    if (!node || !offset) {
      io.status(`Bookmark “${name}” was not found`, "error");
      return;
    }
    close();
    io.navigateTo({ node, offset: Number(offset) });
  }

  let renaming: { id: string; currentName: string; settled: boolean } | null = null;

  function renameInput(): HTMLInputElement | null {
    return elementOf<HTMLInputElement>(scope, "bookmarkRenameInput");
  }

  /** Swaps a row's name for an inline editor. Enter confirms via rename;
   *  Esc (or blur) cancels and restores the row. */
  function beginRename(id: string, currentName: string) {
    if (bookmarkSlice.get(scope).editing === id) return;
    renaming = { id, currentName, settled: false };
    commit(() => bookmarkSlice.set(scope, { editing: id, renameValue: currentName, renameLabel: "New bookmark name" }));
    const input = renameInput();
    input?.focus();
    input?.select();
  }

  function cancelRename() {
    if (!renaming || renaming.settled) return;
    renaming.settled = true;
    refresh();
  }

  function commitRename() {
    if (!renaming || renaming.settled) return;
    const { id, currentName } = renaming;
    const next = bookmarkSlice.get(scope).renameValue.trim();
    if (next === currentName) return cancelRename();
    const problem = validateName(next);
    if (problem) {
      io.status(problem, "error");
      const input = renameInput();
      input?.focus();
      input?.select();
      return;
    }
    if (io.mutationBlocked()) {
      renaming.settled = true;
      close();
      return;
    }
    renaming.settled = true;
    applyRename(id, next);
  }

  function renameKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
      commitRename();
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancelRename();
    }
  }

  function createFromSelection() {
    const doc = io.getDoc();
    if (!doc) return;
    const name = bookmarkSlice.get(scope).name.trim();
    const problem = validateName(name);
    if (problem) {
      setAddNote(problem, true);
      nameInput()?.focus();
      return;
    }
    if (!io.hasRange()) {
      setAddNote("Select some text in the document first.", true);
      return;
    }
    const ends = io.selectionEndpoints();
    if (!ends) return;
    if (io.mutationBlocked()) {
      close();
      return;
    }
    let res: EditResult;
    try {
      res = doc.createBookmark(ends[0], ends[1], ends[2], ends[3], name);
    } catch (err) {
      console.warn("createBookmark ignored:", (err as { message?: unknown } | null)?.message ?? err);
      setAddNote("That bookmark couldn't be created for this selection.", true);
      return;
    }
    io.applyEdit(res).then(() => {
      bookmarkSlice.set(scope, { name: "" });
      setAddNote("", false);
      refresh();
      io.status(`Bookmark “${name}” added`);
      nameInput()?.focus();
    });
  }

  function applyRename(id: string, name: string) {
    const doc = io.getDoc();
    if (!doc) return;
    let res: EditResult;
    try {
      res = doc.renameBookmark(id, name);
    } catch (err) {
      console.warn("renameBookmark ignored:", (err as { message?: unknown } | null)?.message ?? err);
      io.status("That bookmark couldn't be renamed", "error");
      refresh();
      return;
    }
    io.applyEdit(res).then(() => {
      refresh();
      io.status(`Bookmark renamed to “${name}”`);
    });
  }

  function remove(id: string, name: string) {
    const doc = io.getDoc();
    if (!doc) return;
    if (io.mutationBlocked()) {
      close();
      return;
    }
    let res: EditResult;
    try {
      res = doc.deleteBookmark(id);
    } catch (err) {
      console.warn("deleteBookmark ignored:", (err as { message?: unknown } | null)?.message ?? err);
      io.status("That bookmark couldn't be deleted", "error");
      refresh();
      return;
    }
    io.applyEdit(res).then(() => {
      refresh();
      io.status(`Bookmark “${name}” deleted`);
    });
  }

  function open() {
    if (!io.getDoc() || !modal) return;
    bookmarkSlice.set(scope, { name: "" });
    setAddNote("", false);
    refresh();
    modal.open();
  }

  function close() {
    modal?.close();
  }

  hooks.submit = () => createFromSelection();
  hooks.nameInput = (value) => {
    bookmarkSlice.set(scope, { name: value });
    if (bookmarkSlice.get(scope).addNoteError) setAddNote("", false);
  };
  hooks.sort = () => {
    sortAscending = !sortAscending;
    bookmarkSlice.set(scope, { sortLabel: sortAscending ? "A–Z" : "Z–A" });
    refresh();
  };
  hooks.close = () => close();
  hooks.navigate = (name) => navigate(name);
  hooks.beginRename = (id, name) => beginRename(id, name);
  hooks.renameKeyDown = (event) => renameKeyDown(event);
  hooks.renameInput = (value) => bookmarkSlice.set(scope, { renameValue: value });
  hooks.renameBlur = () => cancelRename();
  hooks.remove = (id, name) => remove(id, name);

  return {
    open,
    close,
    /** The document's bookmarks, `[{ id, name }]`, in the manager's current
     *  sort order. Exposed because the link dialog offers them as internal link
     *  targets — a READ of the document, not part of this dialog, and the
     *  parsing of the engine's `"{id}\t{name}"` rows belongs in one place.
     *  Missing it was a real regression: the extraction left
     *  `populateLinkPlaces` calling a function that had moved, so the link
     *  dialog threw and never opened. */
    entries,
  };
}
