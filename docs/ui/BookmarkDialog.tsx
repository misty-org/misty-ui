// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { bookmarkHooks, bookmarkSlice } from "../src/bookmark_manager";
import { useT } from "../src/localize";
import { useModalOverlay } from "../src/modal";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** `editor.html` line 3497: Insert ▸ Bookmark, from `bookmarkSlice` (`bookmark_manager.ts`). */
export function BookmarkDialog() {
  const { t } = useT();
  const scope = useScope();
  const hooks = bookmarkHooks(scope);
  const overlay = useModalOverlay("bookmark");
  const nameRef = useElementRef<HTMLInputElement>("bookmarkNameInput");
  const renameRef = useElementRef<HTMLInputElement>("bookmarkRenameInput");
  const name = useSlice(bookmarkSlice, (s) => s.name);
  const addNote = useSlice(bookmarkSlice, (s) => s.addNote);
  const addNoteError = useSlice(bookmarkSlice, (s) => s.addNoteError);
  const rows = useSlice(bookmarkSlice, (s) => s.rows);
  const editing = useSlice(bookmarkSlice, (s) => s.editing);
  const renameValue = useSlice(bookmarkSlice, (s) => s.renameValue);
  const renameLabel = useSlice(bookmarkSlice, (s) => s.renameLabel);
  const sortLabel = useSlice(bookmarkSlice, (s) => s.sortLabel);
  return (
    <div id="bookmarkDialog" className="dialog-overlay" role="dialog" aria-modal="true" aria-labelledby="bookmarkTitle" aria-describedby="bookmarkDescription" {...overlay}>
      <section className="dialog-card bookmark-dialog">
        <header className="dialog-head">
          <div className="dialog-heading">
            <div>
              <h2 id="bookmarkTitle">{t("bookmarkDialog.bookmarks")}</h2>
              <p id="bookmarkDescription">{t("bookmarkDialog.namePlaceDocumentThen")}</p>
            </div>
          </div>
          <button id="bookmarkClose" type="button" className="dialog-close" title={t("bookmarkDialog.close.title")} aria-label={t("bookmarkDialog.closeBookmarks.label")} onClick={() => hooks.close()}>
            <span className="ms" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="dialog-body bookmark-body">
          <form
            id="bookmarkAddForm"
            className="bookmark-add"
            onSubmit={(event) => {
              event.preventDefault();
              hooks.submit();
            }}
          >
            <label htmlFor="bookmarkNameInput">{t("bookmarkAddForm.bookmarkName")}</label>
            <div className="bookmark-add-row">
              <input ref={nameRef} id="bookmarkNameInput" type="text" maxLength={255} autoComplete="off" spellCheck="false" placeholder={t("bookmarkAddForm.eGIntroduction.placeholder")} aria-describedby="bookmarkAddNote" value={name} onChange={(event) => hooks.nameInput(event.currentTarget.value)} />
              <button id="bookmarkAddBtn" type="submit" className="dialog-button dialog-button-primary">
                {t("bookmarkAddForm.add")}
              </button>
            </div>
            <p id="bookmarkAddNote" className={addNoteError ? "dialog-field-note error" : "dialog-field-note"} role="status" aria-live="polite">
              {addNote ?? t("bookmarkAddForm.selectTextDocumentThen")}
            </p>
          </form>
          <div className="bookmark-list-head">
            <span id="bookmarkListLabel">{t("bookmarkDialog.document")}</span>
            <button id="bookmarkSortBtn" type="button" className="bookmark-sort" aria-label={t("bookmarkDialog.sortBookmarks.label")} onClick={() => hooks.sort()}>
              <span className="ms" aria-hidden="true">
                sort_by_alpha
              </span>
              <span id="bookmarkSortLabel">{sortLabel}</span>
            </button>
          </div>
          <ul id="bookmarkList" className="bookmark-list" aria-labelledby="bookmarkListLabel" hidden={rows.length === 0}>
            {rows.map((row) => (
              <li key={row.id} className={editing === row.id ? "bookmark-row editing" : "bookmark-row"} data-id={row.id}>
                {editing === row.id ? (
                  <input
                    ref={renameRef}
                    type="text"
                    className="bookmark-rename-input"
                    maxLength={255}
                    value={renameValue}
                    aria-label={renameLabel}
                    onChange={(event) => hooks.renameInput(event.currentTarget.value)}
                    onKeyDown={(event) => hooks.renameKeyDown(event.nativeEvent)}
                    onBlur={() => hooks.renameBlur()}
                  />
                ) : (
                  <button type="button" className="bookmark-goto" title={row.gotoTitle} onClick={() => hooks.navigate(row.name)}>
                    <span className="ms" aria-hidden="true">arrow_forward</span>
                    <span className="bookmark-name">{row.name}</span>
                  </button>
                )}
                <div className="bookmark-row-actions">
                  <button type="button" className="bookmark-action" title={row.renameTitle} aria-label={row.renameLabel} onClick={() => hooks.beginRename(row.id, row.name)}>
                    <span className="ms" aria-hidden="true">edit</span>
                  </button>
                  <button type="button" className="bookmark-action danger" title={row.deleteTitle} aria-label={row.deleteLabel} onClick={() => hooks.remove(row.id, row.name)}>
                    <span className="ms" aria-hidden="true">delete</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <p id="bookmarkEmpty" className="bookmark-empty" hidden={rows.length > 0}>
            {t("bookmarkDialog.noBookmarksYetSelect")}
          </p>
        </div>
        <footer className="dialog-foot">
          <div className="dialog-actions">
            <button id="bookmarkDone" type="button" className="dialog-button" onClick={() => hooks.close()}>
              {t("bookmarkDialog.done")}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
