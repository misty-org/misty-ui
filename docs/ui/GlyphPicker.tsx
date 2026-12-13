// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRef, useState, type KeyboardEvent } from "react";
import { glyphItems, glyphPickerHooks, glyphPickerSlice, groupName, itemName, type GlyphPickerView } from "../src/glyph_picker";
import type { GlyphItem } from "../src/glyph_sets";
import { useT } from "../src/localize";
import { useScope, useSlice } from "../src/scope";

const CLOSED: GlyphPickerView = { shown: false, groups: [], tabsAreEmoji: false, activeGroup: 0, query: "" };

function cellTitle(item: GlyphItem, tabsAreEmoji: boolean): string {
  return tabsAreEmoji
    ? itemName(item)
    : `${itemName(item)} (U+${item.c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")})`;
}

/** One picker's parts, by its dialog's id, from `glyphPickerSlice` (`glyph_picker.ts`): what the Symbol and Emoji
 *  panels spread on their panel, search, tab strip, grid, empty note and close buttons, and the tabs and cells they
 *  hold. */
export function useGlyphPicker(dialogId: string) {
  useT();
  const scope = useScope();
  const view = useSlice(glyphPickerSlice, (state) => state.pickers[dialogId]) ?? CLOSED;
  const hooks = () => glyphPickerHooks(scope).get(dialogId);
  const items = glyphItems(view);
  const searching = !!view.query.trim();
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const shownKey = `${view.activeGroup}\u0000${view.query}`;
  const [roving, setRoving] = useState({ key: shownKey, index: 0 });
  const rovingIndex = roving.key === shownKey ? roving.index : 0;

  // Roving-tabindex arrow navigation across the grid; Enter/Space fire the
  // button's own click, so insertion (keep-open) is shared with pointer use.
  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = cells.current.slice(0, items.length).filter((cell): cell is HTMLButtonElement => !!cell);
    if (!list.length) return;
    const current = list.indexOf(document.activeElement as HTMLButtonElement);
    if (current < 0) return;
    let next = -1;
    if (event.key === "ArrowRight") next = current + 1;
    else if (event.key === "ArrowLeft") next = current - 1;
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      // Columns = how many cells share the first cell's top edge.
      const top0 = list[0].offsetTop;
      let cols = list.findIndex((cell) => cell.offsetTop > top0);
      if (cols < 0) cols = list.length;
      next = current + (event.key === "ArrowDown" ? cols : -cols);
    } else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = list.length - 1;
    else return;
    if (next < 0 || next >= list.length) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    setRoving({ key: shownKey, index: next });
    list[next].focus();
  };

  const tabs = view.groups.map((group, index) => {
    const on = index === view.activeGroup && !searching;
    return (
      <button
        key={index}
        type="button"
        className={on ? "glyph-tab is-active" : "glyph-tab"}
        data-group-index={String(index)}
        role="tab"
        title={groupName(group)}
        aria-label={groupName(group)}
        aria-selected={on}
        onClick={() => hooks()?.selectTab(index)}
      >
        {view.tabsAreEmoji ? group.icon ?? null : groupName(group)}
      </button>
    );
  });

  const grid = items.map((item, index) => (
    <button
      key={`${index}:${item.c}`}
      ref={(cell) => {
        cells.current[index] = cell;
      }}
      type="button"
      className="glyph-cell"
      tabIndex={index === rovingIndex ? 0 : -1}
      title={cellTitle(item, view.tabsAreEmoji)}
      aria-label={itemName(item)}
      data-glyph={item.c}
      onClick={() => hooks()?.insert(item.c)}
    >
      {item.d ?? item.c}
    </button>
  ));

  return {
    panel: {
      hidden: !view.shown,
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          hooks()?.close();
        }
      },
    },
    search: { value: view.query, onChange: (event: { currentTarget: HTMLInputElement }) => hooks()?.search(event.currentTarget.value) },
    tabs,
    grid: { hidden: view !== CLOSED && items.length === 0, onKeyDown: onGridKeyDown },
    cells: grid,
    empty: { hidden: view === CLOSED || items.length !== 0 },
    close: { onClick: () => hooks()?.close() },
  };
}
