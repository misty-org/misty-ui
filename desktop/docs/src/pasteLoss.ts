// SPDX-License-Identifier: Apache-2.0

import { list, t } from "./i18n";

interface Family {
  key: string;
  label: () => string;
}

const FAMILIES: Family[] = [
  { key: "bookmark", label: () => t("paste.loss.bookmark") },
  { key: "comment", label: () => t("paste.loss.comment") },
  { key: "note", label: () => t("paste.loss.note") },
  { key: "fieldRange", label: () => t("paste.loss.fieldRange") },
  { key: "trackedMove", label: () => t("paste.loss.trackedMove") },
  { key: "sectionBreak", label: () => t("paste.loss.sectionBreak") },
  { key: "embeddedObject", label: () => t("paste.loss.embeddedObject") },
];

export function pasteLossMessage(kinds: readonly string[] | undefined | null): string | null {
  if (!Array.isArray(kinds) || kinds.length === 0) return null;
  const wanted = new Set(kinds);
  const named = FAMILIES.filter((family) => wanted.has(family.key));
  if (!named.length) return null;
  return t("paste.loss", { items: list(named.map((family) => family.label())) });
}

export function insertFileLossMessage(kinds: readonly string[] | undefined | null, name: string): string | null {
  if (!Array.isArray(kinds) || kinds.length === 0) return null;
  const wanted = new Set(kinds);
  const named = FAMILIES.filter((family) => wanted.has(family.key));
  if (!named.length) return null;
  return t("insertFile.loss", { name, items: list(named.map((family) => family.label())) });
}

const STRUCTURE_FAMILIES: Family[] = [
  { key: "heading", label: () => t("paste.flattened.heading") },
  { key: "list", label: () => t("paste.flattened.list") },
  { key: "table", label: () => t("paste.flattened.table") },
];

export interface StructuredFragment {
  blocks?: Array<{ kind: string; list?: unknown; heading?: unknown }>;
}

export function structureFamilies(fragment: StructuredFragment | null | undefined): string[] {
  const found = new Set<string>();
  for (const block of fragment?.blocks ?? []) {
    if (block.kind === "table") found.add("table");
    else if (block.heading) found.add("heading");
    else if (block.list) found.add("list");
  }
  return STRUCTURE_FAMILIES.filter((family) => found.has(family.key)).map((family) => family.key);
}

export interface ExternalPasteLoss {
  flattened?: readonly string[];
  pictures?: boolean;
}

export function externalPasteLossMessage({ flattened = [], pictures = false }: ExternalPasteLoss = {}): string | null {
  const wanted = new Set(flattened);
  const named = STRUCTURE_FAMILIES.filter((family) => wanted.has(family.key));
  const sentences: string[] = [];
  if (named.length) sentences.push(t("paste.flattened", { items: list(named.map((family) => family.label())) }));
  if (pictures) sentences.push(t("paste.dropped.pictures"));
  return sentences.length ? sentences.join(" ") : null;
}
