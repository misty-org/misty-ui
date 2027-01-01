// SPDX-License-Identifier: Apache-2.0

export interface FieldKind {
  kind: string;
  label: string;
  icon: string;
  kw: string;
  note: string;
}

export const FIELD_KINDS: FieldKind[] = [
  { kind: "page", label: "Page number", icon: "tag", kw: "page number current", note: "Current page number" },
  { kind: "numpages", label: "Number of pages", icon: "tag", kw: "number of pages count total", note: "Total page count" },
  { kind: "date", label: "Date", icon: "calendar_today", kw: "date today", note: "Today’s date" },
  { kind: "time", label: "Time", icon: "schedule", kw: "time clock now", note: "Current time" },
  { kind: "filename", label: "File name", icon: "description", kw: "file name filename document", note: "This document’s file name" },
  { kind: "author", label: "Author", icon: "person", kw: "author name creator", note: "The active author" },
];

const LABELS = new Map(FIELD_KINDS.map((f) => [f.kind, f.label]));

export function fieldLabel(kind: string): string {
  return LABELS.get(kind) ?? "field";
}

export function fieldResultText(kind: string, { fileName = "", authorName = "" }: { fileName?: string; authorName?: string } = {}): string | undefined {
  switch (kind) {
    case "date":
      return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date());
    case "time":
      return new Intl.DateTimeFormat(undefined, { timeStyle: "medium" }).format(new Date());
    case "filename":
      return fileName;
    case "author":
      return authorName.trim() || "You";
    default:
      return undefined;
  }
}
