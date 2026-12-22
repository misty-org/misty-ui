// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice
// Check accessibility: Word's Review ▸ Check Accessibility, over our own
// accessibility projection (HF-064).
//
// The editor made ITSELF accessible — the off-screen mirror, the roles, the
// announced changes — and never audited the document being written. Word's
// Accessibility Checker does: it lists Errors (missing alternative text,
// missing table header) and Warnings (skipped heading levels, merged cells,
// blank table rows) and takes the reader to each one. ONLYOFFICE has no checker
// at all (`docs/105` §4), so this is judged against Word.
//
// THE SOURCE IS THE PROJECTION A SCREEN READER GETS. `accessibilityTreeWindow`
// is exactly what assistive technology is handed — headings with levels,
// pictures with their alt text or none, tables with their header rows and cell
// spans — so a finding here is a finding about what a screen-reader user will
// actually meet, not about a second reading of the model that could disagree
// with it. Its parallel `nodes` array names the body block each finding came
// from, which is what Go to moves the caret to.
//
// CONTRAST is the one rule the projection cannot answer, because a screen
// reader is handed no colours. The engine grades it instead
// (`accessibilityContrastFindings`, `crates/misty-docs-wasm/src/
// accessibility_check.rs`): WCAG 2.1 §1.4.3's 4.5:1, or 3:1 for large text,
// against the highlight, shading, cell fill or page colour actually behind each
// run. Word files it as a warning ("Hard-to-read text contrast"), and so does
// this.
//
// NOT CHECKED, and said rather than implied: hyperlink text ("click here"),
// which the projection does not carry; theme and automatic text colours, and
// text outside the body, which the contrast rule does not grade (that module's
// comment says why); and blocks inside a collapsed heading, which the projection
// omits by design (ADR-049) — the dialog says so when the document has a fold.
//
// COST: one O(document) projection walk per check, on request only, never per
// keystroke.
import type { WasmDocument } from "../pkg/misty_docs_wasm";
import { t } from "./i18n";
import { defineModal } from "./modal";
import { commit, currentScope, defineLocal, defineSlice, elementOf, type DocsScope } from "./scope";

export type A11yFindingSeverity = "error" | "warning";

export interface A11yFindingWhere {
  picture?: number;
  table?: number;
  caption?: unknown;
  heading?: string;
  from?: number;
  to?: number;
  text?: string;
  ratio?: number;
}

export interface A11yFinding {
  severity: A11yFindingSeverity;
  rule: string;
  node: string | null;
  offset?: number;
  where: A11yFindingWhere;
}

export interface A11yCheckCell {
  text?: unknown;
  colSpan?: number;
  rowSpan?: number;
  checkboxes?: readonly unknown[];
}

export interface A11yCheckBlock {
  kind?: unknown;
  alt?: unknown;
  level?: unknown;
  text?: unknown;
  rows?: unknown;
  caption?: unknown;
  headerRows?: readonly unknown[];
}

export interface A11yContrastRow {
  node?: string;
  offset?: unknown;
  text?: unknown;
  ratio?: unknown;
}

export interface AccessibilityCheckerIo {
  getDoc: () => WasmDocument | null;
  goTo: (node: string, offset?: number) => boolean;
  setStatus: (text: string, kind?: string) => void;
  fallbackFocus: () => HTMLElement | null;
}

export interface AccessibilityChecker {
  open: () => void;
  run: () => A11yFinding[] | null;
}

/** One finding as the dialog lists it: its words already written, and where Go to goes. */
export interface A11yFindingView {
  severity: A11yFindingSeverity;
  severityText: string;
  title: string;
  where: string;
  fix: string;
  goToLabel: string | null;
}

/** What the Accessibility check dialog renders. */
export const a11yCheckSlice = defineSlice("a11yCheck", () => ({
  summary: "",
  foldNoteHidden: true,
  findings: [] as readonly A11yFindingView[],
}));

/** The installed checker, so every surface reaches the ONE opener: ESM gives one
 *  instance of this module, the shape `popover_manager.mjs` uses. */
const installedLocal = defineLocal("a11yCheck", () => ({
  installed: null as AccessibilityChecker | null,
  goTo: null as ((index: number) => void) | null,
}));

/** The dialog's Go to buttons, for `ui/A11yCheckDialog.tsx`. */
export function a11yCheckGoTo(scope: DocsScope, index: number): void {
  installedLocal(scope).goTo?.(index);
}

/** Opens the check — the palette's and the menu's way in. */
export function openAccessibilityCheck(scope: DocsScope = currentScope()) {
  installedLocal(scope).installed?.open();
}

