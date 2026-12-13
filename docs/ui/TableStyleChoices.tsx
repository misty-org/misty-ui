// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { formattingHooks, NO_TABLE_STYLE, tableStylesSlice } from "../src/editor_formatting";
import { useScope, useSlice } from "../src/scope";

/** The table style chooser's rows (`#tableStyleMenu`), from `tableStylesSlice` (`editor_formatting.ts`): the clear
 *  row, then one row per table style the document defines. Nothing until the styles are first listed. */
export function TableStyleChoices() {
  const scope = useScope();
  const styles = useSlice(tableStylesSlice, (state) => state.styles);
  if (!styles) return null;
  const choose = (style: string) => formattingHooks(scope).chooseTableStyle(style);
  return (
    <>
      <button type="button" className="table-style-choice table-style-clear" data-table-style="" onClick={() => choose("")}>
        {NO_TABLE_STYLE}
      </button>
      {styles.map((style) => (
        <button key={style} type="button" className="table-style-choice" data-table-style={style} onClick={() => choose(style)}>
          <span className="table-style-swatch" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>{style}</span>
        </button>
      ))}
    </>
  );
}
