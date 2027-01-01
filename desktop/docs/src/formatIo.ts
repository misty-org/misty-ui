// SPDX-License-Identifier: Apache-2.0

import { t } from "./i18n";

export interface FormatCatalogEntry {
  readonly labelKey: string;
  readonly extension: string;
  readonly mime: string;
}

export interface FormatInfo {
  label: string;
  extension: string;
  mime: string;
}

export const FORMAT_CATALOG: Readonly<Record<string, FormatCatalogEntry>> = Object.freeze({
  // Written, never opened (`isPdfBytes`).
  "application.pdf": Object.freeze({
    labelKey: "format.pdf",
    extension: "pdf",
    mime: "application/pdf",
  }),
  "org.openxmlformats.wordprocessingml.document": Object.freeze({
    labelKey: "format.docx",
    extension: "docx",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  }),
  "org.oasis.opendocument.text": Object.freeze({
    labelKey: "format.odt",
    extension: "odt",
    mime: "application/vnd.oasis.opendocument.text",
  }),
  "application.rtf": Object.freeze({
    labelKey: "format.rtf",
    extension: "rtf",
    mime: "application/rtf",
  }),
  "text.markdown": Object.freeze({
    labelKey: "format.markdown",
    extension: "md",
    mime: "text/markdown",
  }),
  "text.html": Object.freeze({
    labelKey: "format.html",
    extension: "html",
    mime: "text/html",
  }),
  "org.openxmlformats.wordprocessingml.template": Object.freeze({
    labelKey: "format.dotx",
    extension: "dotx",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.template",
  }),
  "org.misty.normalized-json": Object.freeze({
    labelKey: "format.json",
    extension: "json",
    mime: "application/vnd.misty.document+json",
  }),
  "text.plain": Object.freeze({
    labelKey: "format.text",
    extension: "txt",
    mime: "text/plain",
  }),
});

const DOCUMENT_EXTENSION = /\.(docx|dotx|odt|rtf|pdf|json|txt|md|markdown|html|htm)$/i;

export const OPENABLE_EXTENSIONS: Readonly<Record<string, string | null>> = Object.freeze({
  docx: null,
  odt: null,
  rtf: null,
  json: null,
  txt: null,
  md: "text.markdown",
  markdown: "text.markdown",
  html: "text.html",
  htm: "text.html",
});

function extensionOf(name: unknown): string {
  const match = /\.([a-z0-9]+)$/i.exec(String(name || ""));
  return match ? match[1].toLowerCase() : "";
}

export function isOpenableName(name: unknown): boolean {
  return Object.hasOwn(OPENABLE_EXTENSIONS, extensionOf(name));
}

/** Whether `bytes` are a PDF, whatever the file is called: its first five bytes. */
export function isPdfBytes(bytes: Uint8Array): boolean {
  return [0x25, 0x50, 0x44, 0x46, 0x2d].every((byte, at) => bytes[at] === byte);
}

export function importFormatForName(name: unknown): string | null {
  const extension = extensionOf(name);
  return Object.hasOwn(OPENABLE_EXTENSIONS, extension) ? (OPENABLE_EXTENSIONS[extension] ?? null) : null;
}

export function formatLabel(formatId: string): string {
  const key = FORMAT_CATALOG[formatId]?.labelKey;
  if (!key) return formatId;
  const named = t(key);
  return named === key ? formatId : named;
}

export function formatInfo(formatId: string): FormatInfo {
  const entry = FORMAT_CATALOG[formatId];
  if (entry) {
    return { label: formatLabel(formatId), extension: entry.extension, mime: entry.mime };
  }
  return {
    label: formatId,
    extension: "document",
    mime: "application/octet-stream",
  };
}

export function isKnownFormat(formatId: string): boolean {
  return Object.hasOwn(FORMAT_CATALOG, formatId);
}

export function downloadNameForFormat(name: string, extension: string): string {
  return DOCUMENT_EXTENSION.test(name)
    ? name.replace(DOCUMENT_EXTENSION, `.${extension}`)
    : `${name}.${extension}`;
}
