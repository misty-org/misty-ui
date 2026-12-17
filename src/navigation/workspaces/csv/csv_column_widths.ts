// Ported from Orca components/editor/csv/grid/columns/csv-column-width-preferences.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { CSV_MAX_COLUMNS } from "./csv_byte_index";
import {
  CSV_MAX_COLUMN_WIDTH,
  CSV_MIN_COLUMN_WIDTH,
} from "./csv_column_width_limits";
import type { CsvTableMutation } from "./csv_text_document";
export type CsvColumnWidths = Record<number, number>;

export type DatasetWidths = Record<string, CsvColumnWidths>;
function readCsvColumnWidths(stored: unknown): CsvColumnWidths {
  const result: CsvColumnWidths = {};
  if (typeof stored !== "object" || stored === null || Array.isArray(stored)) {
    return result;
  }
  for (const [key, width] of Object.entries(stored)) {
    const index = Number(key);
    if (
      Number.isInteger(index) &&
      String(index) === key &&
      index >= 0 &&
      index < CSV_MAX_COLUMNS &&
      typeof width === "number" &&
      Number.isFinite(width) &&
      width >= CSV_MIN_COLUMN_WIDTH &&
      width <= CSV_MAX_COLUMN_WIDTH
    ) {
      result[index] = width;
    }
  }
  return result;
}

export function normalizeDatasetWidths(
  stored: unknown,
): DatasetWidths | undefined {
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) return;
  const widths: DatasetWidths = {};
  for (const delimiter of [",", ";", "\t"]) {
    const columns = readCsvColumnWidths(
      (stored as Record<string, unknown>)[delimiter],
    );
    if (Object.keys(columns).length) widths[delimiter] = columns;
  }
  return Object.keys(widths).length ? widths : undefined;
}

export function remapCsvColumnWidths(
  widths: CsvColumnWidths,
  count: number,
  mutation: CsvTableMutation,
): CsvColumnWidths {
  const columns = Array.from({ length: count }, (_, index) => index);
  if (mutation.kind === "insert-column") {
    columns.splice(mutation.at, 0, -1);
  } else if (mutation.kind === "delete-columns") {
    const deleted = new Set(mutation.columns);
    return Object.fromEntries(
      columns
        .filter((column) => !deleted.has(column))
        .flatMap((column, index) =>
          widths[column] === undefined ? [] : [[index, widths[column]]],
        ),
    );
  } else if (mutation.kind === "move-column") {
    columns.splice(mutation.to, 0, columns.splice(mutation.from, 1)[0]!);
  } else {
    return widths;
  }
  return Object.fromEntries(
    columns.flatMap((column, index) =>
      widths[column] === undefined ? [] : [[index, widths[column]]],
    ),
  );
}
