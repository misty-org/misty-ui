// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// The compatibility findings: the header chip that counts them, and the dialog
// that says what they are.
//
// `importReportJson` started being reported as a COUNT ("191 import findings")
// and nothing more: the chip was a `<span role="status">` that could not be
// clicked, could not take focus, and no command reached what it counted
// (`desk-11-import-findings.png`). SKILL §1 is explicit that verbatim retention
// is only an advantage over ONLYOFFICE if loss is detected AND reported, and a
// number with nothing behind it reports that something happened without saying
// what — the reader cannot tell a dropped tracked change from a kept settings
// flag. So the chip is a button now, and it opens the findings themselves,
// grouped by what HAPPENED to each, which is the question a reader deciding
// whether to save over the original is actually asking:
//
//   lost          `retentionOutcome: not_retained` — gone from the saved file;
//   refused       `blocked` / `rejected` — refused for safety or limits;
//   approximated  `degraded` and `preserved` — shown approximately, original kept;
//   preserved     `omitted` and `preserved` — kept in the file, not shown here;
//   other         anything the engine adds later, never silently dropped.
//
// Ordered most-serious first. The same chip and dialog serve the export report
// after a save, because the chip already switches phase then.
//
// The dialog is built here rather than authored in `editor.html`, and goes
// through the one modal contract (`modal.mjs`) like every authored one, so
// Escape, the backdrop, the focus trap and focus return are the shared ones and
// `dialog-contract.spec.mjs` holds it to them through the roster. Its words are
// written at OPEN, because it is built while `main.js` is still evaluating —
// before any catalogue exists — and a locale change since must reach it.
//
// Each row says what the finding IS in words a reader shares, with the
// engine's stable id kept beside it, muted, so support can still match it
// (`109` FID-AT-05; the words and the fallback are `findings_catalogue.mjs`).
//
// WORD'S OWN BOOKKEEPING is not content. `sample.docx` opened as "Kept in the
// file, not shown or editable here 183", and 165 of the 183 were revision-save
// ids — a number that told the reader something alarming about nothing they
// would miss. Entries the catalogue DECLARES bookkeeping are therefore listed in
// a collapsed disclosure inside their own kind group — still under the heading
// that says what happened to them, so a dropped thumbnail reads as dropped — and
// are kept out of the headline counts here: the group's total and the chip's.
// (`main.js`'s Save status line still counts them; `show()` returns the headline
// for it to use — `109` FID-FW-01.) They are never hidden: the disclosure is a
// real button with `aria-expanded`, and opening it lists every entry with its
// count.
//
// Complexity: parsing is O(entries) once per open or save; rendering is
// O(entries log entries) per opening (rows are sorted by their words). The
// report is aggregated per feature by the engine, so entries are tens, not one
// per occurrence.
import { activeLocale, n, t } from "./i18n";
import { describeFinding, isBookkeeping } from "./findings_catalogue";
import type { FindingDescription, FindingReportEntry } from "./findings_catalogue";
import { showCompatibilityFindings } from "./save_formats";
import { defineModal } from "./modal";
import type { ModalController, ModalOptions } from "./modal";
import { currentScope, defineLocal, defineSlice, elementOf } from "./scope";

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

/** The groups, most serious first, and the catalogue key each is named by. */
export const FINDING_KINDS: readonly FindingKind[] = Object.freeze([
  Object.freeze({ id: "lost", key: "findings.kind.lost" }),
  Object.freeze({ id: "refused", key: "findings.kind.refused" }),
  // A PDF's reconstruction (`docs/182` P2): what it says about each construct is
  // what the IMPORT did to it, because the original file is never written over
  // and a save to PDF before an edit is that file. So these three are named by
  // the model outcome, not by retention, and only for `pdf.import.*` ids.
  Object.freeze({ id: "pdfOmitted", key: "findings.kind.pdfOmitted" }),
  Object.freeze({ id: "pdfDegraded", key: "findings.kind.pdfDegraded" }),
  Object.freeze({ id: "pdfInferred", key: "findings.kind.pdfInferred" }),
  Object.freeze({ id: "approximated", key: "findings.kind.approximated" }),
  Object.freeze({ id: "preserved", key: "findings.kind.preserved" }),
  Object.freeze({ id: "other", key: "findings.kind.unsorted" }),
]);

/** Which group one report entry belongs to. Retention first: a construct that
 *  was approximated AND not kept is, to a reader, not kept. */
