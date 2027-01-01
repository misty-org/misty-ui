// SPDX-License-Identifier: Apache-2.0

import type { EditResult, WasmDocument } from "../pkg/misty_docs_wasm";
import { CHART_TYPE_GROUPS, CHART_TYPE_KEYS } from "./chartCommands";
import type { ChartTranslate } from "./chartCommands";

export const DEFAULT_CHART_KIND = "column";

export function chartInsertFailure(err: unknown): string {
  const text = typeof err === "string" ? err : ((err as { message?: string } | null | undefined)?.message ?? "");
  return text.trim() === "" ? "Could not insert the chart." : text;
}

export interface InsertChartAtCaretOptions {
  doc: Pick<WasmDocument, "insertChart"> | null;
  caret: { node: string; offset: number } | null | undefined;
  blocked: () => boolean;
  suggesting: () => boolean;
  status: (text: string, kind: string) => void;
  apply: (result: EditResult) => Promise<unknown>;
  kind?: string;
}

export interface InsertChartTypeCommand {
  id: string;
  label: string;
  group: string;
  enabled: boolean;
  run: () => unknown;
}

export async function insertChartAtCaret({
  doc,
  caret,
  blocked,
  suggesting,
  status,
  apply,
  kind = DEFAULT_CHART_KIND,
}: InsertChartAtCaretOptions): Promise<boolean> {
  if (!doc || !caret || blocked()) return false;
  if (suggesting()) {
    status("Inserting a chart cannot be tracked yet; switch to Editing", "error");
    return false;
  }
  try {
    await apply(doc.insertChart(caret.node, caret.offset, kind));
  } catch (err) {
    status(chartInsertFailure(err), "error");
    return false;
  }
  return true;
}

export function insertChartTypeCommands(t: ChartTranslate, insert: (kind: string) => unknown): InsertChartTypeCommand[] {
  return CHART_TYPE_GROUPS.flatMap((group) =>
    group.kinds.map((kind) => ({
      id: `insert.chart.${kind}`,
      label: t(CHART_TYPE_KEYS[kind] ?? "chart.kind.column"),
      group: group.key,
      enabled: true,
      run: () => insert(kind),
    })),
  );
}
