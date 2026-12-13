// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { objectArrangeHandlers, objectArrangeSlice, type ArrangeRowView } from "../src/object_arrange_chrome";
import { useScope, useSlice } from "../src/scope";

function ArrangeRow({ row, onPress }: { row: ArrangeRowView; onPress: () => void }) {
  const described = !row.enabled && !!row.reason;
  return (
    <button
      type="button"
      className="menu-item"
      role={row.checked ? "menuitemradio" : "menuitem"}
      disabled={!row.enabled}
      title={described ? row.reason : undefined}
      aria-describedby={described ? "" : undefined}
      aria-label={described ? `${row.label} — ${row.reason}` : undefined}
      aria-checked={row.checked ? "true" : undefined}
      data-z-order={row.data.zOrder}
      data-arrange={row.data.arrange}
      data-rotate={row.data.rotate}
      onClick={onPress}
    >
      <span className="ms" aria-hidden="true">{row.icon}</span>
      <span>{row.label}</span>
      {row.checked ? <span className="menu-item-check" aria-hidden="true">✓</span> : null}
    </button>
  );
}

/** The Position gallery's nine cells, from `objectArrangeSlice` (`object_arrange_chrome.ts`). */
export function PositionGalleryRows() {
  const scope = useScope();
  const cells = useSlice(objectArrangeSlice, (state) => state.position);
  if (!cells) return null;
  return (
    <div className="object-position-grid" role="group">
      {cells.map((cell) => (
        <button
          key={cell.id}
          type="button"
          className="object-position-cell"
          role="menuitemradio"
          data-position={cell.id}
          title={cell.title}
          aria-label={cell.ariaLabel}
          aria-checked={String(cell.checked) as "true" | "false"}
          disabled={cell.disabled}
          onClick={() => objectArrangeHandlers(scope).position.get(cell.id)?.()}
        >
          <span className="object-position-sheet" aria-hidden="true">
            <span className={cell.markClass} />
          </span>
        </button>
      ))}
    </div>
  );
}

/** The Arrange menu's rows, from `objectArrangeSlice`. */
export function ArrangeMenuRows() {
  const scope = useScope();
  const rows = useSlice(objectArrangeSlice, (state) => state.arrange);
  if (!rows) return null;
  return (
    <>
      {rows.map((row, at) =>
        row ? (
          <ArrangeRow key={row.key} row={row} onPress={() => objectArrangeHandlers(scope).arrange.get(row.key)?.()} />
        ) : (
          <div key={`separator-${at}`} className="menu-separator" role="separator" />
        ),
      )}
    </>
  );
}

/** The Rotate menu's rows, from `objectArrangeSlice`. */
export function RotateMenuRows() {
  const scope = useScope();
  const rows = useSlice(objectArrangeSlice, (state) => state.rotate);
  if (!rows) return null;
  return (
    <>
      {rows.map((row) => (
        <ArrangeRow key={row.key} row={row} onPress={() => objectArrangeHandlers(scope).rotate.get(row.key)?.()} />
      ))}
    </>
  );
}
