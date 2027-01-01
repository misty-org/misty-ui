// SPDX-License-Identifier: Apache-2.0

import type { WasmDocument } from "../pkg/misty_docs_wasm";

const TOC_STYLE = /^(?:toc|contents|tabledescontenidos|index)\s*([1-9]|10)$/;

export function isTocEntryStyle(name: unknown): boolean {
  if (typeof name !== "string" || name === "") return false;
  return TOC_STYLE.test(name.trim().toLowerCase().replace(/\s+/g, " "));
}

const PAGE_FIELD = /^[\s.…·_-]*(?:[0-9]+|[ivxlcdm]+)[\s.]*$/iu;

const NUMBERING_ONLY = /^\s*(?:[0-9]+|[ivxlcdm]+|[a-z])(?:[.)]|\.[0-9]+)*[.)]?\s*$/iu;

export function tocEntryLabel(text: unknown): string {
  if (typeof text !== "string") return "";
  if (text.includes("\t")) {
    const fields = text.split("\t");
    const withoutPage = fields.slice(0, -1).join(" ").trim();
    if (
      fields.length > 1 &&
      PAGE_FIELD.test(fields[fields.length - 1]) &&
      withoutPage !== "" &&
      !NUMBERING_ONLY.test(withoutPage)
    ) {
      fields.pop();
    }
    return fields.join(" ").replace(/\s+/gu, " ").trim();
  }
  let label = text;
  label = label.replace(/[.…·_\-\s]{3,}\d*\s*$/u, "");
  label = label.replace(/\s+\d+\s*$/u, "");
  return label.trim();
}

function key(text: unknown): string {
  return String(text ?? "")
    .replace(/[   ]/gu, " ")
    .trim()
    .replace(/\s+/gu, " ")
    .toLowerCase();
}

export function buildHeadingIndex(rows: readonly unknown[] | null | undefined): Map<string, string> {
  const index = new Map<string, string>();
  for (const row of rows ?? []) {
    const parts = String(row).split("\t");
    if (parts.length < 4) continue;
    const node = parts[1];
    const k = key(parts.slice(3).join("\t"));
    if (k !== "" && !index.has(k)) index.set(k, node);
  }
  return index;
}

export function buildHeadingLabels(rows: readonly unknown[] | null | undefined): Map<string, string> {
  const labels = new Map<string, string>();
  for (const row of rows ?? []) {
    const parts = String(row).split("\t");
    if (parts.length < 4) continue;
    const text = parts.slice(3).join("\t").trim();
    if (text !== "" && !labels.has(parts[1])) labels.set(parts[1], text);
  }
  return labels;
}

export function resolveTocTarget(index: Map<string, string> | null | undefined, text: unknown): string | null {
  if (!index || index.size === 0) return null;
  const label = tocEntryLabel(text);
  if (label === "") return null;
  const exact = index.get(key(label));
  if (exact) return exact;
  const unnumbered = label.replace(/^\s*(?:\d+[.)]?)(?:\.\d+)*[.)]?\s+/u, "");
  if (unnumbered !== label) {
    const hit = index.get(key(unnumbered));
    if (hit) return hit;
  }
  return null;
}

export function hasTableOfContents(instructions: readonly unknown[] | null | undefined): boolean {
  for (const row of instructions ?? []) {
    const instruction = String(row).split("\t").slice(1).join("\t");
    if (/(^|\s)TOC(\s|$)/i.test(instruction)) return true;
  }
  return false;
}

export type TocNavigatorDocument = Pick<
  WasmDocument,
  "fieldRangeEntries" | "paragraphStyleAt" | "paragraphLength" | "copyText" | "documentOutline"
>;

export interface TocNavigatorHost {
  doc(): TocNavigatorDocument | null;
  revision(): string | number;
}

export interface TocTarget {
  node: string;
  label: string;
}

export interface TocNavigator {
  targetAt(node: string | null | undefined, offset?: number | null): TocTarget | null;
  headingAt(node: string | null | undefined): string | null;
}

export function createTocNavigator(host: TocNavigatorHost): TocNavigator {
  let index: Map<string, string> | null = null;
  let indexAt: string | number | null = null;
  let labels: Map<string, string> | null = null;
  let labelsAt: string | number | null = null;
  let present = false;
  let presentAt: string | number | null = null;

  function hasToc(): boolean {
    const doc = host.doc();
    if (!doc) return false;
    if (presentAt !== host.revision()) {
      present = hasTableOfContents(doc.fieldRangeEntries());
      presentAt = host.revision();
    }
    return present;
  }

  return {
    targetAt(node: string | null | undefined, offset: number | null = null): TocTarget | null {
      const doc = host.doc();
      if (!node || !doc || !hasToc()) return null;
      if (!isTocEntryStyle(doc.paragraphStyleAt(node))) return null;
      const length = doc.paragraphLength(node);
      if (offset !== null && offset >= length) return null;
      const text = doc.copyText(node, 0, node, length);
      if (indexAt !== host.revision()) {
        index = buildHeadingIndex(doc.documentOutline());
        indexAt = host.revision();
      }
      const target = resolveTocTarget(index, text);
      return target ? { node: target, label: tocEntryLabel(text) } : null;
    },

    headingAt(node: string | null | undefined): string | null {
      const doc = host.doc();
      if (!node || !doc) return null;
      if (labelsAt !== host.revision()) {
        labels = buildHeadingLabels(doc.documentOutline());
        labelsAt = host.revision();
      }
      return labels?.get(String(node)) ?? null;
    },
  };
}
