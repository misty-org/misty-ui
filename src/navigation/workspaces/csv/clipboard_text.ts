// Ported from Orca shared/clipboard/clipboard-text.ts.
// MIT, Copyright (c) 2026 Lovecast Inc. See NOTICE.
import { measureUtf8ByteLength } from "./utf8_byte_limits";
import { CsvPreviewError } from "./csv_preview_error";
export const CLIPBOARD_TEXT_READ_MAX_BYTES = 16 * 1024 * 1024;
export const CLIPBOARD_TEXT_WRITE_MAX_BYTES = 16 * 1024 * 1024;

export function assertClipboardTextWriteWithinLimit(text: string) {
  if (
    measureUtf8ByteLength(text, {
      stopAfterBytes: CLIPBOARD_TEXT_WRITE_MAX_BYTES,
    }).exceededLimit
  )
    throw new CsvPreviewError("copy-too-large");
  return text;
}
export function assertClipboardTextWithinLimit(text: string) {
  if (text.includes("\0")) throw new CsvPreviewError("binary-data");
  if (
    measureUtf8ByteLength(text, {
      stopAfterBytes: CLIPBOARD_TEXT_READ_MAX_BYTES,
    }).exceededLimit
  )
    throw new CsvPreviewError("paste-too-many-cells");
}
