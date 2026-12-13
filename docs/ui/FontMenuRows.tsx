// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { fontMenuHooks, fontMenuSlice, type FontMenuRow } from "../src/editor_font_menu";
import { makeMenuHeading } from "../src/picker_chrome";
import { useScope, useElementRef, useSlice } from "../src/scope";

function FontRow({ row, index, active }: { row: FontMenuRow; index: number; active: boolean }) {
  const scope = useScope();
  const classes = ["font-menu-item"];
  if (row.current) classes.push("is-current");
  if (active) classes.push("is-active");
  return (
    <button
      ref={useElementRef<HTMLButtonElement>(`fontMenuRow:${index}`)}
      type="button"
      className={classes.join(" ")}
      role="option"
      data-font={row.name}
      style={{ fontFamily: `"${row.name}", system-ui, sans-serif` }}
      aria-selected={row.current}
      data-group={row.group}
      onClick={() => fontMenuHooks(scope).choose(row.name)}
    >
      <span className="font-menu-check ms" aria-hidden="true">
        check
      </span>
      <span className="font-menu-name">{row.name}</span>
    </button>
  );
}

/** The font menu's list (`#fontMenuList`'s rows), from `fontMenuSlice` (`editor_font_menu.ts`): recently used
 *  first under their heading, then every other font, each in its own typeface. */
export function FontMenuRows() {
  const recent = useSlice(fontMenuSlice, (s) => s.recent);
  const inventory = useSlice(fontMenuSlice, (s) => s.inventory);
  const active = useSlice(fontMenuSlice, (s) => s.active);
  return (
    <>
      {recent.length ? makeMenuHeading("Recently used", "recent-heading") : null}
      {recent.map((row, at) => (
        <FontRow key={`recent:${row.name}`} row={row} index={at} active={at === active} />
      ))}
      {recent.length ? makeMenuHeading("All fonts", "all-heading") : null}
      {inventory.map((row, at) => (
        <FontRow key={row.name} row={row} index={recent.length + at} active={recent.length + at === active} />
      ))}
    </>
  );
}

/** Whether the font menu's search matched nothing, for `#fontMenuEmpty`. */
export function useFontMenuEmpty() {
  return useSlice(fontMenuSlice, (s) => s.empty);
}
