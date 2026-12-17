// Ported from Orca components/editor/csv/editing/CsvTableToolbar.tsx.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { Button } from "../../../controls/Button";
import { Input } from "../../../controls/Input";
import { Text } from "../../../display/Text";
import {
  DropdownMenu,
  DropdownMenuContent,
} from "../../../overlays/DropdownMenu";
import { MenuTrigger } from "../../../overlays/MenuTrigger";
import { MenuItem } from "../../../overlays/MenuItem";
import {
  csvSelectionBounds,
  type CsvCellSelection,
} from "./csv_cell_selection";
import type { CsvInspectionSort } from "./csv_inspection";
import type { CsvTableMutation } from "./csv_text_document";
export function CsvTableToolbar({
  selection,
  getSelectedRows,
  sourceRow,
  sourceRowCount,
  columnCount,
  filter,
  sort,
  saving,
  canEdit,
  canSave,
  onFilter,
  onSort,
  onApply,
  onEdit,
  onSave,
  onCopy,
  onPaste,
}: {
  selection: CsvCellSelection | null;
  getSelectedRows: () => number[];
  sourceRow: number;
  sourceRowCount: number;
  columnCount: number;
  filter: string;
  sort: CsvInspectionSort | null;
  saving: boolean;
  canEdit: boolean;
  canSave: boolean;
  onFilter: (value: string) => void;
  onSort: (value: CsvInspectionSort | null) => void;
  onApply: (mutation: CsvTableMutation) => boolean;
  onEdit: () => void;
  onSave: () => void;
  onCopy: () => void;
  onPaste: () => void;
}): React.JSX.Element {
  const column = selection?.focus.column ?? 0;
  const row = Math.max(1, sourceRow);
  const blankRow = () => Array.from({ length: columnCount }, () => "");
  const selectedColumns = selection ? csvSelectionBounds(selection) : null;
  const deleteColumns = () =>
    selectedColumns
      ? Array.from(
          {
            length:
              selectedColumns.lastColumn - selectedColumns.firstColumn + 1,
          },
          (_, offset) => selectedColumns.firstColumn + offset,
        )
      : [];
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b px-2 py-1">
      <div className="min-w-28 flex-1 max-w-xs">
        <Input
          aria-label="Filter rows"
          placeholder="Filter rows"
          value={filter}
          onChange={(event) => onFilter(event.target.value)}
        />
      </div>
      <Button
        variant="quiet"

        disabled={!selection || !canEdit}
        onClick={onEdit}
      >
        Edit cell
      </Button>
      <Button variant="quiet" disabled={!selection} onClick={onCopy}>
        Copy
      </Button>
      <Button
        variant="quiet"

        disabled={!selection || !canEdit}
        onClick={onPaste}
      >
        Paste
      </Button>
      <DropdownMenu>
        <MenuTrigger label="Rows" disabled={!canEdit || !columnCount} />
        <DropdownMenuContent>
          <MenuItem
            onSelect={() =>
              onApply({ kind: "insert-rows", at: row, rows: [blankRow()] })
            }
            label="Insert row above"
          />
          <MenuItem
            onSelect={() =>
              onApply({
                kind: "insert-rows",
                at: sourceRow === 0 ? 1 : Math.min(row + 1, sourceRowCount),
                rows: [blankRow()],
              })
            }
            label="Insert row below"
          />
          <MenuItem
            disabled={!selection || csvSelectionBounds(selection).lastRow === 0}
            onSelect={() =>
              onApply({
                kind: "delete-rows",
                rows: getSelectedRows().filter((row) => row > 0),
              })
            }
            label="Delete selected rows"
          />
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <MenuTrigger label="Columns" disabled={!canEdit} />
        <DropdownMenuContent>
          <MenuItem
            onSelect={() =>
              onApply({
                kind: "insert-column",
                at: column,
                label: "Column " + (columnCount + 1),
              })
            }
            label="Insert column before"
          />
          <MenuItem
            onSelect={() =>
              onApply({
                kind: "insert-column",
                at: Math.min(columnCount, column + 1),
                label: "Column " + (columnCount + 1),
              })
            }
            label="Insert column after"
          />
          <MenuItem
            disabled={!selection || column === 0}
            onSelect={() =>
              onApply({ kind: "move-column", from: column, to: column - 1 })
            }
            label="Move column left"
          />
          <MenuItem
            disabled={!selection || column >= columnCount - 1}
            onSelect={() =>
              onApply({ kind: "move-column", from: column, to: column + 1 })
            }
            label="Move column right"
          />
          <MenuItem
            disabled={!selection}
            onSelect={() =>
              onApply({ kind: "delete-columns", columns: deleteColumns() })
            }
            label="Delete selected columns"
          />
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <MenuTrigger label="Sort" disabled={!columnCount} />
        <DropdownMenuContent>
          <MenuItem
            onSelect={() => onSort({ column, direction: "ascending" })}
            label="Sort selected column ascending"
          />
          <MenuItem
            onSelect={() => onSort({ column, direction: "descending" })}
            label="Sort selected column descending"
          />
          <MenuItem
            disabled={!sort}
            onSelect={() => onSort(null)}
            label="Original row order"
          />
        </DropdownMenuContent>
      </DropdownMenu>
      <Button
        variant="secondary"

        disabled={!canSave || saving}
        aria-busy={saving}
        onClick={onSave}
      >
        Save
      </Button>
      {(filter || sort) && (
        <Text size="meta" tone="muted" wrap>
          File row order unchanged
        </Text>
      )}
    </div>
  );
}
