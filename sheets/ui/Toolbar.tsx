// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function Toolbar() {
  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <div className="tb-group tb-keep">
        <button ref={useElementRef("tb-undo")} id="tb-undo" className="tb-btn" disabled title="Undo (Ctrl+Z)" aria-label="Undo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
        </button>
        <button ref={useElementRef("tb-painter")} id="tb-painter" className="tb-btn tb-toggle" title="Format painter — click to pick up this cell's formatting, then select where to apply it (double-click to keep painting)" aria-label="Format painter">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <path d="M18 3H6a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1z" />
            <path d="M12 9v3" />
            <rect x="9" y="12" width="6" height="5" rx="1" />
            <path d="M12 17v4" />
          </svg>
        </button>
        <button ref={useElementRef("tb-redo")} id="tb-redo" className="tb-btn" disabled title="Redo (Ctrl+Y)" aria-label="Redo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
        </button>
      </div>
      <span className="tb-sep" />
      <div ref={useElementRef("tbg-font")} className="tb-group controls" id="tbg-font" data-collapse="6">
        <div className="menu-wrap tb-combo">
          <input ref={useElementRef<HTMLInputElement>("tb-font")} id="tb-font" className="tb-select tb-font" type="text" spellCheck="false" autoComplete="off" title="Font (type any font)" aria-label="Font" placeholder="Default" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="font-menu" />
          <button ref={useElementRef("tb-font-caret")} id="tb-font-caret" className="tb-combo-caret" tabIndex={-1} aria-label="Show fonts" title="Show fonts">
            <svg viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1 1l4 4 4-4" /></svg>
          </button>
          <div ref={useElementRef("font-menu")} id="font-menu" className="popmenu combo-menu font-menu" role="listbox" aria-label="Font" hidden />
        </div>
        <div className="menu-wrap tb-combo">
          <input ref={useElementRef<HTMLInputElement>("tb-size")} id="tb-size" className="tb-select tb-size" type="text" inputMode="decimal" autoComplete="off" title="Font size (type any size)" aria-label="Font size" placeholder="11" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="size-menu" />
          <button ref={useElementRef("tb-size-caret")} id="tb-size-caret" className="tb-combo-caret" tabIndex={-1} aria-label="Show sizes" title="Show sizes">
            <svg viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1 1l4 4 4-4" /></svg>
          </button>
          <div ref={useElementRef("size-menu")} id="size-menu" className="popmenu combo-menu" role="listbox" aria-label="Font size" hidden />
        </div>
        <button ref={useElementRef("tb-size-up")} id="tb-size-up" className="tb-btn glyph" title="Increase font size" aria-label="Increase font size">A▲</button>
        <button ref={useElementRef("tb-size-down")} id="tb-size-down" className="tb-btn glyph" title="Decrease font size" aria-label="Decrease font size">A▼</button>
      </div>
      <button className="tb-btn tb-collapsed" data-for="tbg-font" title="Font" aria-haspopup="true" hidden>
        <span>Font</span>
        <svg className="tbc-caret" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1 1l4 4 4-4" /></svg>
      </button>
      <div className="tb-flyout popmenu" data-flyout="tbg-font" hidden />
      <span className="tb-sep" />
      <div className="tb-group">
        <button ref={useElementRef("tb-bold")} id="tb-bold" className="tb-btn tb-toggle" title="Bold (Ctrl+B)" aria-label="Bold">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
            <path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z" />
          </svg>
        </button>
        <button ref={useElementRef("tb-italic")} id="tb-italic" className="tb-btn tb-toggle" title="Italic (Ctrl+I)" aria-label="Italic">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <line x1="19" y1="4" x2="10" y2="4" />
            <line x1="14" y1="20" x2="5" y2="20" />
            <line x1="15" y1="4" x2="9" y2="20" />
          </svg>
        </button>
        <button ref={useElementRef("tb-underline")} id="tb-underline" className="tb-btn tb-toggle" title="Underline (Ctrl+U)" aria-label="Underline">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <path d="M6 3v7a6 6 0 0 0 12 0V3" />
            <line x1="4" y1="21" x2="20" y2="21" />
          </svg>
        </button>
        <button ref={useElementRef("tb-strike")} id="tb-strike" className="tb-btn tb-toggle" title="Strikethrough" aria-label="Strikethrough">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <path d="M17.3 5A4 4 0 0 0 14 4h-4a3.5 3.5 0 0 0-1.6 6.6" />
            <path d="M7 15a3.5 3.5 0 0 0 3 2h4a3.5 3.5 0 0 0 1.3-.3" />
            <line x1="4" y1="12" x2="20" y2="12" />
          </svg>
        </button>
      </div>
      <span className="tb-sep" />
      <div ref={useElementRef("tbg-color")} className="tb-group" id="tbg-color" data-collapse="5">
        <div className="menu-wrap">
          <button ref={useElementRef("tb-fontcolor")} id="tb-fontcolor" className="tb-btn" title="Text color" aria-label="Text color" aria-haspopup="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
              <path d="M5 20l5.5-14h3L19 20" />
              <line x1="8" y1="15" x2="16" y2="15" />
            </svg>
          </button>
          <div ref={useElementRef("fontcolor-menu")} id="fontcolor-menu" className="popmenu color-menu" hidden />
        </div>
        <div className="menu-wrap">
          <button ref={useElementRef("tb-fillcolor")} id="tb-fillcolor" className="tb-btn" title="Fill color" aria-label="Fill color" aria-haspopup="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
              <path d="M19 11l-8-8-8.5 8.5a2 2 0 0 0 0 2.8L8 20a2 2 0 0 0 2.8 0L19 11z" />
              <path d="M5 8l6 6" />
              <path d="M20.5 15s1.5 2 1.5 3a1.5 1.5 0 1 1-3 0c0-1 1.5-3 1.5-3z" />
            </svg>
          </button>
          <div ref={useElementRef("fillcolor-menu")} id="fillcolor-menu" className="popmenu color-menu" hidden />
        </div>
      </div>
      <button className="tb-btn tb-collapsed" data-for="tbg-color" title="Color" aria-haspopup="true" hidden>
        <span>Color</span>
        <svg className="tbc-caret" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1 1l4 4 4-4" /></svg>
      </button>
      <div className="tb-flyout popmenu" data-flyout="tbg-color" hidden />
      <span className="tb-sep" />
      <div ref={useElementRef("tbg-align")} className="tb-group" id="tbg-align" data-collapse="4">
        <button className="tb-btn tb-toggle tb-align" data-al="left" title="Align left" aria-label="Align left">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="15" y2="12" />
            <line x1="3" y1="18" x2="18" y2="18" />
          </svg>
        </button>
        <button className="tb-btn tb-toggle tb-align" data-al="center" title="Align center" aria-label="Align center">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="6" y1="12" x2="18" y2="12" />
            <line x1="4" y1="18" x2="20" y2="18" />
          </svg>
        </button>
        <button className="tb-btn tb-toggle tb-align" data-al="right" title="Align right" aria-label="Align right">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="9" y1="12" x2="21" y2="12" />
            <line x1="6" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <div className="menu-wrap">
          <button ref={useElementRef("tb-rotate")} id="tb-rotate" className="tb-btn" title="Text rotation" aria-label="Text rotation" aria-haspopup="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
              <path d="M4 20L12 4l8 16" />
              <path d="M7.5 14h9" />
              <path d="M20 20a8 8 0 0 0-3-6" strokeDasharray="2 2" />
            </svg>
          </button>
          <div ref={useElementRef("rotate-menu")} id="rotate-menu" className="popmenu" hidden>
            <button data-rot="0">None</button>
            <button data-rot="45">Angle up (45°)</button>
            <button data-rot="135">Angle down (45°)</button>
            <button data-rot="90">Rotate up (90°)</button>
            <button data-rot="180">Rotate down (90°)</button>
            <button data-rot="255">Stacked</button>
          </div>
        </div>
        <button ref={useElementRef("tb-indent-less")} id="tb-indent-less" className="tb-btn" title="Decrease indent" aria-label="Decrease indent">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <line x1="11" y1="6" x2="21" y2="6" />
            <line x1="11" y1="12" x2="21" y2="12" />
            <line x1="11" y1="18" x2="21" y2="18" />
            <polyline points="7 8 3 12 7 16" />
          </svg>
        </button>
        <button ref={useElementRef("tb-indent-more")} id="tb-indent-more" className="tb-btn" title="Increase indent" aria-label="Increase indent">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <line x1="11" y1="6" x2="21" y2="6" />
            <line x1="11" y1="12" x2="21" y2="12" />
            <line x1="11" y1="18" x2="21" y2="18" />
            <polyline points="3 8 7 12 3 16" />
          </svg>
        </button>
        <div className="menu-wrap">
          <button ref={useElementRef("tb-wrap")} id="tb-wrap" className="tb-btn tb-toggle" title="Text overflow: overflow / wrap / clip" aria-label="Text overflow" aria-haspopup="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M3 12h15a3 3 0 0 1 0 6h-4" />
              <polyline points="16 16 14 18 16 20" />
              <line x1="3" y1="18" x2="8" y2="18" />
            </svg>
          </button>
          <div ref={useElementRef("wrap-menu")} id="wrap-menu" className="popmenu" hidden>
            <button data-ov="overflow">Overflow</button>
            <button data-ov="wrap">Wrap</button>
            <button data-ov="clip">Clip</button>
          </div>
        </div>
        <div className="menu-wrap">
          <button ref={useElementRef("tb-merge")} id="tb-merge" className="tb-btn" title="Merge cells" aria-label="Merge cells" aria-haspopup="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
              <rect x="3" y="5" width="18" height="14" rx="1" />
              <line x1="12" y1="5" x2="12" y2="8" />
              <line x1="12" y1="16" x2="12" y2="19" />
              <polyline points="8 10 10 12 8 14" />
              <polyline points="16 10 14 12 16 14" />
            </svg>
          </button>
          <div ref={useElementRef("merge-menu")} id="merge-menu" className="popmenu" hidden>
            <button data-mg="center">Merge & center</button>
            <button data-mg="all">Merge cells</button>
            <button data-mg="across">Merge across (each row)</button>
            <button data-mg="none">Unmerge</button>
          </div>
        </div>
        <div className="menu-wrap">
          <button ref={useElementRef("tb-valign")} id="tb-valign" className="tb-btn" title="Vertical align" aria-label="Vertical align" aria-haspopup="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
              <line x1="12" y1="3" x2="12" y2="21" />
              <polyline points="8 7 12 3 16 7" />
              <polyline points="8 17 12 21 16 17" />
            </svg>
          </button>
          <div ref={useElementRef("valign-menu")} id="valign-menu" className="popmenu" hidden>
            <button data-va="top">Align top</button>
            <button data-va="middle">Align middle</button>
            <button data-va="bottom">Align bottom</button>
          </div>
        </div>
      </div>
      <button className="tb-btn tb-collapsed" data-for="tbg-align" title="Alignment" aria-haspopup="true" hidden>
        <span>Align</span>
        <svg className="tbc-caret" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1 1l4 4 4-4" /></svg>
      </button>
      <div className="tb-flyout popmenu" data-flyout="tbg-align" hidden />
      <span className="tb-sep" />
      <div ref={useElementRef("tbg-number")} className="tb-group" id="tbg-number" data-collapse="3">
        <button ref={useElementRef("tb-currency")} id="tb-currency" className="tb-btn" title="Currency" aria-label="Currency">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <line x1="12" y1="1" x2="12" y2="23" />
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          </svg>
        </button>
        <button ref={useElementRef("tb-percent")} id="tb-percent" className="tb-btn" title="Percent" aria-label="Percent">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
            <line x1="19" y1="5" x2="5" y2="19" />
            <circle cx="6.5" cy="6.5" r="2.5" />
            <circle cx="17.5" cy="17.5" r="2.5" />
          </svg>
        </button>
        <button ref={useElementRef("tb-comma")} id="tb-comma" className="tb-btn glyph mono" title="Comma style" aria-label="Comma style">,</button>
        <button ref={useElementRef("tb-inc-dec")} id="tb-inc-dec" className="tb-btn glyph mono nf-dec" title="Increase decimals" aria-label="Increase decimals">.0→</button>
        <button ref={useElementRef("tb-dec-dec")} id="tb-dec-dec" className="tb-btn glyph mono nf-dec" title="Decrease decimals" aria-label="Decrease decimals">←.0</button>
        <div className="menu-wrap">
          <button ref={useElementRef("tb-numfmt")} id="tb-numfmt" className="tb-btn tb-combo" title="Number format" aria-label="Number format" aria-haspopup="true">
            <span ref={useElementRef("tb-numfmt-label")} id="tb-numfmt-label" className="tb-combo-label">General</span>
            <svg className="tbc-caret" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1 1l4 4 4-4" /></svg>
          </button>
          <div ref={useElementRef("numfmt-menu")} id="numfmt-menu" className="popmenu" hidden>
            <button data-nf="">Automatic (General)</button>
            <button data-nf="0">Number (0)</button>
            <button data-nf="0.00">Number (0.00)</button>
            <button data-nf="#,##0">Thousands (#,##0)</button>
            <button data-nf="#,##0.00">Thousands (#,##0.00)</button>
            <button data-nf="0%">Percent (0%)</button>
            <button data-nf="0.00%">Percent (0.00%)</button>
            <button data-nf="$#,##0.00">Currency ($#,##0.00)</button>
            <button data-nf={'_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)'}>Accounting</button>
            <button data-nf="yyyy-mm-dd">Short Date (yyyy-mm-dd)</button>
            <button data-nf="dddd, mmmm d, yyyy">Long Date</button>
            <button data-nf="h:mm:ss AM/PM">Time (h:mm:ss AM/PM)</button>
            <button data-nf="0.00E+00">Scientific (0.00E+00)</button>
            <button data-nf="@">Text (@)</button>
            <div className="menu-sep" />
            <button data-nf="__custom__">Custom format…</button>
          </div>
        </div>
        <div className="menu-wrap">
          <button ref={useElementRef("tb-border")} id="tb-border" className="tb-btn" title="Borders" aria-label="Borders" aria-haspopup="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
              <rect x="3" y="3" width="18" height="18" rx="1" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="12" y1="3" x2="12" y2="21" />
            </svg>
          </button>
          <div ref={useElementRef("border-menu")} id="border-menu" className="popmenu border-menu" hidden />
        </div>
      </div>
      <button className="tb-btn tb-collapsed" data-for="tbg-number" title="Number format" aria-haspopup="true" hidden>
        <span>Number</span>
        <svg className="tbc-caret" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1 1l4 4 4-4" /></svg>
      </button>
      <div className="tb-flyout popmenu" data-flyout="tbg-number" hidden />
      <span className="tb-sep" />
      <div ref={useElementRef("tbg-data")} className="tb-group" id="tbg-data" data-collapse="2">
        <div className="menu-wrap">
          <button ref={useElementRef("tb-freeze")} id="tb-freeze" className="tb-btn" title="Freeze panes" aria-label="Freeze panes" aria-haspopup="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
              <rect x="3" y="3" width="18" height="18" rx="1" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="9" y1="3" x2="9" y2="21" />
            </svg>
          </button>
          <div ref={useElementRef("freeze-menu")} id="freeze-menu" className="popmenu" hidden>
            <button data-fz="sel">Freeze up to selection</button>
            <button data-fz="row">Freeze top row</button>
            <button data-fz="col">Freeze first column</button>
            <button data-fz="none">Unfreeze</button>
            <div className="menu-sep" />
            <button data-fz="gridlines">Toggle gridlines</button>
          </div>
        </div>
        <div className="menu-wrap">
          <button ref={useElementRef("tb-sort")} id="tb-sort" className="tb-btn" title="Sort range" aria-label="Sort range" aria-haspopup="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon">
              <line x1="4" y1="6" x2="13" y2="6" />
              <line x1="4" y1="12" x2="11" y2="12" />
              <line x1="4" y1="18" x2="9" y2="18" />
              <polyline points="17 8 20 5 23 8" />
              <line x1="20" y1="5" x2="20" y2="19" />
            </svg>
          </button>
          <div ref={useElementRef("sort-menu")} id="sort-menu" className="popmenu" hidden>
            <button data-sort="asc">Sort range A → Z</button>
            <button data-sort="desc">Sort range Z → A</button>
            <button data-sort="custom">Custom sort…</button>
          </div>
        </div>
        <button ref={useElementRef("tb-filter")} id="tb-filter" className="tb-btn" title="Filter column" aria-label="Filter column" aria-haspopup="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" /></svg>
        </button>
      </div>
      <button className="tb-btn tb-collapsed" data-for="tbg-data" title="Data" aria-haspopup="true" hidden>
        <span>Data</span>
        <svg className="tbc-caret" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M1 1l4 4 4-4" /></svg>
      </button>
      <div className="tb-flyout popmenu" data-flyout="tbg-data" hidden />
      <span className="tb-sep" />
      <button ref={useElementRef("tb-more")} id="tb-more" className="tb-btn tb-more" type="button" hidden title="More tools" aria-label="More tools" aria-haspopup="true" aria-expanded="false">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="icon">
          <circle cx="5" cy="12" r="1" />
          <circle cx="12" cy="12" r="1" />
          <circle cx="19" cy="12" r="1" />
        </svg>
      </button>
      <div ref={useElementRef("tb-more-flyout")} id="tb-more-flyout" className="tb-flyout tb-more-flyout popmenu" hidden />
    </div>
  );
}
