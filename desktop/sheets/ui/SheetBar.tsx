// SPDX-License-Identifier: Apache-2.0

import { useEffect, useRef, useState } from "react";
import { Lock, Menu, Plus } from "lucide-react";
import { useScope } from "../src/scope";
import { setSheetsUi, sheetsUiSlice } from "../src/sheetsUiStore";
import {
  addSheetAction,
  canvas,
  editSurface,
  moveTab,
  openAllSheetsMenu,
  refAcceptable,
  renameSheetByName,
  switchSheet,
} from "../src/editor.core";
import { sheetMenu } from "../src/editor.dialogs";

export function SheetBar() {
  const scope = useScope();
  const sheets = sheetsUiSlice.use((s) => s.sheets);
  const activeSheet = sheetsUiSlice.use((s) => s.activeSheet);
  const renamingSheet = sheetsUiSlice.use((s) => s.renamingSheet);
  const [draftName, setDraftName] = useState("");
  const dragIndexRef = useRef<number>(-1);
  const renameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renamingSheet === null) return;
    const target = sheets.find((sh) => sh.index === renamingSheet);
    setDraftName(target?.name ?? "");
    requestAnimationFrame(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    });
  }, [renamingSheet, sheets]);

  const finishRename = (commit: boolean) => {
    if (renamingSheet === null) return;
    const idx = renamingSheet;
    setSheetsUi({ renamingSheet: null });
    if (commit) renameSheetByName(idx, draftName);
    canvas?.focus();
  };

  return (
    <div
      className="sheet-bar"
      ref={(el) => {
        scope.surface.sheetBar = el;
      }}
    >
      <div
        className="sheet-tabs flex items-center gap-0.5 overflow-x-auto px-1.5"
        id="sheet-tabs"
        role="tablist"
        aria-label="Worksheets"
        ref={(el) => {
          scope.surface.sheetTabs = el;
        }}
      >
        {sheets
          .filter((sh) => sh.visible)
          .map((sh) => {
            const active = sh.index === activeSheet;
            if (renamingSheet === sh.index) {
              return (
                <input
                  key={sh.index}
                  ref={renameInputRef}
                  type="text"
                  value={draftName}
                  aria-label="Rename sheet"
                  className="h-6 w-28 rounded border border-[var(--misty-theme-border-strong)] bg-[var(--misty-theme-bg)] px-1.5 text-xs text-[var(--misty-theme-text)]"
                  onChange={(e) => setDraftName(e.target.value)}
                  onBlur={() => finishRename(true)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Enter") {
                      e.preventDefault();
                      finishRename(true);
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      finishRename(false);
                    }
                  }}
                />
              );
            }
            return (
              <button
                key={sh.index}
                type="button"
                role="tab"
                aria-selected={active}
                draggable
                title={sh.protected ? `${sh.name} (protected)` : sh.name}
                className={`relative inline-flex h-6 shrink-0 items-center gap-1 rounded-t px-2.5 text-xs transition-colors ${
                  active
                    ? "bg-[var(--misty-theme-bg)] font-medium text-[var(--misty-theme-text)] shadow-[inset_0_-2px_0_var(--misty-theme-text)]"
                    : "text-[var(--misty-theme-text-muted)] hover:bg-[var(--misty-theme-hover)] hover:text-[var(--misty-theme-text)]"
                }`}
                style={sh.color ? { boxShadow: `inset 0 -2px 0 ${sh.color}` } : undefined}
                onMouseDown={(e) => {
                  if (refAcceptable()) {
                    e.preventDefault();
                    switchSheet(sh.index, true);
                  }
                }}
                onClick={() => {
                  if (!editSurface) switchSheet(sh.index);
                }}
                onDoubleClick={() => setSheetsUi({ renamingSheet: sh.index })}
                onContextMenu={(e) => {
                  e.preventDefault();
                  sheetMenu(sh.index, e.clientX, e.clientY);
                }}
                onDragStart={(e) => {
                  dragIndexRef.current = sh.index;
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragEnd={() => {
                  dragIndexRef.current = -1;
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndexRef.current >= 0) moveTab(dragIndexRef.current, sh.index);
                }}
              >
                {sh.protected ? <Lock className="h-3 w-3 opacity-70" strokeWidth={1.75} /> : null}
                <span>{sh.name}</span>
              </button>
            );
          })}
        <button
          type="button"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-[var(--misty-theme-text-muted)] hover:bg-[var(--misty-theme-hover)] hover:text-[var(--misty-theme-text)]"
          title="Add sheet"
          aria-label="Add sheet"
          onClick={() => addSheetAction()}
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-[var(--misty-theme-text-muted)] hover:bg-[var(--misty-theme-hover)] hover:text-[var(--misty-theme-text)]"
          title="All sheets"
          aria-label="All sheets"
          onClick={(e) => {
            e.stopPropagation();
            const r = e.currentTarget.getBoundingClientRect();
            openAllSheetsMenu(r.left, r.top - 4);
          }}
        >
          <Menu className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
      <div
        className="hscroll"
        id="hscroll"
        ref={(el) => {
          scope.surface.hscroll = el;
        }}
      >
        <div
          className="thumb"
          id="hthumb"
          ref={(el) => {
            scope.surface.hthumb = el;
          }}
        />
      </div>
    </div>
  );
}
