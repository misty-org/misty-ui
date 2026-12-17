// Ported from Orca components/editor/csv/document/csv-source-record.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { parseCsv } from "./csv_parse";
import type { CsvTextDocument } from "./csv_text_document";

export function csvRecordTokens(
  document: CsvTextDocument,
  row: number,
): string[] {
  const source = document.source.slice(
    document.starts[row],
    document.contentEnds[row],
  );
  const tokens: string[] = [];
  parseCsv(source, document.delimiter, {
    stripBom: false,
    onField: (start, end) => tokens.push(source.slice(start, end)),
  });
  return tokens;
}
