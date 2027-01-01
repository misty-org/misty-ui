// SPDX-License-Identifier: Apache-2.0

export interface TablePropertiesForm {
  width: HTMLInputElement;
  indent: HTMLInputElement;
  columnWidth: HTMLInputElement;
  rowHeight: HTMLInputElement;
  rowHeightRule: HTMLSelectElement;
  cellMargin: HTMLInputElement;
  cellSpacing: HTMLInputElement;
  fixedLayout: HTMLInputElement;
  headerRow: HTMLInputElement;
  caption: HTMLInputElement | HTMLTextAreaElement;
  description: HTMLInputElement | HTMLTextAreaElement;
}

export interface TablePropertiesPatchContext {
  alignment: string;
  current: Record<string, unknown>;
  inchesToTwips: (value: string) => number;
  signedInchesToTwips: (value: string) => number;
  rowHeightRequired: string;
}

const MEASURED: readonly ("width" | "indent" | "columnWidth" | "rowHeight" | "cellMargin" | "cellSpacing")[] = Object.freeze([
  "width",
  "indent",
  "columnWidth",
  "rowHeight",
  "cellMargin",
  "cellSpacing",
]);

export function tablePropertiesPatch(
  form: TablePropertiesForm,
  context: TablePropertiesPatchContext,
): Record<string, unknown> | null {
  const measured = MEASURED.map((name) => form[name]).filter((input) => input && !input.disabled);
  for (const input of measured) {
    input.setCustomValidity("");
    if (!input.checkValidity()) {
      input.reportValidity();
      input.focus();
      return null;
    }
  }
  if (form.rowHeightRule.value !== "auto" && form.rowHeight.value.trim() === "") {
    form.rowHeight.setCustomValidity(context.rowHeightRequired);
    form.rowHeight.reportValidity();
    form.rowHeight.focus();
    return null;
  }

  const next = {
    alignment: context.alignment,
    tableWidthTwips: context.inchesToTwips(form.width.value),
    tableIndentTwips: context.signedInchesToTwips(form.indent.value),
    fixedLayout: form.fixedLayout.checked,
    headerRow: form.headerRow.checked,
    columnWidthTwips: context.inchesToTwips(form.columnWidth.value),
    rowHeightTwips:
      form.rowHeightRule.value === "auto" ? -1 : context.inchesToTwips(form.rowHeight.value),
    rowHeightRule: form.rowHeightRule.value,
    cellMarginTwips: context.inchesToTwips(form.cellMargin.value),
    cellSpacingTwips: context.inchesToTwips(form.cellSpacing.value),
    caption: form.caption.value,
    description: form.description.value,
  };
  const patch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(next)) {
    if (key === "columnWidthTwips" && form.columnWidth.disabled) continue;
    if (value !== context.current[key]) patch[key] = value;
  }
  if ("rowHeightTwips" in patch || "rowHeightRule" in patch) {
    patch.rowHeightTwips = next.rowHeightTwips;
    patch.rowHeightRule = next.rowHeightRule;
  }
  return patch;
}
