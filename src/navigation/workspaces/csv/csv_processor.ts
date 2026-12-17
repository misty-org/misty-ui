// Ported from Orca components/editor/csv/preview/worker/csv-preview.worker.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import {
  CsvByteIndex,
  CSV_MAX_COLUMNS,
  CSV_RECORD_BYTES,
  CSV_PAGE_CELLS,
} from "./csv_byte_index";
import { parseCsv } from "./csv_parse";
import { CsvPreviewError } from "./csv_preview_error";
import type {
  CsvWorkerRequest,
  CsvWorkerResponse,
  CsvWorkerValue,
} from "./csv_preview_worker_protocol";

// One processor per opened document. The fallback for builds without workers
// consumes the same bounded chunks, yielding between requests to the host.
export function createCsvProcessor() {
  let index: CsvByteIndex | null = null;
  let delimiter = ",";
  return ({ id, command }: CsvWorkerRequest): CsvWorkerResponse => {
    try {
      let value: CsvWorkerValue = { kind: "ack" };
      if (command.kind === "init") {
        delimiter = command.delimiter;
        index = new CsvByteIndex(delimiter.charCodeAt(0));
      } else if (command.kind === "feed") {
        if (!index) {
          throw new Error("CSV index is not initialized");
        }
        index.feed(command.bytes);
      } else if (command.kind === "finish") {
        if (!index) {
          throw new Error("CSV index is not initialized");
        }
        value = { kind: "index", index: index.finish() };
        index = null;
      } else {
        const source = new TextDecoder("utf-8", {
          fatal: true,
          ignoreBOM: true,
        }).decode(command.bytes);
        value = {
          kind: "rows",
          rows: parseCsv(source, delimiter, {
            maxCells: CSV_PAGE_CELLS,
            maxColumns: CSV_MAX_COLUMNS,
            maxRecordLength: CSV_RECORD_BYTES,
            stripBom: command.stripBom,
          }).rows,
        };
      }
      const response: CsvWorkerResponse = { id, ok: true, value };
      return response;
    } catch (error) {
      const response: CsvWorkerResponse = {
        id,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
        code: error instanceof CsvPreviewError ? error.code : undefined,
      };
      return response;
    }
  };
}
