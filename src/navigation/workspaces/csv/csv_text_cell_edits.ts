// Ported from Orca components/editor/csv/document/csv-text-cell-edits.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { measureUtf8ByteLength } from "./utf8_byte_limits";
import { assertCsvTableEditBytes } from "./csv_table_edit_budget";
import { CSV_RECORD_BYTES } from "./csv_byte_index";
import { csvRecordTokens } from "./csv_source_record";
import { serializeCsvRecord } from "./csv_serialization";
import type { CsvCellEdit, CsvTextDocument } from "./csv_text_document";
import { CsvPreviewError } from "./csv_preview_error";

export function editCsvTextCells(
  document: CsvTextDocument,
  edits: CsvCellEdit[],
  preservePendingDraft = false,
): string {
  const changed = new Map<number, string[]>();
  let expandedCells = document.cellCount;
  for (const edit of edits) {
    if (
      !Number.isInteger(edit.row) ||
      edit.row < 0 ||
      edit.row >= document.rows.length ||
      !Number.isInteger(edit.column) ||
      edit.column < 0 ||
      edit.column >= document.columnCount
    ) {
      throw new CsvPreviewError("cell-missing");
    }
    if (!changed.has(edit.row)) {
      changed.set(edit.row, [...document.rows[edit.row]!]);
    }
    const row = changed.get(edit.row)!;
    // A range filled far to the right of sparse records can imply billions
    // of padding cells. Stop before allocating those arrays.
    expandedCells += Math.max(0, edit.column + 1 - row.length);
    if (expandedCells > 1024 * 1024 + 1)
      throw new CsvPreviewError("too-many-cells");
    while (row.length <= edit.column) {
      row.push("");
    }
    row[edit.column] = edit.value;
  }
  const entries = [...changed.entries()]
    .filter(([index, values]) => {
      const original = document.rows[index]!;
      return (
        values.length !== original.length ||
        values.some((value, column) => value !== original[column])
      );
    })
    .sort(([a], [b]) => a - b);
  let cells = document.cellCount;
  let bytes = entries.reduce(
    (bytes, [index]) =>
      bytes -
      measureUtf8ByteLength(
        document.source.slice(
          document.starts[index],
          document.contentEnds[index],
        ),
      ).byteLength,
    document.byteLength,
  );
  let previousEnd = 0;
  const parts: string[] = [];
  for (const [index, values] of entries) {
    const original = document.rows[index]!;
    const record = serializeCsvRecord(
      values,
      document.delimiter,
      original,
      csvRecordTokens(document, index),
    );
    cells += values.length - original.length;
    bytes += measureUtf8ByteLength(record).byteLength;
    if (!preservePendingDraft) {
      if (cells > 1024 * 1024 + 1) {
        throw new CsvPreviewError("too-many-cells");
      }
      if (
        measureUtf8ByteLength(record, { stopAfterBytes: CSV_RECORD_BYTES })
          .exceededLimit
      ) {
        throw new CsvPreviewError("record-too-large");
      }
      assertCsvTableEditBytes(bytes);
    }
    parts.push(
      document.source.slice(previousEnd, document.starts[index]),
      record,
    );
    previousEnd = document.contentEnds[index]!;
  }
  if (!parts.length) {
    return document.source;
  }
  parts.push(document.source.slice(previousEnd));
  return parts.join("");
}
