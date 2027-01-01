// SPDX-License-Identifier: Apache-2.0

import { formatLabel } from "./formatIo";
import { t } from "./i18n";

export const EXPORT_COMMANDS = Object.freeze([
  Object.freeze({
    id: "file.export.pdf",
    icon: "picture_as_pdf",
    kw: "export save as pdf acrobat",
    format: "application.pdf",
  }),
  Object.freeze({
    id: "file.export.docx",
    icon: "description",
    kw: "export save as word",
    format: "org.openxmlformats.wordprocessingml.document",
  }),
  Object.freeze({
    id: "file.export.dotx",
    icon: "description",
    kw: "export save as word template dotx starter",
    format: "org.openxmlformats.wordprocessingml.template",
  }),
  Object.freeze({
    id: "file.export.odt",
    icon: "description",
    kw: "export save as opendocument",
    format: "org.oasis.opendocument.text",
  }),
  Object.freeze({
    id: "file.export.rtf",
    icon: "article",
    kw: "export save as rich text format rtf",
    format: "application.rtf",
  }),
  Object.freeze({
    id: "file.export.html",
    icon: "language",
    kw: "export save as html web page single file",
    format: "text.html",
  }),
  Object.freeze({
    id: "file.export.markdown",
    icon: "code",
    kw: "export save as markdown md commonmark",
    format: "text.markdown",
  }),
  Object.freeze({
    id: "file.export.text",
    icon: "subject",
    kw: "export save as txt",
    format: "text.plain",
  }),
  Object.freeze({
    id: "file.export.json",
    icon: "data_object",
    kw: "export save as json",
    format: "org.misty.normalized-json",
  }),
]);

export function exportCommandLabel(formatId: string): string {
  return t("filePane.export.as", { format: formatLabel(formatId) });
}

export interface ExportCommand {
  id: string;
  label: string;
  group: string;
  kw: string;
  enabled: boolean;
  disabledReason: string;
  run: () => unknown;
}

export function exportCommands(
  exportAs: (format: string) => unknown,
  writableFormats: readonly string[] | null = null,
): ExportCommand[] {
  const writable = writableFormats === null ? null : new Set(writableFormats);
  return EXPORT_COMMANDS.map(({ id, kw, format }) => {
    const hasWriter = writable === null || writable.has(format);
    return {
      id,
      label: exportCommandLabel(format),
      group: "File",
      kw,
      enabled: hasWriter,
      disabledReason: t("filePane.export.noWriter", { format: formatLabel(format) }),
      run: () => exportAs(format),
    };
  });
}
