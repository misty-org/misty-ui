import React from "react";
import { EditorErrorList, type EditorDiagnosticItem } from "../../../src";

export const meta = {
  name: "EditorErrorList",
  file: "patterns/editor/EditorErrorList.tsx",
  about: "Grouped language server diagnostics list with severity filters and jump-to-line rows.",
  wide: true,
  order: 73,
};

const SAMPLE_ITEMS: EditorDiagnosticItem[] = [
  {
    id: "1",
    path: "src/editor/lsp.ts",
    line: 42,
    column: 12,
    severity: "error",
    message: "Property 'rootUri' is missing in type 'ServerOptions'.",
    source: "ts",
    code: "TS2741",
  },
  {
    id: "2",
    path: "src/editor/lsp.ts",
    line: 88,
    column: 5,
    severity: "warning",
    message: "'timeout' is declared but its value is never read.",
    source: "ts",
    code: "TS6133",
  },
  {
    id: "3",
    path: "crates/project/src/lsp.rs",
    line: 19,
    column: 9,
    severity: "info",
    message: "Consider deriving Clone for LspStatus.",
    source: "rust-analyzer",
  },
];

export default function Example() {
  return (
    <div className="h-[260px] w-full">
      <EditorErrorList items={SAMPLE_ITEMS} onSelect={() => undefined} />
    </div>
  );
}
