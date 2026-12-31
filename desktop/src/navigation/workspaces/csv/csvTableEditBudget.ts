import { CSV_PAGED_PREVIEW_BYTES } from "./csvFileLimits";
import { CsvPreviewError } from "./csvPreviewError";

export function assertCsvTableEditBytes(bytes: number): void {
  if (bytes >= CSV_PAGED_PREVIEW_BYTES) {
    throw new CsvPreviewError("table-edit-budget");
  }
}
