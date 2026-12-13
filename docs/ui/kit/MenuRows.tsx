// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { MouseEvent } from "react";
import { MENU_ICONS, type MenuEntry, type MenuRenderHooks } from "../../src/menu_render";

/** The id of the last note in `entries` at `depth`, which its menu names as its description. */
export function menuNoteId(entries: readonly object[], depth: number): string | undefined {
  let id: string | undefined;
  entries.forEach((item, index) => {
    const entry = item as MenuEntry;
    if (entry.note && !entry.separator) id = `menu-note-${depth}-${index}`;
  });
  return id;
}

/** One level of a menu's rows from its entry list, as `renderMenuLevel` builds them: separators, notes, and
 *  `.menu-item` buttons with their icon, label and shortcut or submenu caret. `index` is the row the keyboard is
 *  on, `openIndex` the row whose submenu is open. The menu element around it is the caller's. */
export function MenuRows<E extends object = MenuEntry>({
  entries,
  depth,
  index,
  openIndex,
  hooks,
}: {
  entries: readonly E[];
  depth: number;
  index: number;
  openIndex: number;
  hooks: MenuRenderHooks<E> | null;
}) {
  return (
    <>
      {entries.map((item, row) => {
        const entry = item as MenuEntry;
        if (entry.separator) return <div key={row} className="menu-divider" role="separator" />;
        // A NOTE is what the menu says, not a command: why rows are missing (the
        // review mode, a read-only container), a grammar rule's explanation, "no
        // suggestions". It is text, never a disabled button, so the short-menu
        // policy's "no disabled rows" (docs/184 D-12) does not cost the reader the
        // reason, and the menu names it as its description for a screen reader.
        if (entry.note) {
          return (
            <div key={row} className="menu-note" id={`menu-note-${depth}-${row}`} data-command-id={String(entry.id)} role="none">
              {entry.label}
            </div>
          );
        }
        const hasSub = Array.isArray(entry.submenu);
        // A row that carries a state says so to a screen reader too, not only with
        // its tick: a checkbox (the table style options) or one of a set (text
        // direction).
        const stateful = typeof entry.checked === "boolean";
        const onMouseMove = (event: MouseEvent<HTMLButtonElement>) => {
          if (event.currentTarget.disabled) return;
          hooks?.onHover(depth, row, event.currentTarget, item, hasSub);
        };
        const onClick = (event: MouseEvent<HTMLButtonElement>) => {
          if (hasSub) event.stopPropagation();
          hooks?.onActivate(depth, event.currentTarget, item, hasSub);
        };
        return (
          <button
            key={row}
            type="button"
            className={`menu-item${entry.danger ? " danger" : ""}${hasSub ? " has-submenu" : ""}${entry.emphasis ? " emphasis" : ""}${row === index ? " active" : ""}`}
            data-menu-index={String(row)}
            data-command-id={String(entry.id)}
            role={stateful ? (entry.radio ? "menuitemradio" : "menuitemcheckbox") : "menuitem"}
            aria-checked={stateful ? entry.checked : undefined}
            disabled={entry.enabled === false}
            tabIndex={row === index ? 0 : -1}
            aria-haspopup={hasSub ? "menu" : undefined}
            aria-expanded={hasSub ? row === openIndex : undefined}
            title={entry.disabledReason || undefined}
            onMouseMove={onMouseMove}
            onClick={onClick}
          >
            <span
              className="menu-item-icon"
              dangerouslySetInnerHTML={entry.icon && MENU_ICONS[entry.icon] ? { __html: MENU_ICONS[entry.icon] } : undefined}
            />
            <span className="menu-item-label">{entry.label}</span>
            {/* Only the keyboard shortcut is ever shown on the right. Disabled rows are
                greyed in place with no reason text (Google Docs convention) so the menu
                never widens to fit an explanation; the reason stays as a hover title. */}
            {hasSub ? (
              <span className="menu-item-caret">›</span>
            ) : entry.shortcut ? (
              <span className="menu-item-hint">{hooks?.shortcutText(entry.shortcut)}</span>
            ) : null}
          </button>
        );
      })}
    </>
  );
}