/** Severity order, Word's: errors first. */
const SEVERITY: Readonly<Record<A11yFindingSeverity, number>> = Object.freeze({ error: 0, warning: 1 });

/**
 * The findings for a projection, in document order within each severity.
 *
 * Pure: `blocks` is `accessibilityTreeWindow`'s `blocks`, `nodes` its parallel
 * owner ids. Each finding is `{severity, rule, node, where}`; `where` is the
 * data a sentence is built from (`{picture}`, `{table, caption}`, or
 * `{heading, from, to}`), so this module's caller decides the words.
 *
 * O(blocks + table cells).
 *
 * @param {ReadonlyArray<object>} blocks
 * @param {ReadonlyArray<string>} [nodes]
 * @returns {Array<{severity: "error"|"warning", rule: string, node: string|null, where: object}>}
 */
export function checkAccessibility(
  blocks: ReadonlyArray<A11yCheckBlock | null | undefined>,
  nodes: ReadonlyArray<string> = [],
): A11yFinding[] {
  const out: A11yFinding[] = [];
  let picture = 0;
  let table = 0;
  let lastLevel = 0;
  blocks.forEach((block, i) => {
    const node = nodes[i] ?? null;
    switch (block?.kind) {
      case "image": {
        picture += 1;
        if (!String(block!.alt ?? "").trim()) {
          out.push({ severity: "error", rule: "missingAlt", node, where: { picture } });
        }
        break;
      }
      case "heading": {
        const level = Number(block!.level) || 1;
        // Word's rule: a heading may go DOWN any number of levels, and up one at
        // a time. The first heading may be any level after a title.
        if (lastLevel > 0 && level > lastLevel + 1) {
          out.push({
            severity: "warning",
            rule: "headingSkip",
            node,
            where: { heading: String(block!.text ?? ""), from: lastLevel, to: level },
          });
        }
        lastLevel = level;
        break;
      }
      case "table": {
        table += 1;
        const rows: A11yCheckCell[][] = Array.isArray(block!.rows) ? (block!.rows as A11yCheckCell[][]) : [];
        const where = { table, caption: block!.caption ?? "" };
        if (rows.length > 1 && !((block!.headerRows?.length ?? 0) > 0)) {
          out.push({ severity: "error", rule: "tableHeader", node, where });
        }
        if (rows.some((row) => row.some((cell) => (cell.colSpan ?? 1) > 1 || (cell.rowSpan ?? 1) > 1))) {
          out.push({ severity: "warning", rule: "mergedCells", node, where });
        }
        if (rows.some((row) => row.length > 0 && row.every((cell) => !String(cell.text ?? "").trim() && !((cell.checkboxes?.length ?? 0) > 0)))) {
          out.push({ severity: "warning", rule: "emptyRow", node, where });
        }
        break;
      }
      default:
        break;
    }
  });
  return out
    .map((finding, order) => ({ finding, order }))
    .sort((a, b) => SEVERITY[a.finding.severity] - SEVERITY[b.finding.severity] || a.order - b.order)
    .map(({ finding }) => finding);
}

/**
 * The engine's contrast findings as checker findings: Word's "Hard-to-read
 * text contrast", a warning. Pure. O(findings).
 *
 * @param {ReadonlyArray<{node: string, offset: number, text: string, ratio: number}>} rows
 */
export function contrastFindings(rows: ReadonlyArray<A11yContrastRow> | null | undefined): A11yFinding[] {
  return (rows ?? []).map((row) => ({
    severity: "warning" as const,
    rule: "lowContrast",
    node: row.node ?? null,
    offset: Number(row.offset) || 0,
    where: { text: String(row.text ?? ""), ratio: Number(row.ratio) || 0 },
  }));
}

/** Findings from both sources, errors first, each source in document order. */
export function mergeFindings(...lists: A11yFinding[][]): A11yFinding[] {
  return lists
    .flat()
    .map((finding, order) => ({ finding, order }))
    .sort((a, b) => SEVERITY[a.finding.severity] - SEVERITY[b.finding.severity] || a.order - b.order)
    .map(({ finding }) => finding);
}

/** The sentence naming where a finding is. */
function whereText(finding: A11yFinding): string {
  const w = finding.where;
  if (w.picture != null) return t("a11yCheck.where.picture", { n: String(w.picture) });
  if (w.table != null) {
    const label = t("a11yCheck.where.table", { n: String(w.table) });
    return w.caption ? `${label} — ${String(w.caption)}` : label;
  }
  if (w.heading != null) return `“${w.heading}”`;
  if (w.ratio != null) return t("a11yCheck.where.contrast", { text: w.text, ratio: w.ratio!.toFixed(2) });
  return "";
}

