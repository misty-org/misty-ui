// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useT } from "../src/localize";
import type { TableChoiceRow } from "../src/table_tools";

/** A table tools popover's rows: each a menu item carrying its state, a check before the one that is on. */
export function TableChoiceRows({ rows, role, onChoose }: { rows: readonly TableChoiceRow[]; role: string; onChoose: (row: TableChoiceRow) => void }) {
  const { t } = useT();
  return rows.map((row) => (
    <button
      key={row.value}
      type="button"
      className="menu-item"
      role={role}
      aria-checked={String(row.on) as "true" | "false"}
      data-value={row.value}
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        e.preventDefault();
        onChoose(row);
      }}
    >
      <span className="menu-item-icon" aria-hidden="true">
        {row.on ? "✓" : ""}
      </span>
      <span className="menu-item-label">{t(row.labelKey)}</span>
    </button>
  ));
}
