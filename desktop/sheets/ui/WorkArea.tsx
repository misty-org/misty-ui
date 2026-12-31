// SPDX-License-Identifier: Apache-2.0

import { useEffect, useRef } from "react";
import { useScope } from "../src/scope";
import { setSheetsUi, sheetsUiSlice } from "../src/sheetsUiStore";
import { A1, canvas, closeNoteEditor, colName, updateNoteEditorText } from "../src/editor.core";
import { SheetsSidePanel } from "./SheetsSidePanel";

export function WorkArea() {
  const scope = useScope();
  const refMirror = sheetsUiSlice.use((s) => s.refMirror);
  const acMenu = sheetsUiSlice.use((s) => s.acMenu);
  const sigTip = sheetsUiSlice.use((s) => s.sigTip);
  const commentTip = sheetsUiSlice.use((s) => s.commentTip);
  const noteEditor = sheetsUiSlice.use((s) => s.noteEditor);
  const dvPrompt = sheetsUiSlice.use((s) => s.dvPrompt);
  const fillOptions = sheetsUiSlice.use((s) => s.fillOptions);
  const a11yGrid = sheetsUiSlice.use((s) => s.a11yGrid);

  const noteTaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!noteEditor) return;
    requestAnimationFrame(() => {
      const ta = noteTaRef.current;
      if (!ta) return;
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(ta.value.length, ta.value.length);
    });
  }, [noteEditor?.sheet, noteEditor?.row, noteEditor?.col]);

  return (
    <div className="work-area">
      <div
        className="grid-wrap"
        id="grid-wrap"
        ref={(el) => {
          scope.surface.gridWrap = el;
        }}
      >
        <canvas
          id="grid"
          tabIndex={0}
          ref={(el) => {
            scope.surface.grid = el;
          }}
        />
        <div
          id="grid-a11y"
          className="sr-only"
          role="grid"
          aria-label="Spreadsheet"
          ref={(el) => {
            scope.surface.gridA11y = el;
          }}
        >
          {a11yGrid ? (
            <>
              <div role="row" aria-rowindex={1}>
                <div role="columnheader" aria-colindex={1} />
                {a11yGrid.cols.map((c) => (
                  <div key={c} role="columnheader" aria-colindex={c + 2}>
                    {colName(c)}
                  </div>
                ))}
              </div>
              {a11yGrid.rows.map((r) => (
                <div key={r} role="row" aria-rowindex={r + 2}>
                  <div role="rowheader" aria-colindex={1}>
                    {r + 1}
                  </div>
                  {a11yGrid.cols.map((c) => {
                    const text = a11yGrid.cells[`${r},${c}`] || "";
                    const selected =
                      r >= a11yGrid.sel.r0 &&
                      r <= a11yGrid.sel.r1 &&
                      c >= a11yGrid.sel.c0 &&
                      c <= a11yGrid.sel.c1;
                    return (
                      <div
                        key={c}
                        id={`a11y-${r}-${c}`}
                        role="gridcell"
                        aria-colindex={c + 2}
                        aria-label={text ? undefined : `${A1(r, c)} empty`}
                        aria-selected={selected ? "true" : undefined}
                      >
                        {text}
                      </div>
                    );
                  })}
                </div>
              ))}
            </>
          ) : null}
        </div>
        <div
          id="grid-live"
          className="sr-only"
          aria-live="polite"
          aria-atomic="true"
          ref={(el) => {
            scope.surface.gridLive = el;
          }}
        />
        <div className="ref-mirror" aria-hidden="true">
          {refMirror?.target === "inline"
            ? refMirror.parts.map(([chunk, color], i) => (
                <span key={i} style={color ? { color } : undefined}>
                  {chunk}
                </span>
              ))
            : null}
        </div>
        <textarea
          id="inline-edit"
          rows={1}
          hidden
          spellCheck={false}
          aria-label="Cell editor"
          ref={(el) => {
            scope.surface.inlineEdit = el;
          }}
        />

        {/* Formula autocomplete popup */}
        {acMenu ? (
          <div
            className="fixed z-50 max-h-56 w-64 overflow-y-auto rounded-md border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] py-1 shadow-lg"
            style={{ left: acMenu.x, top: acMenu.y }}
            role="listbox"
          >
            {acMenu.matches.map((m, i) => (
              <button
                key={`${m.kind ?? "fn"}-${m.n}`}
                type="button"
                role="option"
                aria-selected={i === acMenu.idx}
                className={`flex w-full items-center justify-between gap-2 px-2.5 py-1 text-left text-xs ${
                  i === acMenu.idx
                    ? "bg-[var(--misty-theme-active)] text-[var(--misty-theme-text)]"
                    : "text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
                }`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  acMenu.onPick(m.n);
                }}
              >
                <span className="font-mono font-medium">{m.n}</span>
                {m.sig ? (
                  <span className="truncate text-[10px] text-[var(--misty-theme-text-muted)]">{m.sig}</span>
                ) : null}
              </button>
            ))}
          </div>
        ) : null}

        {/* Formula signature tip */}
        {sigTip ? (
          <div
            className="pointer-events-none fixed z-50 max-w-sm rounded-md border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-2.5 py-1 font-mono text-xs text-[var(--misty-theme-text)] shadow-md"
            style={{ left: sigTip.x, top: sigTip.y }}
          >
            <span className="font-semibold">{sigTip.name}</span>
            <span>(</span>
            {sigTip.params.map((p, i) => {
              const variadic = i === sigTip.params.length - 1 && /^[.…]/.test(p);
              const active = i === sigTip.activeParam || (variadic && sigTip.activeParam > i);
              return (
                <span key={i}>
                  {i > 0 ? ", " : null}
                  <span className={active ? "font-bold underline" : "text-[var(--misty-theme-text-muted)]"}>{p}</span>
                </span>
              );
            })}
            <span>)</span>
          </div>
        ) : null}

        {/* Cell hover tooltip / note preview */}
        {commentTip ? (
          <div
            className={`pointer-events-none absolute z-40 max-w-xs whitespace-pre-line rounded-md border px-2.5 py-1.5 text-xs shadow-md ${
              commentTip.isNote
                ? "border-amber-300 bg-amber-50 text-neutral-900 dark:border-amber-700/60 dark:bg-amber-950 dark:text-amber-100"
                : "border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] text-[var(--misty-theme-text)]"
            }`}
            style={{ left: commentTip.x, top: commentTip.y }}
          >
            {commentTip.author ? <div className="mb-0.5 font-semibold">{commentTip.author}:</div> : null}
            <div>{commentTip.text}</div>
          </div>
        ) : null}

        {/* Sticky note editor */}
        {noteEditor && !noteEditor.hidden ? (
          <div
            className="absolute z-40 flex w-56 flex-col rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-neutral-900 shadow-lg dark:border-amber-700/60 dark:bg-amber-950 dark:text-amber-100"
            style={{ left: noteEditor.x, top: noteEditor.y }}
          >
            {noteEditor.author ? <div className="mb-1 font-semibold">{noteEditor.author}:</div> : null}
            <textarea
              ref={noteTaRef}
              rows={4}
              spellCheck={false}
              aria-label="Cell note"
              value={noteEditor.text}
              className="w-full resize-both bg-transparent text-xs outline-none"
              onChange={(e) => updateNoteEditorText(e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Escape") {
                  e.preventDefault();
                  closeNoteEditor(true);
                  canvas?.focus();
                }
              }}
              onBlur={() => {
                setTimeout(() => {
                  if (document.activeElement !== noteTaRef.current) closeNoteEditor(true);
                }, 0);
              }}
            />
          </div>
        ) : null}

        {/* Data validation input prompt */}
        {dvPrompt ? (
          <div
            className="pointer-events-none fixed z-40 max-w-xs rounded-md border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-2.5 py-1.5 text-xs text-[var(--misty-theme-text)] shadow-md"
            style={{ left: dvPrompt.x, top: dvPrompt.y }}
          >
            {dvPrompt.title ? <div className="font-semibold">{dvPrompt.title}</div> : null}
            {dvPrompt.text ? <div className="text-[var(--misty-theme-text-muted)]">{dvPrompt.text}</div> : null}
          </div>
        ) : null}

        {/* AutoFill options floating menu */}
        {fillOptions ? (
          <div
            className="fixed z-50 w-44 rounded-md border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] py-1 text-xs shadow-lg"
            style={{ left: fillOptions.x, top: fillOptions.y }}
          >
            {[
              ["copy", "Copy Cells"],
              ["series", "Fill Series"],
              ["formats", "Fill Formatting Only"],
              ["values", "Fill Without Formatting"],
            ].map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                className="flex w-full px-2.5 py-1 text-left text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
                onClick={() => {
                  setSheetsUi({ fillOptions: null });
                  fillOptions.onPick(mode, label);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}

        <div
          className="vscroll"
          id="vscroll"
          ref={(el) => {
            scope.surface.vscroll = el;
          }}
        >
          <div
            className="thumb"
            id="vthumb"
            ref={(el) => {
              scope.surface.vthumb = el;
            }}
          />
        </div>
      </div>
      <SheetsSidePanel />
    </div>
  );
}