/** The rule's title and its fix, through literal keys the extractor can read. */
function ruleText(rule: string): [string, string] {
  switch (rule) {
    case "missingAlt":
      return [t("a11yCheck.rule.missingAlt"), t("a11yCheck.fix.missingAlt")];
    case "tableHeader":
      return [t("a11yCheck.rule.tableHeader"), t("a11yCheck.fix.tableHeader")];
    case "headingSkip":
      return [t("a11yCheck.rule.headingSkip"), t("a11yCheck.fix.headingSkip")];
    case "mergedCells":
      return [t("a11yCheck.rule.mergedCells"), t("a11yCheck.fix.mergedCells")];
    case "emptyRow":
      return [t("a11yCheck.rule.emptyRow"), t("a11yCheck.fix.emptyRow")];
    case "lowContrast":
      return [t("a11yCheck.rule.lowContrast"), t("a11yCheck.fix.lowContrast")];
    default:
      return [rule, ""];
  }
}

/**
 * Wires the Accessibility check dialog.
 *
 * @param {object} io
 * @param {() => object|null} io.getDoc
 * @param {(node: string, offset?: number) => boolean} io.goTo puts the caret in
 *        a body block — a table's or a block control's first paragraph — and
 *        answers false when there is nowhere it can go
 * @param {(text: string, kind?: string) => void} io.setStatus
 * @param {() => Element|null} io.fallbackFocus
 * @returns {{open: () => void, run: () => Array<object>|null}}
 */
export function createAccessibilityChecker(io: AccessibilityCheckerIo): AccessibilityChecker {
  const scope = currentScope();
  // Word's pane opens on the first finding; with none, on Close. Marked so the
  // dialog contract can name the element without knowing the findings.
  const modal = defineModal("a11yCheck", {
    initialFocus: () => elementOf(scope, "a11yCheckFirstGo") ?? elementOf(scope, "a11yCheckDone"),
    fallbackFocus: io.fallbackFocus,
    defaultAction: () => modal.close("done"),
  }, scope);
  let shown: A11yFinding[] = [];

  /** The whole projection, then the findings. Null without a document. */
  function run() {
    const doc = io.getDoc();
    if (!doc) return null;
    const head = JSON.parse(doc.accessibilityTreeWindow(0, 0));
    const all = JSON.parse(doc.accessibilityTreeWindow(0, Math.max(0, Number(head.total) || 0)));
    let contrast: A11yContrastRow[] = [];
    try {
      contrast = JSON.parse(doc.accessibilityContrastFindings?.() ?? "[]");
    } catch {
      contrast = [];
    }
    return mergeFindings(checkAccessibility(all.blocks ?? [], all.nodes ?? []), contrastFindings(contrast));
  }

  function render(findings: A11yFinding[], foldNoteHidden: boolean) {
    const errors = findings.filter((f) => f.severity === "error").length;
    const warnings = findings.length - errors;
    const summary = findings.length
      ? t("a11yCheck.summary", { errors: String(errors), warnings: String(warnings) })
      : t("a11yCheck.none");
    const views = findings.map((finding): A11yFindingView => {
      const [title, fix] = ruleText(finding.rule);
      const where =
        finding.rule === "headingSkip"
          ? `${whereText(finding)} — ${t("a11yCheck.where.levels", { from: String(finding.where.from), to: String(finding.where.to) })}`
          : whereText(finding);
      return {
        severity: finding.severity,
        severityText: finding.severity === "error" ? t("a11yCheck.severity.error") : t("a11yCheck.severity.warning"),
        title,
        where,
        fix,
        // Every finding with a place has a Go to; a table's goes to its first
        // cell, which is where Word's checker puts the selection too.
        goToLabel: finding.node ? t("a11yCheck.goToNamed", { name: `${title}, ${where}` }) : null,
      };
    });
    shown = findings;
    commit(() => a11yCheckSlice.set(scope, { summary, foldNoteHidden, findings: views }));
  }

  function goTo(index: number) {
    const finding = shown[index];
    if (!finding?.node) return;
    if (io.goTo(finding.node, finding.offset ?? 0)) modal.close("goTo");
    else io.setStatus(t("a11yCheck.goToUnavailable"), "error");
  }

  function open() {
    const doc = io.getDoc();
    if (!doc) {
      io.setStatus(t("command.needsDocument"), "error");
      return;
    }
    const findings = run() ?? [];
    let folded = 0;
    try {
      folded = (JSON.parse(doc.foldState()).folded ?? []).length;
    } catch {
      folded = 0;
    }
    render(findings, folded === 0);
    modal.open();
  }

  const installed: AccessibilityChecker = { open, run };
  installedLocal(scope).installed = installed;
  installedLocal(scope).goTo = goTo;
  return installed;
}
