// Ported from Orca components/editor/csv/document/csv-table-edit-budget.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { CSV_PAGED_PREVIEW_BYTES } from "./csv_file_limits";
import { CsvPreviewError } from "./csv_preview_error";

export function assertCsvTableEditBytes(bytes: number): void {
  if (bytes >= CSV_PAGED_PREVIEW_BYTES) {
    throw new CsvPreviewError("table-edit-budget");
  }
}
