// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function SheetBar() {
  return (
    <div ref={useElementRef("sheet-bar")} className="sheet-bar" id="sheet-bar">
      <div ref={useElementRef("sheet-tabs")} className="sheet-tabs" id="sheet-tabs" role="tablist" aria-label="Sheets" />
      <div ref={useElementRef("sheet-bar-split")} className="sheet-bar-split" id="sheet-bar-split" role="separator" tabIndex={0} aria-orientation="vertical" aria-label="Resize sheet tabs" title="Drag to show more or fewer sheet tabs" />
      <div ref={useElementRef("hscroll")} className="scrollbar hscroll" id="hscroll"><div ref={useElementRef("hthumb")} className="thumb" id="hthumb" /></div>
    </div>
  );
}