export function findingKind(entry: CompatibilityEntry | null | undefined): string {
  if (String(entry?.feature ?? "").startsWith("pdf.import.")) {
    if (entry?.modelOutcome === "omitted") return "pdfOmitted";
    if (entry?.modelOutcome === "degraded") return "pdfDegraded";
    if (entry?.modelOutcome === "mapped") return "pdfInferred";
  }
  const retention = entry?.retentionOutcome;
  if (retention === "not_retained") return "lost";
  if (retention === "blocked" || retention === "rejected") return "refused";
  // Both remaining groups promise "the original is kept", so both require it.
  if (retention === "preserved" && entry?.modelOutcome === "degraded") return "approximated";
  if (retention === "preserved" && entry?.modelOutcome === "omitted") return "preserved";
  return "other";
}

/** One entry's occurrence count, or 0 for a count that is not a positive safe
 *  integer — the same rule `format_io.mjs`'s `compatibilityOccurrenceCount`
 *  applies, so the chip and the groups can never disagree about one entry. */
function occurrencesOf(entry: CompatibilityEntry | null | undefined): number {
  return Number.isSafeInteger(entry?.occurrences) && entry!.occurrences! > 0 ? entry!.occurrences! : 0;
}

/** The entries of a report, or none. An empty string is "no report", which is
 *  not an error. A report that is not JSON throws; one with no `entries` array
 *  throws when `strict` — the chip's count, where "0 findings" for a malformed
 *  report would claim a clean document (`format_io.mjs`'s
 *  `importFindingCount`) — and groups as nothing otherwise. */
function reportEntries(reportJson: string | null | undefined, strict = false): CompatibilityEntry[] {
  if (!reportJson) return [];
  const report = JSON.parse(reportJson) as { entries?: unknown } | null;
  if (Array.isArray(report?.entries)) return report!.entries as CompatibilityEntry[];
  if (strict) throw new Error("compatibility report has no entries array");
  return [];
}

/**
 * A report's entries grouped by kind, in `FINDING_KINDS` order, empty groups
 * left out.
 *
 * `total` and `entries` are the CONTENT findings — what the group's headline
 * counts. `bookkeeping` holds the entries the catalogue declares Word's own
 * bookkeeping, with their own total, so a group is kept when it holds only
 * bookkeeping: what happened to those entries is still said by the heading
 * they sit under.
 *
 * @param {string} reportJson the engine's `{entries: [...]}`; empty means none.
 * @returns {Array<{id: string, key: string, total: number, entries: object[],
 *   bookkeeping: {total: number, entries: object[]}}>}
 */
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

/**
 * What the chip and the commands count.
 *
 * `headline` is the occurrences a reader would miss — everything but Word's own
 * bookkeeping — and is what the chip prints. `entries` counts every entry,
 * bookkeeping included, and decides whether there is anything to open: a
 * document whose only findings are bookkeeping shows no chip, and its report is
 * still one command away rather than unreachable.
 *
 * @param {string} reportJson
 * @returns {{headline: number, bookkeeping: number, entries: number}}
 */
export function findingTotals(reportJson: string | null | undefined): FindingTotals {
  const totals: FindingTotals = { headline: 0, bookkeeping: 0, entries: 0 };
  for (const entry of reportEntries(reportJson, true)) {
    totals.entries += 1;
    if (isBookkeeping(entry)) totals.bookkeeping += occurrencesOf(entry);
    else totals.headline += occurrencesOf(entry);
  }
  return totals;
}

/** One finding as a row of the dialog shows it, its words already written. */
export interface FindingRowView {
  feature: string;
  uncatalogued: boolean;
  text: string;
  count: string;
  where: string | null;
}

/** One kind group of the dialog: its heading, its headline total (null when it holds only bookkeeping), its rows,
 *  and its bookkeeping disclosure. */
export interface FindingGroupView {
  id: string;
  title: string;
  total: string | null;
  rows: readonly FindingRowView[];
  bookkeeping: { total: string; rows: readonly FindingRowView[] } | null;
}

/** What the compatibility findings dialog renders, written at open (and again on a save while open). */
export const compatFindingsSlice = defineSlice("compatFindings", () => ({
  title: "",
  intro: "",
  close: "",
  closeLabel: "",
  featureId: "",
  bookkeepingLabel: "",
  bookkeepingNote: "",
  pdf: null as { kind: string; title: string; facts: readonly { fact: string; text: string }[]; none: string | null } | null,
  ocr: null as { title: string; state: string; text: string } | null,
  actions: [] as readonly { id: string; label: string; enabled: boolean; reason: string | null }[],
  onlyBookkeeping: null as string | null,
  groups: [] as readonly FindingGroupView[],
  expanded: [] as readonly string[],
}));

