// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { useScope, useSlice } from "../src/scope";
import { tableLookBoxChanged, tableToolsSlice } from "../src/table_tools";

/** One of the Table properties panel's six style option boxes, from `tableToolsSlice` (`table_tools.ts`). Its
 *  native `change` stops at the box: the panel commits its own fields on change, and these six are not among them. */
export function TableLookBox({ option }: { option: string }) {
  const scope = useScope();
  const checked = useSlice(tableToolsSlice, (state) => !!state.look[option]);
  const ref = useCallback((box: HTMLInputElement | null) => {
    if (!box) return;
    const stop = (event: Event) => event.stopPropagation();
    box.addEventListener("change", stop);
    return () => box.removeEventListener("change", stop);
  }, []);
  return <input ref={ref} type="checkbox" data-table-look={option} checked={checked} onChange={(e) => tableLookBoxChanged(scope, option, e.currentTarget.checked)} />;
}
