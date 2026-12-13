// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import {
  commandRowsLocal,
  commandRowsSlice,
  type CategoryRowView,
  type CommandBandView,
  type CommandRowItem,
  type CommandRowView,
} from "../../src/command_menu";
import { useScope, useSlice } from "../../src/scope";

function useRegister(kind: "rows" | "parents" | "flyouts", key: string) {
  const scope = useScope();
  return useCallback(
    (element: HTMLElement | null) => {
      const map = commandRowsLocal(scope)[kind];
      if (element) map.set(key, element);
      else if (map.get(key)) map.delete(key);
    },
    [scope, kind, key],
  );
}

function CommandRow({ surface, itemClass, row, inFlyout }: { surface: string; itemClass: string; row: CommandRowView; inFlyout: boolean }) {
  const scope = useScope();
  const ref = useRegister("rows", `${surface}:${row.key}`);
  return (
    <button
      ref={ref}
      type="button"
      className={itemClass}
      role={row.role}
      aria-checked={row.checked}
      data-command={row.id}
      disabled={row.disabled}
      title={row.title}
      onClick={row.run}
      onPointerOver={() => commandRowsLocal(scope).pointerover.get(surface)?.(row.key, false, inFlyout)}
    >
      <span className={`${itemClass}-label`}>{row.label}</span>
      <span className={`${itemClass}-hint`}>{row.hint}</span>
    </button>
  );
}

function CategoryRow({ surface, row }: { surface: string; row: CategoryRowView }) {
  const ref = useRegister("rows", `${surface}:${row.key}`);
  const { itemClass } = row;
  return (
    <button
      ref={ref}
      type="button"
      className={`${itemClass} ${itemClass}-category`}
      data-file-pane={row.id}
      data-covers={row.covers}
      aria-pressed={row.selected}
      onClick={row.select}
    >
      <span className={`${itemClass}-label`}>{row.label}</span>
      <span className="ms file-page-item-chevron" aria-hidden="true">
        chevron_right
      </span>
    </button>
  );
}

function Row({ surface, itemClass, row, inFlyout }: { surface: string; itemClass: string; row: CommandRowItem; inFlyout: boolean }) {
  return row.kind === "command" ? (
    <CommandRow surface={surface} itemClass={itemClass} row={row} inFlyout={inFlyout} />
  ) : (
    <CategoryRow surface={surface} row={row} />
  );
}

/** One band folded into a row that opens a flyout.
 *
 * The parent is a real `menuitem` carrying `aria-haspopup="menu"` and
 * `aria-expanded`, and the flyout is a `role="menu"` — so a screen reader
 * announces "Text, submenu, collapsed" rather than reading thirty-one rows.
 * The rows inside are the SAME row elements the flat path builds, so a
 * disabled row keeps its reason and a shortcut keeps its label.
 *
 * Opening is CSS-free state: the flyout carries `hidden`, which is what keeps
 * its rows out of the keyboard walk (`focusable()` selects visible rows only)
 * and out of the accessibility tree while closed.
 *
 * O(rows in the band).
 */
function SubmenuBand({ surface, itemClass, band, open }: { surface: string; itemClass: string; band: CommandBandView; open: boolean }) {
  const scope = useScope();
  const parent = useRegister("parents", `${surface}:${band.nameKey}`);
  const flyout = useRegister("flyouts", `${surface}:${band.nameKey}`);
  return (
    <div className={`${itemClass}-submenu`} role="group" aria-label={band.name} data-group={band.nameKey}>
      <button
        ref={parent}
        type="button"
        className={`${itemClass}-parent`}
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={open}
        data-submenu={band.nameKey}
        onPointerOver={() => commandRowsLocal(scope).pointerover.get(surface)?.(band.nameKey, true, false)}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          commandRowsLocal(scope).parentClick.get(surface)?.(band.nameKey);
        }}
      >
        <span className={`${itemClass}-label`}>{band.name}</span>
        {/* The affordance is drawn, not typed: a glyph in the row's trailing slot, the
            same place a shortcut sits, and `aria-hidden` because `aria-haspopup`
            already says it to a reader. */}
        <span className={`${itemClass}-chevron`} aria-hidden="true">
          {"\u203A"}
        </span>
      </button>
      <div ref={flyout} className={`${itemClass}-flyout`} role="menu" aria-label={band.name} hidden={!open}>
        {band.rows.map((row) => (
          <Row key={row.key} surface={surface} itemClass={itemClass} row={row} inFlyout />
        ))}
      </div>
    </div>
  );
}

/** One surface's command rows from `commandRowsSlice` (`command_menu.ts`): the menu bar's popover (`appMenu`) or
 *  the File page's rail (`filePage`), each band a named group, or in a dropdown a row folding its band behind a
 *  flyout. */
export function CommandRows({ surface }: { surface: string }) {
  const view = useSlice(commandRowsSlice, (state) => state.surfaces[surface]);
  if (!view) return null;
  const { itemClass, headings } = view;
  return (
    <>
      {view.bands.map((band) => {
        if (band.submenu) {
          return <SubmenuBand key={band.index} surface={surface} itemClass={itemClass} band={band} open={view.flyout === band.nameKey} />;
        }
        const headingId = `${itemClass}-heading-${band.index}`;
        return (
          <div
            key={band.index}
            className={`${itemClass}-group`}
            role="group"
            data-group={band.nameKey}
            aria-labelledby={headings ? headingId : undefined}
            aria-label={headings ? undefined : band.name}
          >
            {headings ? (
              <h3 className={`${itemClass}-heading`} id={headingId}>
                {band.name}
              </h3>
            ) : null}
            {band.rows.map((row) => (
              <Row key={row.key} surface={surface} itemClass={itemClass} row={row} inFlyout={false} />
            ))}
          </div>
        );
      })}
    </>
  );
}