/** The dialog's PDF command buttons, for `ui/CompatibilityFindingsDialog.tsx`. */
export const compatFindingsLocal = defineLocal("compatFindings", () => ({ runAction: null as ((id: string) => void) | null }));

export interface CompatibilityAction {
  id: string;
  label: string;
  enabled: boolean;
  reason?: string;
  run(): void;
}

export interface CompatibilityOcr {
  rasterPages?: number;
  hybridPages?: number;
  provider?: string | null;
}

export interface CompatibilityShowOptions {
  origin?: string | null;
  layout?: string | null;
  ocr?: CompatibilityOcr | null;
  actions?: (() => CompatibilityAction[]) | null;
}

interface CompatibilityState {
  reportJson: string;
  phase: string;
  origin: string | null;
  layout: string | null;
  ocr: CompatibilityOcr | null;
  actions: (() => CompatibilityAction[]) | null;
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
  show(reportJson: string | null | undefined, phase: string, options?: CompatibilityShowOptions): number;
  open(): void;
  commands(): CompatibilityCommand[];
}

/**
 * @param {object} io
 * @param {HTMLElement|null} io.chip `#compatibilityStatus`, a button.
 * @param {Function} io.registerModal the modal contract.
 * @param {() => HTMLElement} io.fallbackFocus where focus goes if the chip is gone.
 * @param {Document} [io.view]
 */
