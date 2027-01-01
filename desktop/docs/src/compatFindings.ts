// SPDX-License-Identifier: Apache-2.0

import { activeLocale, n, t } from "./i18n";
import { showCompatibilityFindings } from "./saveFormats";
import { defineModal } from "./modal";
import type { ModalController, ModalOptions } from "./modal";
import { currentScope, defineSlice } from "./scope";

export interface FindingReportEntry {
  feature?: string;
  occurrences?: number;
  location?: string;
  [key: string]: unknown;
}

export interface FindingDescription {
  feature: string;
  words: string;
  known: boolean;
  where?: { key: string; params?: Record<string, string | number> } | null;
}

function isBookkeeping(entry: FindingReportEntry | null | undefined): boolean {
  const f = String(entry?.feature ?? "");
  return f.includes("rsid") || f.includes("bookkeeping");
}

function describeFinding(entry: FindingReportEntry): FindingDescription {
  const feature = String(entry.feature ?? "unknown");
  return { feature, words: feature, known: false, where: null };
}

export interface FindingKind {
  readonly id: string;
  readonly key: string;
}

export interface CompatibilityEntry extends FindingReportEntry {
  modelOutcome?: string | null;
  retentionOutcome?: string | null;
}

export interface FindingGroup extends FindingKind {
  total: number;
  entries: CompatibilityEntry[];
  bookkeeping: { total: number; entries: CompatibilityEntry[] };
}

export interface FindingTotals {
  headline: number;
  bookkeeping: number;
  entries: number;
}

export const FINDING_KINDS: readonly FindingKind[] = Object.freeze([
  Object.freeze({ id: "lost", key: "findings.kind.lost" }),
  Object.freeze({ id: "refused", key: "findings.kind.refused" }),
  Object.freeze({ id: "approximated", key: "findings.kind.approximated" }),
  Object.freeze({ id: "preserved", key: "findings.kind.preserved" }),
  Object.freeze({ id: "other", key: "findings.kind.unsorted" }),
]);

export function findingKind(entry: CompatibilityEntry | null | undefined): string {
  const retention = entry?.retentionOutcome;
  if (retention === "not_retained") return "lost";
  if (retention === "blocked" || retention === "rejected") return "refused";
  if (retention === "preserved" && entry?.modelOutcome === "degraded") return "approximated";
  if (retention === "preserved" && entry?.modelOutcome === "omitted") return "preserved";
  return "other";
}

function occurrencesOf(entry: CompatibilityEntry | null | undefined): number {
  return Number.isSafeInteger(entry?.occurrences) && entry!.occurrences! > 0 ? entry!.occurrences! : 0;
}

function reportEntries(reportJson: string | null | undefined, strict = false): CompatibilityEntry[] {
  if (!reportJson) return [];
  const report = JSON.parse(reportJson) as { entries?: unknown } | null;
  if (Array.isArray(report?.entries)) return report!.entries as CompatibilityEntry[];
  if (strict) throw new Error("compatibility report has no entries array");
  return [];
}

export function groupFindings(reportJson: string | null | undefined): FindingGroup[] {
  const groups = new Map<string, FindingGroup>(
    FINDING_KINDS.map((kind): [string, FindingGroup] => [
      kind.id,
      { ...kind, total: 0, entries: [], bookkeeping: { total: 0, entries: [] } },
    ]),
  );
  for (const entry of reportEntries(reportJson)) {
    const group = groups.get(findingKind(entry))!;
    const bucket = isBookkeeping(entry) ? group.bookkeeping : group;
    bucket.total += occurrencesOf(entry);
    bucket.entries.push(entry);
  }
  return [...groups.values()].filter(
    (group) => group.entries.length > 0 || group.bookkeeping.entries.length > 0,
  );
}

export function findingTotals(reportJson: string | null | undefined): FindingTotals {
  const totals: FindingTotals = { headline: 0, bookkeeping: 0, entries: 0 };
  for (const entry of reportEntries(reportJson, true)) {
    totals.entries += 1;
    if (isBookkeeping(entry)) totals.bookkeeping += occurrencesOf(entry);
    else totals.headline += occurrencesOf(entry);
  }
  return totals;
}

export interface FindingRowView {
  feature: string;
  uncatalogued: boolean;
  text: string;
  count: string;
  where: string | null;
}

export interface FindingGroupView {
  id: string;
  title: string;
  total: string | null;
  rows: readonly FindingRowView[];
  bookkeeping: { total: string; rows: readonly FindingRowView[] } | null;
}

