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
    get tablePropertiesPanel() { return el<HTMLElement>("tablePropertiesPanel"); },
  };
}
