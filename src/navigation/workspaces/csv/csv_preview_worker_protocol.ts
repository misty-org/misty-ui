// Ported from Orca components/editor/csv/preview/worker/csv-preview-worker-protocol.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import type { CsvIndex } from "./csv_byte_index";
import type { CsvPreviewErrorCode } from "./csv_preview_error";

export type CsvWorkerCommand =
  | { kind: "init"; delimiter: string }
  | { kind: "feed"; bytes: Uint8Array<ArrayBuffer> }
  | { kind: "finish" }
  | { kind: "parse"; bytes: Uint8Array<ArrayBuffer>; stripBom: boolean };

export type CsvWorkerValue =
  | { kind: "ack" }
  | { kind: "index"; index: CsvIndex }
  | { kind: "rows"; rows: string[][] };
export type CsvWorkerRequest = { id: number; command: CsvWorkerCommand };
export type CsvWorkerResponse = { id: number } & (
  | { ok: true; value: CsvWorkerValue }
  | { ok: false; error: string; code?: CsvPreviewErrorCode }
);
