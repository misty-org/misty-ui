// SPDX-License-Identifier: Apache-2.0

import { useScope } from "../src/scope";
import { openFileFromInput } from "../src/editor.core";
import { FormulaBar } from "./FormulaBar";
import { SheetBar } from "./SheetBar";
import { SheetsBanners } from "./SheetsBanners";
import { SheetsChrome } from "./SheetsChrome";
import { SheetsModalHost } from "./SheetsModalHost";
import { SkipLink } from "./SkipLink";
import { StatusBar } from "./StatusBar";
import { WorkArea } from "./WorkArea";

export function EditorMarkup() {
  const scope = useScope();

  return (
    <>
      <SkipLink />
      <input
        type="file"
        hidden
        aria-label="Open workbook"
        ref={(el) => {
          scope.surface.fileInput = el;
        }}
        onChange={async (e) => {
          const input = e.currentTarget;
          const file = input.files?.[0];
          if (!file) return;
          await openFileFromInput(file);
          input.value = "";
        }}
      />
      <SheetsChrome />
      <SheetsBanners />
      <FormulaBar />
      <WorkArea />
      <SheetBar />
      <StatusBar />
      <SheetsModalHost />
    </>
  );
}