export function createCompatibilityFindings(io: CompatibilityFindingsIo): CompatibilityFindings {
  const scope = currentScope();
  const modal = defineModal("compatFindings", {
    initialFocus: () => elementOf(scope, "compatibilityFindingsDialogDone"),
    fallbackFocus: io.fallbackFocus,
  }, scope);
  /** What the chip counts right now. */
  let current: CompatibilityState = {
    reportJson: "",
    phase: "import",
    origin: null,
    layout: null,
    ocr: null,
    actions: null,
    totals: { headline: 0, bookkeeping: 0, entries: 0 },
  };
  /** Whether the dialog has the PDF disclosure to say, findings or none: a
   *  PDF opened for editing, or a flowing document converted from one. */
  const disclosing = () =>
    (current.origin === "pdf" || current.origin === "pdfReflow") && current.phase === "import";
  /** The PDF commands shown, by id, so a press runs the one it shows. */
  let shownActions: CompatibilityAction[] = [];

  /** One finding: its words first, its count, where it is, and the engine's id
   *  last and muted — the thing support matches on, read last by a screen
   *  reader too, after the words. Its `title` says what it is. Not a
   *  visually-hidden label: the modal roster's clipping guard
   *  (`dialog-contract.spec.mjs`) rightly measures a 1px box holding 55px of
   *  text as clipped, and exempting it would blind the guard to real clipping. */
  function findingRow(described: FindingDescription & { text: string }, entry: CompatibilityEntry): FindingRowView {
    return {
      feature: described.feature,
      uncatalogued: !described.known,
      text: described.text,
      count: "×" + n(Number(entry.occurrences) || 0),
      where: described.where ? t(described.where.key, described.where.params) : null,
    };
  }

  /** The rows of a list, ordered by what a reader reads, not by the engine's
   *  id — which is ASCII order and so looks shuffled once it is in words. */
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

  /** What a PDF-origin document IS, said before its findings (`docs/182`,
   *  `docs/131` §16.2): processed here, a reconstruction, the original kept. */
  function pdfDisclosure() {
    const reflowed = current.origin === "pdfReflow";
    // The default open (`docs/182` §4): the PDF rebuilt as a flowing document,
    // its exact layout one command away.
    const flowing = !reflowed && current.layout === "flowing";
    const facts = reflowed
      ? ["findings.pdfReflow.new", "findings.pdfReflow.inferred", "findings.pdfReflow.source", "findings.pdf.local"]
      : flowing
        ? ["findings.pdf.local", "findings.pdfReflow.inferred", "findings.pdfFlowing.keepLayout", "findings.pdfFlowing.save"]
        : ["findings.pdf.local", "findings.pdf.reconstruction", "findings.pdf.original"];
    return {
      kind: reflowed ? "pdfReflowDisclosure" : flowing ? "pdfFlowingDisclosure" : "pdfDisclosure",
      title: t(reflowed || flowing ? "findings.pdfReflow.title" : "findings.pdf.title"),
      facts: facts.map((key) => ({ fact: key.slice(key.lastIndexOf(".") + 1), text: t(key) })),
      none: current.totals.entries === 0 ? t("findings.pdf.none") : null,
    };
  }

  /** What OCR did to a PDF, or could do: said whenever a page is a scan, so
   *  "the text of page 3 is only a picture" is never left for the reader to
   *  discover (`docs/182` §20). */
  function ocrSection() {
    const ocr = current.ocr;
    const scanned = (ocr?.rasterPages ?? 0) + (ocr?.hybridPages ?? 0);
    if (current.origin !== "pdf" || !ocr || scanned === 0) return null;
    return ocr.provider
      ? { title: t("findings.pdf.ocrTitle"), state: "applied", text: t("findings.pdf.ocrApplied", { provider: ocr.provider }) }
      : { title: t("findings.pdf.ocrTitle"), state: "pending", text: t("findings.pdf.ocrPending", { count: n(scanned) }) };
  }

  /** The PDF commands as buttons beside Done. A disabled one keeps its
   *  reason as its title; running one closes this dialog first. */
  function renderActions() {
    shownActions = disclosing() ? current.actions?.() ?? [] : [];
    return shownActions.map((action) => ({
      id: action.id,
      label: action.label,
      enabled: action.enabled,
      reason: !action.enabled && action.reason ? action.reason : null,
    }));
  }

  function render(expanded?: readonly string[]) {
    // The intro is a sentence of two clauses, so it opens the BODY rather than
    // wrapping under the title: a dialog's description is one line (`docs/184`
    // D1, audit DIALOGS-13). It stays the dialog's accessible description.
    compatFindingsSlice.set(scope, {
      title: t("findings.title"),
      intro: t(current.phase === "export" ? "findings.exportIntro" : "findings.importIntro"),
      close: t("findings.close"),
      closeLabel: t("findings.closeLabel"),
      featureId: t("findings.featureId"),
      bookkeepingLabel: t("findings.bookkeeping.label"),
      bookkeepingNote: t("findings.bookkeeping.note"),
      pdf: disclosing() ? pdfDisclosure() : null,
      ocr: disclosing() ? ocrSection() : null,
      actions: renderActions(),
      onlyBookkeeping: current.totals.headline === 0 && current.totals.bookkeeping > 0 ? t("findings.bookkeeping.only") : null,
      // The headline counts what a reader would miss. A group holding only
      // bookkeeping states no number here; its count is on the disclosure.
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

  compatFindingsLocal(scope).runAction = (id) => {
    const action = shownActions.find((candidate) => candidate.id === id);
    if (!action) return;
    modal.close();
    action.run();
  };

  function open() {
    if (current.totals.entries === 0 && !disclosing()) return;
    /** Which kind groups' bookkeeping is open. Reset at every open, kept across a
     *  re-render while open, so a save under an open dialog does not fold what
     *  the reader just unfolded. */
    render([]);
    modal.open();
  }

  io.chip?.addEventListener("click", open);

  return {
    /** Records a report and paints the chip. Returns the HEADLINE count — the
     *  occurrences a reader would miss, Word's own bookkeeping excluded — which
     *  is the number the chip prints and the one a status line should say. */
    show(reportJson: string | null | undefined, phase: string, { origin = null, layout = null, ocr = null, actions = null }: CompatibilityShowOptions = {}) {
      const totals: FindingTotals = reportJson ? findingTotals(reportJson) : { headline: 0, bookkeeping: 0, entries: 0 };
      // An export report keeps the open document's origin and actions: the
      // document is still what it was opened as.
      const keep = phase === "export" ? current : { origin, layout, ocr, actions };
      current = {
        reportJson: reportJson ?? "",
        phase,
        origin: keep.origin,
        layout: keep.layout,
        ocr: keep.ocr,
        actions: keep.actions,
        totals,
      };
      showCompatibilityFindings(io.chip, totals.headline, phase, scope);
      if (modal.isOpen) render();
      return totals.headline;
    },
    open,
    /** The palette / File-page row. Disabled WITH the reason when there is
     *  nothing to show, never removed: a reader who finds no row cannot tell
     *  "nothing was lost" from "this editor does not say". Enabled by ANY
     *  entry, bookkeeping included — a report with no chip is still reachable. */
    commands: (): CompatibilityCommand[] => [
      {
        id: "file.compatibilityReport",
        label: t("findings.command"),
        group: "File",
        kw: "compatibility findings import export report loss lost fidelity check issues conversion",
        enabled: current.totals.entries > 0 || disclosing(),
        disabledReason: t("findings.none"),
        run: open,
      },
    ],
  };
}
