// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { KeyboardEvent, MouseEvent, PointerEvent } from "react";
import { useT } from "../src/localize";
import { usePopoverMenu } from "../src/popover_manager";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { GRID_COLS, GRID_ROWS, tableGridCellName, tableGridLocal, tableGridSlice } from "../src/table_grid_picker";

const ROWS = Array.from({ length: GRID_ROWS }, (_, at) => at + 1);
const COLUMNS = Array.from({ length: GRID_COLS }, (_, at) => at + 1);

interface GridCellProps {
  r: number;
  c: number;
  label: string;
}

function GridCell({ r, c, label }: GridCellProps) {
  const scope = useScope();
  const ref = useElementRef<HTMLButtonElement>(tableGridCellName(r, c));
  const on = useSlice(tableGridSlice, (state) => r <= state.rows && c <= state.columns);
  const stop = useSlice(tableGridSlice, (state) => state.stopRow === r && state.stopColumn === c);
  const local = tableGridLocal(scope);
  return (
    <button
      ref={ref}
      type="button"
      className={on ? "gc on" : "gc"}
      data-r={r}
      data-c={c}
      role="gridcell"
      tabIndex={stop ? 0 : -1}
      aria-label={label}
      onPointerMove={() => local.preview?.(r, c)}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => e.preventDefault()}
      onClick={() => local.insert?.(r, c)}
      onFocus={() => local.preview?.(r, c)}
      onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => local.keydown?.(e, r, c)}
    />
  );
}

/** `editor.html` line 2758: Insert ▸ Table's size grid, from `tableGridSlice` (`table_grid_picker.ts`). */
export function InsertTableMenu() {
  const { t } = useT();
  const scope = useScope();
  const menu = usePopoverMenu("insertTable");
  const label = useSlice(tableGridSlice, (state) => state.label);
  const draw = useElementRef<HTMLButtonElement>("insertTableDrawBtn");
  const onDraw = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    tableGridLocal(scope).draw?.();
  };
  return (
    <div id="insertTableMenu" className="context-menu grid-picker" role="dialog" aria-label={t("ui.insertTable.label")} {...menu}>
      <div
        id="gridPicker"
        className="grid-cells"
        role="grid"
        aria-label={t("table.sizeGrid")}
        onPointerLeave={() => tableGridLocal(scope).preview?.(0, 0)}
      >
        {ROWS.map((r) => (
          <div key={r} role="row" style={{ display: "contents" }}>
            {COLUMNS.map((c) => (
              <GridCell key={c} r={r} c={c} label={t("table.sizeSpoken", { columns: c, rows: r })} />
            ))}
          </div>
        ))}
      </div>
      {" "}
      <div id="gridLabel" className="grid-label">
        {label ?? t("insertTableMenu.insertTable")}
      </div>
      {" "}
      <button ref={draw} id="insertTableDrawBtn" type="button" className="menu-item grid-draw" aria-pressed="false" onMouseDown={(e) => e.preventDefault()} onClick={onDraw}>
        {t("insertTableMenu.drawTable")}
      </button>
    </div>
  );
}