export const compatFindingsSlice = defineSlice("compatFindings", () => ({
  title: "",
  intro: "",
  close: "",
  closeLabel: "",
  featureId: "",
  bookkeepingLabel: "",
  bookkeepingNote: "",
  onlyBookkeeping: null as string | null,
  groups: [] as readonly FindingGroupView[],
  expanded: [] as readonly string[],
}));

interface CompatibilityState {
  reportJson: string;
  phase: string;
  totals: FindingTotals;
}

export interface CompatibilityFindingsIo {
  chip: HTMLElement | null;
  registerModal?(element: HTMLElement, options: ModalOptions): ModalController;
  fallbackFocus?: ModalOptions["fallbackFocus"];
  view?: Document;
}

export interface CompatibilityCommand {
  id: string;
  label: string;
  group: string;
  kw: string;
  enabled: boolean;
  disabledReason: string;
  run: () => void;
}

export interface CompatibilityFindings {
  show(reportJson: string | null | undefined, phase: string): number;
  open(): void;
  commands(): CompatibilityCommand[];
}

export function createCompatibilityFindings(io: CompatibilityFindingsIo): CompatibilityFindings {
  const scope = currentScope();
  const modal = defineModal("compatFindings", {
    fallbackFocus: io.fallbackFocus,
  });
  let current: CompatibilityState = {
    reportJson: "",
    phase: "import",
    totals: { headline: 0, bookkeeping: 0, entries: 0 },
  };
  function findingRow(described: FindingDescription & { text: string }, entry: CompatibilityEntry): FindingRowView {
    return {
      feature: described.feature,
      uncatalogued: !described.known,
      text: described.text,
      count: "×" + n(Number(entry.occurrences) || 0),
      where: described.where ? t(described.where.key, described.where.params) : null,
    };
  }

  function findingList(entries: CompatibilityEntry[]): FindingRowView[] {
    const collator = new Intl.Collator(activeLocale());
    return entries
      .map((entry) => {
        const described = describeFinding(entry);
        return { entry, described: { ...described, text: t(described.words) } };
      })
      .sort(
        (a, b) =>
          collator.compare(a.described.text, b.described.text) ||
          (a.described.feature < b.described.feature ? -1 : 1),
      )
      .map(({ entry, described }) => findingRow(described, entry));
  }

  function render(expanded?: readonly string[]) {
    compatFindingsSlice.set(scope, {
      title: t("findings.title"),
      intro: t(current.phase === "export" ? "findings.exportIntro" : "findings.importIntro"),
      close: t("findings.close"),
      closeLabel: t("findings.closeLabel"),
      featureId: t("findings.featureId"),
      bookkeepingLabel: t("findings.bookkeeping.label"),
      bookkeepingNote: t("findings.bookkeeping.note"),
      onlyBookkeeping: current.totals.headline === 0 && current.totals.bookkeeping > 0 ? t("findings.bookkeeping.only") : null,
      groups: groupFindings(current.reportJson).map((group) => ({
        id: group.id,
        title: t(group.key),
        total: group.entries.length > 0 ? n(group.total) : null,
        rows: group.entries.length > 0 ? findingList(group.entries) : [],
        bookkeeping: group.bookkeeping.entries.length > 0
          ? { total: n(group.bookkeeping.total), rows: findingList(group.bookkeeping.entries) }
          : null,
      })),
      ...(expanded ? { expanded } : {}),
    });
  }

  function open() {
    if (current.totals.entries === 0) return;
    render([]);
    modal.open();
  }

  io.chip?.addEventListener("click", open);

  return {
    show(reportJson: string | null | undefined, phase: string) {
      const totals: FindingTotals = reportJson ? findingTotals(reportJson) : { headline: 0, bookkeeping: 0, entries: 0 };
      current = { reportJson: reportJson ?? "", phase, totals };
      showCompatibilityFindings(io.chip, totals.headline, phase, scope);
      if (modal.isOpen) render();
      return totals.headline;
    },
    open,
    commands: (): CompatibilityCommand[] => [
      {
        id: "file.compatibilityReport",
        label: t("findings.command"),
        group: "File",
        kw: "compatibility findings import export report loss lost fidelity check issues conversion",
        enabled: current.totals.entries > 0,
        disabledReason: t("findings.none"),
        run: open,
      },
    ],
  };
}
