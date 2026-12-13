// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { currentScope, defineLocal, defineSlice, elementOf } from "./scope";

/** The table alignments `#tableAlign` offers, in its order. */
export const TABLE_ALIGNMENTS = ["left", "center", "right"] as const;

/** What the Table properties panel renders: the table's context line, every field's value as typed or as the
 *  table holds it, and the alignment picked (null while none is). `columnWidthNote` is null until a table is
 *  reflected, when the markup's own note shows. */
export const tablePropertiesSlice = defineSlice("tableProperties", () => ({
  context: "",
  caption: "",
  description: "",
  alignment: null as string | null,
  width: "",
  indent: "",
  fixedLayout: false,
  headerRow: false,
  rowHeight: "",
  rowHeightRule: "auto",
  columnWidth: "",
  columnWidthNote: null as string | null,
  cellMargin: "",
  cellSpacing: "",
  formula: "",
}));

/** The panel's handlers, installed by `createTableProps`. */
export const tablePropertiesLocal = defineLocal("tableProperties", () => ({
  change: null as ((target: EventTarget | null) => void) | null,
  close: null as (() => void) | null,
  applyFormula: null as (() => void) | null,
  selectAlignment: null as ((value: string, focus: boolean) => void) | null,
}));

/** The alignment option holding the group's one tab stop: the checked one, else the first. */
export function tableAlignmentStop(alignment: string | null): string {
  return TABLE_ALIGNMENTS.find((value) => value === alignment) ?? TABLE_ALIGNMENTS[0];
}

export function installTablePropertiesWiring() {
  const scope = currentScope();
  const el = <T extends HTMLElement>(name: string): T => elementOf<T>(scope, name)!;
  return {
    get tableAlign() { return el<HTMLElement>("tableAlign"); },
    get tablePropertiesPanel() { return el<HTMLElement>("tablePropertiesPanel"); },
    get tablePropertiesContext() { return el<HTMLElement>("tablePropertiesContext"); },
    get tableColumnWidthNote() { return el<HTMLElement>("tableColumnWidthNote"); },
    get tableHeaderRow() { return el<HTMLInputElement>("tableHeaderRow"); },
    get tableFixedLayout() { return el<HTMLInputElement>("tableFixedLayout"); },
    get tableColumnWidth() { return el<HTMLInputElement>("tableColumnWidth"); },
    get tableWidth() { return el<HTMLInputElement>("tableWidth"); },
    get tableIndent() { return el<HTMLInputElement>("tableIndent"); },
    get tableRowHeight() { return el<HTMLInputElement>("tableRowHeight"); },
    get tableRowHeightRule() { return el<HTMLSelectElement>("tableRowHeightRule"); },
    get tableCellMargin() { return el<HTMLInputElement>("tableCellMargin"); },
    get tableCellSpacing() { return el<HTMLInputElement>("tableCellSpacing"); },
    get tableCaption() { return el<HTMLInputElement>("tableCaption"); },
    get tableDescription() { return el<HTMLInputElement>("tableDescription"); },
    get tableFormula() { return el<HTMLInputElement>("tableFormula"); },
    get tableFormulaApply() { return el<HTMLButtonElement>("tableFormulaApply"); },
  };
}
