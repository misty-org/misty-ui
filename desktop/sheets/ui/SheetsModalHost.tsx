// SPDX-License-Identifier: Apache-2.0

import { useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, Info, X } from "lucide-react";
import { Button } from "../../src/controls/Button";
import { OfficeDialog } from "../../office-chrome";
import { setSheetsUi, sheetsUiSlice, type SheetsModalState } from "../src/sheetsUiStore";
import {
  A1,
  A1range,
  TABLE_STYLES,
  afterFilterChange,
  applySort,
  canvas,
  colName,
  doPasteMode,
  draw,
  effectiveRange,
  errText,
  fnSyntax,
  formatSel,
  getFnInfoState,
  insertFunctionCall,
  invalidateGrowth,
  looksLikeHeader,
  openPanel,
  renderTabs,
  selRect,
  sheetRef,
  state,
  status,
  statusError,
  tryEdit,
  wasm,
} from "../src/editor.core";
import {
  MAX_COL_CHARS,
  PROTECT_OPTIONS,
  absRef,
  applyGoalSeekSolution,
  finishProtect,
  goToRecent,
  goToSpecialBoxes,
  goToSpecialDialog,
  goalSeekCell,
  gsLast,
  gtsState,
  messageBox,
  nameDialog,
  openNameManager,
  resolveGoTo,
  selectBoxes,
  type DefinedNameEntry,
  type GoalSeekResult,
} from "../src/editor.dialogs";
import {
  closeFind,
  findAllAction,
  findStep,
  goToFindMatch,
  replaceAllAction,
  replaceOneAction,
  updateFindState,
} from "../src/editor.find";
import {
  NEW_FUNCTION_SOURCE,
  NEW_MACRO_SOURCE,
  deleteMacroEntry,
  macroEntries,
  macrosEditable,
  newMacroGuid,
  nextMacroName,
  runMacroEntry,
  saveMacroEntry,
  type MacroEntry,
} from "../src/editor.macros-window";
import { VBA_FOLDERS, vbaProject, visibleSource } from "../src/editor.vba-viewer";

const fieldCls =
  "h-7 w-full rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-2 text-xs text-[var(--misty-theme-text)]";
const labelCls = "block text-[11px] font-medium text-[var(--misty-theme-text-muted)]";

function closeModal() {
  setSheetsUi({ modal: null });
  canvas?.focus();
}

function SheetsFindDialog() {
  const f = sheetsUiSlice.use((s) => s.findModal);
  if (!f.open) return null;

  return (
    <div
      className="fixed right-4 top-20 z-50 w-80 rounded-lg border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] p-3 text-xs text-[var(--misty-theme-text)] shadow-xl"
      role="dialog"
      aria-label="Find and Replace"
    >
      <div className="mb-2 flex items-center justify-between">
        <div className="flex gap-1">
          <button
            type="button"
            className={`rounded px-2 py-0.5 text-xs font-medium ${
              f.tab === "find" ? "bg-[var(--misty-theme-active)]" : "text-[var(--misty-theme-text-muted)]"
            }`}
            onClick={() => updateFindState({ tab: "find" })}
          >
            Find
          </button>
          <button
            type="button"
            className={`rounded px-2 py-0.5 text-xs font-medium ${
              f.tab === "replace" ? "bg-[var(--misty-theme-active)]" : "text-[var(--misty-theme-text-muted)]"
            }`}
            onClick={() => updateFindState({ tab: "replace" })}
          >
            Replace
          </button>
        </div>
        <button
          type="button"
          aria-label="Close"
          className="rounded p-0.5 text-[var(--misty-theme-text-muted)] hover:bg-[var(--misty-theme-hover)]"
          onClick={() => closeFind()}
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>
      <div className="space-y-2">
        <input
          type="text"
          value={f.what}
          placeholder="Find what…"
          autoFocus
          className={fieldCls}
          onChange={(e) => updateFindState({ what: e.target.value })}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") {
              e.preventDefault();
              findStep(e.shiftKey ? -1 : 1);
            } else if (e.key === "Escape") {
              e.preventDefault();
              closeFind();
            }
          }}
        />
        {f.tab === "replace" ? (
          <input
            type="text"
            value={f.with}
            placeholder="Replace with…"
            className={fieldCls}
            onChange={(e) => updateFindState({ with: e.target.value })}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Escape") closeFind();
            }}
          />
        ) : null}
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={f.matchCase}
              onChange={(e) => updateFindState({ matchCase: e.target.checked })}
            />
            Match case
          </label>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={f.whole}
              onChange={(e) => updateFindState({ whole: e.target.checked })}
            />
            Entire cell
          </label>
          <select
            value={f.within}
            className="h-6 rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-1 text-[11px]"
            onChange={(e) => updateFindState({ within: e.target.value as "sheet" | "workbook" })}
          >
            <option value="sheet">Sheet</option>
            <option value="workbook">Workbook</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          <Button size="sm" variant="primary" onClick={() => findStep(1)}>Find Next</Button>
          <Button size="sm" variant="secondary" onClick={() => findAllAction()}>Find All</Button>
          {f.tab === "replace" ? (
            <>
              <Button size="sm" variant="secondary" onClick={() => replaceOneAction()}>Replace</Button>
              <Button size="sm" variant="secondary" onClick={() => replaceAllAction()}>Replace All</Button>
            </>
          ) : null}
        </div>
        {f.matches.length > 0 ? (
          <div className="max-h-36 space-y-0.5 overflow-y-auto border-t border-[var(--misty-theme-border)] pt-1.5">
            {f.matches.slice(0, 50).map((m, idx) => (
              <button
                key={`${m.s}-${m.r}-${m.c}-${idx}`}
                type="button"
                className={`flex w-full items-center justify-between gap-2 rounded px-1.5 py-0.5 text-left text-[11px] ${
                  idx === f.activeIdx ? "bg-[var(--misty-theme-active)]" : "hover:bg-[var(--misty-theme-hover)]"
                }`}
                onClick={() => goToFindMatch(m, idx)}
              >
                <span className="font-mono text-[var(--misty-theme-text-muted)]">{A1(m.r, m.c)}</span>
                <span className="truncate">{m.v}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ModalBody({ modal }: { modal: SheetsModalState }) {
  if (modal.kind === "messageBox") {
    const [choice, setChoice] = useState(modal.initialChoice ?? modal.choices?.[0]?.[0] ?? "");
    const Icon = modal.icon === "error" ? AlertCircle : modal.icon === "info" ? Info : AlertTriangle;
    return (
      <OfficeDialog
        open
        title={modal.title}
        onOpenChange={(open) => { if (!open) (() => modal.onResolve("cancel", choice))(); }}
        size="sm"
        footer={
          <>
            {modal.buttons.map((b) => (
              <Button
                key={b.id}
                size="sm"
                variant={b.primary ? "primary" : "secondary"}
                onClick={() => modal.onResolve(b.id, choice)}
              >
                {b.label}
              </Button>
            ))}
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="flex items-start gap-2.5">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--misty-theme-text-muted)]" strokeWidth={1.75} />
            <p className="leading-relaxed text-[var(--misty-theme-text)]">{modal.message}</p>
          </div>
          {modal.choices?.length ? (
            <div className="space-y-1.5 pl-6">
              {modal.choices.map(([val, label]) => (
                <label key={val} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="msgbox-choice"
                    checked={choice === val}
                    onChange={() => setChoice(val)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          ) : null}
        </div>
      </OfficeDialog>
    );
  }

  if (modal.kind === "confirm") {
    return (
      <OfficeDialog
        open
        title={modal.title}
        onOpenChange={(open) => { if (!open) (() => modal.onResolve(false))(); }}
        size="sm"
        footer={
          <>
            <Button size="sm" variant="secondary" onClick={() => modal.onResolve(false)}>Cancel</Button>
            <Button size="sm" variant="primary" onClick={() => modal.onResolve(true)}>{modal.confirmLabel}</Button>
          </>
        }
      >
        <p className="text-xs leading-relaxed text-[var(--misty-theme-text)]">{modal.message}</p>
      </OfficeDialog>
    );
  }

  if (modal.kind === "shortcuts") {
    const rows: [string, string][] = [
      ["New / Open / Save", "Ctrl+N / Ctrl+O / Ctrl+S"],
      ["Undo / Redo", "Ctrl+Z / Ctrl+Shift+Z"],
      ["Cut / Copy / Paste", "Ctrl+X / Ctrl+C / Ctrl+V"],
      ["Bold / Italic / Underline", "Ctrl+B / Ctrl+I / Ctrl+U"],
      ["Find / Replace", "Ctrl+F / Ctrl+H"],
      ["Command Palette", "Ctrl+Shift+P / Alt+Q"],
      ["Select all", "Ctrl+A"],
      ["Insert / delete line", "Ctrl++ / Ctrl+−"],
      ["Edit cell", "F2 / Enter"],
      ["Go To", "Ctrl+G / F5"],
      ["Insert date / time", "Ctrl+; / Ctrl+Shift+;"],
      ["Format cells", "Ctrl+1 / Ctrl+Shift+F"],
      ["Expand formula bar", "Ctrl+Shift+U"],
      ["Pick from this column", "Alt+Down"],
      ["Name manager", "Ctrl+F3"],
    ];
    return (
      <OfficeDialog
        open
        title="Keyboard shortcuts"
        onOpenChange={(open) => { if (!open) (closeModal)(); }}
        size="md"
        footer={<Button size="sm" variant="primary" onClick={closeModal}>Close</Button>}
      >
        <div className="space-y-1.5 text-xs">
          {rows.map(([label, keys]) => (
            <div key={label} className="flex items-center justify-between gap-4 border-b border-[var(--misty-theme-border)] py-1 last:border-0">
              <span>{label}</span>
              <span className="font-mono text-[11px] text-[var(--misty-theme-text-muted)]">{keys}</span>
            </div>
          ))}
        </div>
      </OfficeDialog>
    );
  }

  if (modal.kind === "about") {
    return (
      <OfficeDialog
        open
        title="About Misty Sheets"
        onOpenChange={(open) => { if (!open) (closeModal)(); }}
        size="sm"
        footer={<Button size="sm" variant="primary" onClick={closeModal}>Close</Button>}
      >
        <div className="space-y-2 text-xs text-[var(--misty-theme-text)]">
          <p>Misty Sheets — deterministic spreadsheet engine for <code>.xlsx</code>, CSV, TSV, and PSV.</p>
          {modal.version ? (
            <p className="text-[var(--misty-theme-text-muted)]">Engine v{modal.version}</p>
          ) : null}
        </div>
      </OfficeDialog>
    );
  }

  if (modal.kind === "size") {
    return <SizeModal modal={modal} />;
  }
  if (modal.kind === "customFormat") {
    return <CustomFormatModal modal={modal} />;
  }
  if (modal.kind === "cellStyles") {
    return <CellStylesModal />;
  }
  if (modal.kind === "formatCells") {
    return <FormatCellsModal />;
  }
  if (modal.kind === "sort") {
    return <SortModal />;
  }
  if (modal.kind === "condition") {
    return <ConditionModal col={modal.col} />;
  }
  if (modal.kind === "hyperlink") {
    return <HyperlinkModal />;
  }
  if (modal.kind === "createTable") {
    return <CreateTableModal />;
  }
  if (modal.kind === "pasteSpecial") {
    return <PasteSpecialModal />;
  }
  if (modal.kind === "textToColumns") {
    return <TextToColumnsModal />;
  }
  if (modal.kind === "properties") {
    return <PropertiesModal />;
  }
  if (modal.kind === "insertDelete") {
    return <InsertDeleteModal insert={modal.insert} />;
  }
  if (modal.kind === "goTo") {
    return <GoToModal />;
  }
  if (modal.kind === "goToSpecial") {
    return <GoToSpecialModal />;
  }
  if (modal.kind === "nameManager") {
    return <NameManagerModal />;
  }
  if (modal.kind === "editName") {
    return <EditNameModal editing={modal.editing} fromManager={modal.fromManager} />;
  }
  if (modal.kind === "protectSheet") {
    return <ProtectSheetModal sheetIndex={modal.sheetIndex} initialAllowed={modal.initialAllowed} />;
  }
  if (modal.kind === "confirmPassword") {
    return <ConfirmPasswordModal sheetIndex={modal.sheetIndex} password={modal.password} allowed={modal.allowed} />;
  }
  if (modal.kind === "unprotectSheet") {
    return <UnprotectSheetModal sheetIndex={modal.sheetIndex} />;
  }
  if (modal.kind === "goalSeek") {
    return <GoalSeekModal />;
  }
  if (modal.kind === "manageCf") {
    return <ManageCfModal />;
  }
  if (modal.kind === "insertFunction") {
    return <InsertFunctionModal />;
  }
  if (modal.kind === "macros") {
    return <MacrosModal />;
  }
  if (modal.kind === "vba") {
    return <VbaModal />;
  }

  return null;
}

function SizeModal({ modal }: { modal: Extract<SheetsModalState, { kind: "size" }> }) {
  const [val, setVal] = useState(String(modal.current));
  const isCol = modal.axis === "col";
  const limit = isCol ? MAX_COL_CHARS : 409;

  const submit = () => {
    const n = Number(val.trim());
    if (!val.trim() || !Number.isFinite(n) || n < 0 || n > limit) {
      void messageBox(`${isCol ? "Column width" : "Row height"} must be between 0 and ${limit}.`);
      return;
    }
    modal.onApply(n);
    closeModal();
  };

  return (
    <OfficeDialog
      open
      title={isCol ? "Column Width" : "Row Height"}
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={submit}>OK</Button>
        </>
      }
    >
      <div className="space-y-2 text-xs">
        {modal.label ? <p className="text-[var(--misty-theme-text-muted)]">{modal.label}</p> : null}
        <label className={labelCls}>{isCol ? "Column width:" : "Row height:"}</label>
        <input
          type="text"
          inputMode="decimal"
          autoFocus
          value={val}
          className={fieldCls}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") submit();
          }}
        />
      </div>
    </OfficeDialog>
  );
}

function CustomFormatModal({ modal }: { modal: Extract<SheetsModalState, { kind: "customFormat" }> }) {
  const [code, setCode] = useState(modal.initial);
  const submit = () => {
    modal.onApply(code.trim());
    closeModal();
  };
  return (
    <OfficeDialog
      open
      title="Custom number format"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={submit}>Apply</Button>
        </>
      }
    >
      <div className="space-y-2 text-xs">
        <label className={labelCls}>Format code</label>
        <input
          type="text"
          autoFocus
          value={code}
          placeholder="#,##0.00"
          className={`${fieldCls} font-mono`}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") submit();
          }}
        />
        <div className="flex flex-wrap gap-1 pt-1">
          {["#,##0.00", "$#,##0.00", "0.0%", "yyyy-mm-dd", "0.00E+00", "@"].map((preset) => (
            <button
              key={preset}
              type="button"
              className="rounded border border-[var(--misty-theme-border)] px-1.5 py-0.5 font-mono text-[11px] hover:bg-[var(--misty-theme-hover)]"
              onClick={() => setCode(preset)}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>
    </OfficeDialog>
  );
}

function CellStylesModal() {
  let styles: { n: string; bg?: string; fg?: string; bold?: boolean; sz?: number }[] = [];
  try {
    styles = JSON.parse(wasm.session_cell_styles());
  } catch {}
  return (
    <OfficeDialog
      open
      title="Cell styles"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="lg"
      footer={<Button size="sm" variant="secondary" onClick={closeModal}>Close</Button>}
    >
      <div className="grid grid-cols-3 gap-2 text-xs">
        {styles.map((st) => (
          <button
            key={st.n}
            type="button"
            className="rounded border border-[var(--misty-theme-border)] px-2.5 py-2 text-left transition-opacity hover:opacity-85"
            style={{
              backgroundColor: st.bg ? `#${st.bg}` : undefined,
              color: st.fg ? `#${st.fg}` : undefined,
              fontWeight: st.bold ? 700 : undefined,
              fontSize: st.sz ? Math.min(16, Math.max(11, st.sz)) : undefined,
            }}
            onClick={() => {
              closeModal();
              formatSel((r) => wasm.session_apply_cell_style(state.sheet, r.r0, r.c0, r.r1, r.c1, st.n));
              status.textContent = `applied cell style "${st.n}"`;
            }}
          >
            {st.n}
          </button>
        ))}
      </div>
    </OfficeDialog>
  );
}

function FormatCellsModal() {
  const initial = (() => {
    try {
      return JSON.parse(wasm.session_cell_format(state.sheet, state.sel.row, state.sel.col)) as Record<string, unknown>;
    } catch {
      return {};
    }
  })();
  const [nf, setNf] = useState(String(initial.nf || ""));
  const [al, setAl] = useState(String(initial.al || ""));
  const [va, setVa] = useState(String(initial.va || "bottom"));
  const [wrap, setWrap] = useState(Boolean(initial.w));
  const [bold, setBold] = useState(Boolean(initial.b));
  const [italic, setItalic] = useState(Boolean(initial.i));
  const [underline, setUnderline] = useState(Boolean(initial.u));
  const [strike, setStrike] = useState(Boolean(initial.st));
  const [fontSize, setFontSizeVal] = useState(String(initial.fs || ""));

  const apply = () => {
    formatSel((r) => {
      wasm.session_set_number_format(state.sheet, r.r0, r.c0, r.r1, r.c1, nf);
      wasm.session_set_align(state.sheet, r.r0, r.c0, r.r1, r.c1, al);
      wasm.session_set_valign(state.sheet, r.r0, r.c0, r.r1, r.c1, va);
      wasm.session_set_text_overflow(state.sheet, r.r0, r.c0, r.r1, r.c1, wrap ? "wrap" : "overflow");
      if (Boolean(initial.b) !== bold) wasm.session_toggle_bold(state.sheet, r.r0, r.c0, r.r1, r.c1);
      if (Boolean(initial.i) !== italic) wasm.session_toggle_italic(state.sheet, r.r0, r.c0, r.r1, r.c1);
      if (Boolean(initial.u) !== underline) wasm.session_toggle_underline(state.sheet, r.r0, r.c0, r.r1, r.c1);
      if (Boolean(initial.st) !== strike) wasm.session_toggle_strike(state.sheet, r.r0, r.c0, r.r1, r.c1);
      const sz = parseFloat(fontSize);
      if (Number.isFinite(sz) && sz > 0) wasm.session_set_font_size(state.sheet, r.r0, r.c0, r.r1, r.c1, sz);
    });
    draw();
    closeModal();
  };

  return (
    <OfficeDialog
      open
      title="Format Cells"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="md"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={apply}>Apply</Button>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <div className="space-y-1">
          <label className={labelCls}>Number format</label>
          <input type="text" value={nf} placeholder="General" className={`${fieldCls} font-mono`} onChange={(e) => setNf(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className={labelCls}>Horizontal align</label>
            <select value={al} onChange={(e) => setAl(e.target.value)} className={fieldCls}>
              <option value="">General</option>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
              <option value="justify">Justify</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className={labelCls}>Vertical align</label>
            <select value={va} onChange={(e) => setVa(e.target.value)} className={fieldCls}>
              <option value="top">Top</option>
              <option value="middle">Middle</option>
              <option value="bottom">Bottom</option>
            </select>
          </div>
        </div>
        <div className="space-y-1">
          <label className={labelCls}>Font size (pt)</label>
          <input type="text" value={fontSize} placeholder="11" className={fieldCls} onChange={(e) => setFontSizeVal(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
        <div className="flex flex-wrap gap-3 pt-1">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={bold} onChange={(e) => setBold(e.target.checked)} /> Bold</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={italic} onChange={(e) => setItalic(e.target.checked)} /> Italic</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={underline} onChange={(e) => setUnderline(e.target.checked)} /> Underline</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={strike} onChange={(e) => setStrike(e.target.checked)} /> Strikethrough</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} /> Wrap text</label>
        </div>
      </div>
    </OfficeDialog>
  );
}

function SortModal() {
  const r = effectiveRange();
  const [hasHeader, setHasHeader] = useState(() => looksLikeHeader(r));
  const [keys, setKeys] = useState<{ col: number; asc: boolean }[]>([{ col: r.c0, asc: true }]);
  const cols: number[] = [];
  for (let c = r.c0; c <= r.c1; c++) cols.push(c);

  return (
    <OfficeDialog
      open
      title="Sort"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="md"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              applySort(r, keys, hasHeader);
              closeModal();
            }}
          >
            Sort
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[var(--misty-theme-text-muted)]">{A1range(r)}</span>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} />
            My data has headers
          </label>
        </div>
        <div className="space-y-2">
          {keys.map((k, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <select
                value={k.col}
                className={fieldCls}
                onChange={(e) => {
                  const next = [...keys];
                  next[idx] = { ...k, col: Number(e.target.value) };
                  setKeys(next);
                }}
              >
                {cols.map((c) => (
                  <option key={c} value={c}>Column {colName(c)}</option>
                ))}
              </select>
              <select
                value={k.asc ? "asc" : "desc"}
                className={fieldCls}
                onChange={(e) => {
                  const next = [...keys];
                  next[idx] = { ...k, asc: e.target.value === "asc" };
                  setKeys(next);
                }}
              >
                <option value="asc">A → Z / Smallest first</option>
                <option value="desc">Z → A / Largest first</option>
              </select>
              {keys.length > 1 ? (
                <button
                  type="button"
                  className="rounded p-1 hover:bg-[var(--misty-theme-hover)]"
                  onClick={() => setKeys(keys.filter((_, j) => j !== idx))}
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              ) : null}
            </div>
          ))}
        </div>
        <Button size="sm" variant="quiet" onClick={() => setKeys([...keys, { col: r.c0, asc: true }])}>
          + Add level
        </Button>
      </div>
    </OfficeDialog>
  );
}

function ConditionModal({ col }: { col: number }) {
  const [op1, setOp1] = useState("gt");
  const [v1, setV1] = useState("");
  const [and, setAnd] = useState(true);
  const [op2, setOp2] = useState("");
  const [v2, setV2] = useState("");

  return (
    <OfficeDialog
      open
      title={`Filter column ${colName(col)}`}
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              tryEdit(() => wasm.session_set_filter_custom(state.sheet, col, op1, v1, op2, v2, and));
              afterFilterChange();
              closeModal();
            }}
          >
            Apply
          </Button>
        </>
      }
    >
      <div className="space-y-2.5 text-xs">
        <div className="grid grid-cols-2 gap-2">
          <select value={op1} onChange={(e) => setOp1(e.target.value)} className={fieldCls}>
            <option value="eq">Equals</option>
            <option value="ne">Does not equal</option>
            <option value="gt">Greater than</option>
            <option value="ge">Greater or equal</option>
            <option value="lt">Less than</option>
            <option value="le">Less or equal</option>
            <option value="contains">Contains</option>
            <option value="begins">Begins with</option>
            <option value="ends">Ends with</option>
          </select>
          <input type="text" value={v1} placeholder="Value" className={fieldCls} onChange={(e) => setV1(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
        <div className="flex gap-3">
          <label className="flex items-center gap-1"><input type="radio" checked={and} onChange={() => setAnd(true)} /> And</label>
          <label className="flex items-center gap-1"><input type="radio" checked={!and} onChange={() => setAnd(false)} /> Or</label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select value={op2} onChange={(e) => setOp2(e.target.value)} className={fieldCls}>
            <option value="">(None)</option>
            <option value="eq">Equals</option>
            <option value="ne">Does not equal</option>
            <option value="gt">Greater than</option>
            <option value="ge">Greater or equal</option>
            <option value="lt">Less than</option>
            <option value="le">Less or equal</option>
            <option value="contains">Contains</option>
          </select>
          <input type="text" value={v2} placeholder="Second value" disabled={!op2} className={fieldCls} onChange={(e) => setV2(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
      </div>
    </OfficeDialog>
  );
}

function HyperlinkModal() {
  const existing = (() => {
    try {
      return JSON.parse(wasm.session_hyperlink_at(state.sheet, state.sel.row, state.sel.col)) as {
        target?: string;
        location?: string;
        tooltip?: string;
      } | null;
    } catch {
      return null;
    }
  })();
  const shown = (() => {
    try {
      return (JSON.parse(wasm.session_cells(state.sheet, state.sel.row, state.sel.col, state.sel.row, state.sel.col)) as { t?: string }[])[0]?.t ?? "";
    } catch {
      return "";
    }
  })();
  const [target, setTarget] = useState(existing?.target || existing?.location || "");
  const [text, setText] = useState(shown);
  const [tip, setTip] = useState(existing?.tooltip || "");

  const apply = () => {
    const dest = target.trim();
    if (!dest) {
      void messageBox("Enter a web address or cell reference.");
      return;
    }
    const isExternal = /^[a-z]+:/i.test(dest) || dest.includes(".");
    const mark = wasm.session_undo_mark();
    tryEdit(() => {
      if (text.trim() && text !== shown) {
        const literal = /^[=+\-@]|^\d|^(true|false)$/i.test(text) ? `'${text}` : text;
        wasm.session_set_cell(state.sheet, state.sel.row, state.sel.col, literal);
      }
      wasm.session_set_hyperlink(
        state.sheet,
        state.sel.row,
        state.sel.col,
        isExternal ? dest : "",
        isExternal ? "" : dest,
        tip,
        text || dest,
      );
    });
    wasm.session_group_undo_since(mark);
    draw();
    closeModal();
  };

  return (
    <OfficeDialog
      open
      title={existing ? "Edit Hyperlink" : "Insert Hyperlink"}
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={apply}>OK</Button>
        </>
      }
    >
      <div className="space-y-2.5 text-xs">
        <div className="space-y-1">
          <label className={labelCls}>Text to display</label>
          <input type="text" value={text} className={fieldCls} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
        <div className="space-y-1">
          <label className={labelCls}>Address (URL or Sheet1!A1)</label>
          <input type="text" autoFocus value={target} placeholder="https://example.com" className={fieldCls} onChange={(e) => setTarget(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") apply(); }} />
        </div>
        <div className="space-y-1">
          <label className={labelCls}>Tooltip (optional)</label>
          <input type="text" value={tip} className={fieldCls} onChange={(e) => setTip(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
      </div>
    </OfficeDialog>
  );
}

function CreateTableModal() {
  const initialBounds = (() => {
    const r = effectiveRange();
    if (r.r0 === r.r1 && r.c0 === r.c1) {
      try {
        const blk = JSON.parse(wasm.session_block_bounds(state.sheet, r.r0, r.c0));
        if (blk) return { r0: blk.r0, c0: blk.c0, r1: blk.r1, c1: blk.c1 };
      } catch {}
    }
    return r;
  })();
  const [hasHeaders, setHasHeaders] = useState(true);
  const [style, setStyle] = useState("TableStyleMedium2");

  const apply = () => {
    try {
      wasm.session_create_table(
        state.sheet,
        initialBounds.r0,
        initialBounds.c0,
        initialBounds.r1,
        initialBounds.c1,
        "",
        hasHeaders,
      );
      if (style) {
        wasm.session_set_table_style(state.sheet, initialBounds.r0, initialBounds.c0, style, 1);
      }
      closeModal();
      draw();
      openPanel("table");
    } catch (e) {
      statusError(errText(e));
    }
  };

  return (
    <OfficeDialog
      open
      title="Create Table"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={apply}>Create</Button>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <div>
          <div className={labelCls}>Range</div>
          <div className="mt-0.5 font-mono">{A1range(initialBounds)}</div>
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={hasHeaders} onChange={(e) => setHasHeaders(e.target.checked)} />
          <span>My table has headers</span>
        </label>
        <div className="space-y-1">
          <label className={labelCls}>Style</label>
          <select value={style} onChange={(e) => setStyle(e.target.value)} className={fieldCls}>
            {TABLE_STYLES.map(([lbl, val]) => (
              <option key={val} value={val}>{lbl}</option>
            ))}
          </select>
        </div>
      </div>
    </OfficeDialog>
  );
}

function PasteSpecialModal() {
  const [what, setWhat] = useState("all");
  const [transpose, setTranspose] = useState(false);

  return (
    <OfficeDialog
      open
      title="Paste Special"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              doPasteMode(transpose ? "transpose" : what);
              closeModal();
            }}
          >
            Paste
          </Button>
        </>
      }
    >
      <div className="space-y-2.5 text-xs">
        <div className="space-y-1">
          {[
            ["all", "All"],
            ["values", "Values"],
            ["formulas", "Formulas"],
            ["formats", "Formats"],
          ].map(([k, lbl]) => (
            <label key={k} className="flex items-center gap-2">
              <input type="radio" name="paste-what" checked={what === k} onChange={() => setWhat(k)} />
              <span>{lbl}</span>
            </label>
          ))}
        </div>
        <label className="flex items-center gap-2 border-t border-[var(--misty-theme-border)] pt-2">
          <input type="checkbox" checked={transpose} onChange={(e) => setTranspose(e.target.checked)} />
          <span>Transpose</span>
        </label>
      </div>
    </OfficeDialog>
  );
}

function TextToColumnsModal() {
  const [delim, setDelim] = useState(",");
  const [mergeConsec, setMergeConsec] = useState(false);
  return (
    <OfficeDialog
      open
      title="Text to Columns"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              const r = effectiveRange();
              const mark = wasm.session_undo_mark();
              tryEdit(() => {
                for (let row = r.r0; row <= r.r1; row++) {
                  let text = "";
                  try {
                    text = (JSON.parse(wasm.session_cells(state.sheet, row, r.c0, row, r.c0)) as { t?: string }[])[0]?.t ?? "";
                  } catch {}
                  if (!text) continue;
                  const parts = mergeConsec
                    ? text.split(delim).filter((p) => p.length > 0)
                    : text.split(delim);
                  parts.forEach((p, idx) => {
                    wasm.session_set_cell(state.sheet, row, r.c0 + idx, p);
                  });
                }
              });
              wasm.session_group_undo_since(mark);
              draw();
              closeModal();
            }}
          >
            Split
          </Button>
        </>
      }
    >
      <div className="space-y-2.5 text-xs">
        <div className="space-y-1">
          <label className={labelCls}>Delimiter</label>
          <select value={delim} onChange={(e) => setDelim(e.target.value)} className={fieldCls}>
            <option value=",">Comma (,)</option>
            <option value={"\t"}>Tab</option>
            <option value=";">Semicolon (;)</option>
            <option value=" ">Space</option>
            <option value="|">Pipe (|)</option>
          </select>
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={mergeConsec} onChange={(e) => setMergeConsec(e.target.checked)} />
          <span>Treat consecutive delimiters as one</span>
        </label>
      </div>
    </OfficeDialog>
  );
}

function PropertiesModal() {
  const initial = (() => {
    try {
      return JSON.parse(wasm.session_doc_properties()) as Record<string, string>;
    } catch {
      return {};
    }
  })();
  const [props, setProps] = useState(initial);

  const save = () => {
    try {
      wasm.session_set_doc_properties(
        props.title || "",
        props.subject || "",
        props.description || "",
        props.keywords || "",
        props.creator || "",
      );
      status.textContent = "document properties saved";
      closeModal();
    } catch (e) {
      statusError(errText(e));
    }
  };

  return (
    <OfficeDialog
      open
      title="Document Properties"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="md"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={save}>Save</Button>
        </>
      }
    >
      <div className="space-y-2 text-xs">
        {[
          ["title", "Title"],
          ["subject", "Subject"],
          ["creator", "Author"],
          ["keywords", "Keywords"],
          ["description", "Description"],
        ].map(([k, lbl]) => (
          <div key={k} className="space-y-0.5">
            <label className={labelCls}>{lbl}</label>
            <input
              type="text"
              value={props[k] || ""}
              className={fieldCls}
              onChange={(e) => setProps({ ...props, [k]: e.target.value })}
              onKeyDown={(e) => e.stopPropagation()}
            />
          </div>
        ))}
        {props.created || props.modified ? (
          <div className="space-y-0.5 border-t border-[var(--misty-theme-border)] pt-2 text-[11px] text-[var(--misty-theme-text-muted)]">
            {props.created ? <div>Created: {props.created}</div> : null}
            {props.modified ? <div>Modified: {props.modified}</div> : null}
            {props.lastModifiedBy ? <div>Last modified by: {props.lastModifiedBy}</div> : null}
          </div>
        ) : null}
      </div>
    </OfficeDialog>
  );
}

function InsertDeleteModal({ insert }: { insert: boolean }) {
  const [choice, setChoice] = useState(insert ? "down" : "up");

  const apply = () => {
    const r = selRect();
    tryEdit(() => {
      if (choice === "rows") {
        if (insert) wasm.session_insert_rows(state.sheet, r.r0, r.r1 - r.r0 + 1);
        else wasm.session_delete_rows(state.sheet, r.r0, r.r1 - r.r0 + 1);
      } else if (choice === "cols") {
        if (insert) wasm.session_insert_columns(state.sheet, r.c0, r.c1 - r.c0 + 1);
        else wasm.session_delete_columns(state.sheet, r.c0, r.c1 - r.c0 + 1);
      } else if (insert) {
        wasm.session_shift_cells(state.sheet, r.r0, r.c0, r.r1, r.c1, true, choice === "down");
      } else {
        wasm.session_shift_cells(state.sheet, r.r0, r.c0, r.r1, r.c1, false, choice === "up");
      }
    });
    invalidateGrowth();
    draw();
    closeModal();
  };

  return (
    <OfficeDialog
      open
      title={insert ? "Insert" : "Delete"}
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={apply}>OK</Button>
        </>
      }
    >
      <div className="space-y-1.5 text-xs">
        {(insert
          ? [
              ["right", "Shift cells right"],
              ["down", "Shift cells down"],
              ["rows", "Entire row"],
              ["cols", "Entire column"],
            ]
          : [
              ["left", "Shift cells left"],
              ["up", "Shift cells up"],
              ["rows", "Entire row"],
              ["cols", "Entire column"],
            ]
        ).map(([val, lbl]) => (
          <label key={val} className="flex items-center gap-2">
            <input type="radio" name="ins-del" checked={choice === val} onChange={() => setChoice(val)} />
            <span>{lbl}</span>
          </label>
        ))}
      </div>
    </OfficeDialog>
  );
}

function GoToModal() {
  const [refText, setRefText] = useState("");
  let names: string[] = [];
  try {
    names = (JSON.parse(wasm.session_names()) as DefinedNameEntry[])
      .filter((n) => !n.hidden)
      .map((n) => n.name)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
  } catch {}
  const list = [...goToRecent, ...names];

  const apply = (val = refText) => {
    const typed = val.trim();
    const hit = resolveGoTo(typed);
    if (!hit) {
      void messageBox("Reference isn't valid.");
      return;
    }
    selectBoxes(hit.sheet, hit.boxes);
    const isName = names.some((n) => n.toLowerCase() === typed.replace(/^=/, "").toLowerCase());
    if (!isName) {
      let sheetName = "";
      try { sheetName = (JSON.parse(wasm.session_sheet_names()) as string[])[hit.sheet] ?? ""; } catch {}
      const ref = `${sheetRef(sheetName)}!${hit.boxes.map(absRef).join(",")}`;
      const at = goToRecent.indexOf(ref);
      if (at >= 0) goToRecent.splice(at, 1);
      goToRecent.unshift(ref);
      goToRecent.length = Math.min(goToRecent.length, 4);
    }
    closeModal();
  };

  return (
    <OfficeDialog
      open
      title="Go To"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <div className="flex w-full items-center justify-between">
          <Button size="sm" variant="quiet" onClick={() => goToSpecialDialog()}>Special…</Button>
          <div className="flex gap-1.5">
            <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button size="sm" variant="primary" onClick={() => apply()}>OK</Button>
          </div>
        </div>
      }
    >
      <div className="space-y-2.5 text-xs">
        <div className="max-h-36 space-y-0.5 overflow-y-auto rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-1">
          {!list.length ? (
            <div className="px-2 py-1 text-[var(--misty-theme-text-muted)]">No names or recent references yet.</div>
          ) : (
            list.map((item) => (
              <button
                key={item}
                type="button"
                className={`block w-full rounded px-2 py-1 text-left font-mono ${
                  refText === item ? "bg-[var(--misty-theme-active)]" : "hover:bg-[var(--misty-theme-hover)]"
                }`}
                onClick={() => setRefText(item)}
                onDoubleClick={() => apply(item)}
              >
                {item}
              </button>
            ))
          )}
        </div>
        <div className="space-y-1">
          <label className={labelCls}>Reference:</label>
          <input
            type="text"
            autoFocus
            value={refText}
            placeholder="A1 or Sheet1!B2:D5"
            className={`${fieldCls} font-mono`}
            onChange={(e) => setRefText(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") apply();
            }}
          />
        </div>
      </div>
    </OfficeDialog>
  );
}

function GoToSpecialModal() {
  const [kind, setKind] = useState(gtsState.last);
  const [types, setTypes] = useState(15);

  const apply = () => {
    gtsState.last = kind;
    const boxes = goToSpecialBoxes(kind, types);
    if (!boxes.length) {
      void messageBox("No cells were found.");
      return;
    }
    selectBoxes(state.sheet, boxes);
    closeModal();
  };

  return (
    <OfficeDialog
      open
      title="Go To Special"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={apply}>OK</Button>
        </>
      }
    >
      <div className="space-y-2 text-xs">
        {[
          ["notes", "Notes / Comments"],
          ["constants", "Constants"],
          ["formulas", "Formulas"],
          ["blanks", "Blanks"],
          ["region", "Current region"],
          ["last", "Last cell"],
          ["visible", "Visible cells only"],
        ].map(([k, lbl]) => (
          <label key={k} className="flex items-center gap-2">
            <input type="radio" name="gts-kind" checked={kind === k} onChange={() => setKind(k)} />
            <span>{lbl}</span>
          </label>
        ))}
        {kind === "constants" || kind === "formulas" ? (
          <div className="flex flex-wrap gap-3 border-t border-[var(--misty-theme-border)] pt-2">
            {([
              ["Numbers", 1],
              ["Text", 2],
              ["Logicals", 4],
              ["Errors", 8],
            ] as [string, number][]).map(([lbl, bit]) => (
              <label key={lbl} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(types & bit)}
                  onChange={(e) => setTypes(e.target.checked ? types | bit : types & ~bit)}
                />
                <span>{lbl}</span>
              </label>
            ))}
          </div>
        ) : null}
      </div>
    </OfficeDialog>
  );
}

function NameManagerModal() {
  const [rev, setRev] = useState(0);
  void rev;
  let names: DefinedNameEntry[] = [];
  try {
    names = (JSON.parse(wasm.session_names()) as DefinedNameEntry[]).filter((n) => !n.hidden);
  } catch {}

  return (
    <OfficeDialog
      open
      title="Name Manager"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="lg"
      footer={
        <div className="flex w-full items-center justify-between">
          <Button size="sm" variant="primary" onClick={() => nameDialog(null, true)}>New…</Button>
          <Button size="sm" variant="secondary" onClick={closeModal}>Close</Button>
        </div>
      }
    >
      <div className="max-h-64 space-y-1 overflow-y-auto text-xs">
        {!names.length ? (
          <p className="text-[var(--misty-theme-text-muted)]">No defined names yet.</p>
        ) : (
          names.map((n) => (
            <div
              key={`${n.sheet}-${n.name}`}
              className="flex items-center justify-between gap-2 rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-2.5 py-1.5"
            >
              <div className="min-w-0 flex-1">
                <div className="font-medium">{n.name}</div>
                <div className="truncate font-mono text-[11px] text-[var(--misty-theme-text-muted)]">
                  ={n.refersTo}
                </div>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="quiet" onClick={() => nameDialog(n, true)}>Edit</Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    try {
                      wasm.session_delete_name_in(n.name, n.sheet);
                      setRev((x) => x + 1);
                      draw();
                    } catch (e) {
                      statusError(errText(e));
                    }
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </OfficeDialog>
  );
}

function EditNameModal({ editing, fromManager }: { editing: DefinedNameEntry | null; fromManager: boolean }) {
  const defaultRef = (() => {
    if (editing) return editing.refersTo;
    let sname = "Sheet1";
    try { sname = (JSON.parse(wasm.session_sheet_names()) as string[])[state.sheet] || "Sheet1"; } catch {}
    return `${sheetRef(sname)}!${absRef(effectiveRange())}`;
  })();
  const [name, setName] = useState(editing?.name ?? "");
  const [refersTo, setRefersTo] = useState(defaultRef);
  const [comment, setComment] = useState(editing?.comment ?? "");

  const done = () => {
    if (fromManager) openNameManager();
    else closeModal();
  };

  const apply = () => {
    const clean = name.trim();
    const formula = refersTo.trim().replace(/^=/, "");
    if (!clean || !formula) {
      void messageBox("Enter both a name and a formula/reference.");
      return;
    }
    try {
      if (editing && editing.name !== clean) {
        wasm.session_delete_name_in(editing.name, editing.sheet);
      }
      wasm.session_define_name(clean, formula);
      void comment;
      draw();
      done();
    } catch (e) {
      statusError(errText(e));
    }
  };

  return (
    <OfficeDialog
      open
      title={editing ? "Edit Name" : "New Name"}
      onOpenChange={(open) => { if (!open) (done)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={done}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={apply}>OK</Button>
        </>
      }
    >
      <div className="space-y-2.5 text-xs">
        <div className="space-y-1">
          <label className={labelCls}>Name</label>
          <input type="text" autoFocus value={name} className={fieldCls} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
        <div className="space-y-1">
          <label className={labelCls}>Refers to</label>
          <input type="text" value={refersTo} className={`${fieldCls} font-mono`} onChange={(e) => setRefersTo(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
        <div className="space-y-1">
          <label className={labelCls}>Comment (optional)</label>
          <input type="text" value={comment} className={fieldCls} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
      </div>
    </OfficeDialog>
  );
}

function ProtectSheetModal({ sheetIndex, initialAllowed }: { sheetIndex: number; initialAllowed: string }) {
  const [pw, setPw] = useState("");
  const [allowed, setAllowed] = useState<Set<string>>(() => new Set(initialAllowed.split(",").filter(Boolean)));

  const submit = () => {
    const csv = [...allowed].join(",");
    if (pw) {
      setSheetsUi({ modal: { kind: "confirmPassword", sheetIndex, password: pw, allowed: csv } });
    } else {
      closeModal();
      finishProtect(sheetIndex, "", csv);
    }
  };

  return (
    <OfficeDialog
      open
      title="Protect Sheet"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={submit}>OK</Button>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <div className="space-y-1">
          <label className={labelCls}>Password to unprotect sheet (optional)</label>
          <input type="password" value={pw} className={fieldCls} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
        <div className="space-y-1">
          <div className={labelCls}>Allow users of this worksheet to:</div>
          <div className="max-h-44 space-y-1 overflow-y-auto rounded border border-[var(--misty-theme-border)] p-2">
            {PROTECT_OPTIONS.map(([key, lbl]) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={allowed.has(key)}
                  onChange={(e) => {
                    const next = new Set(allowed);
                    if (e.target.checked) next.add(key);
                    else next.delete(key);
                    setAllowed(next);
                  }}
                />
                <span>{lbl}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </OfficeDialog>
  );
}

function ConfirmPasswordModal({ sheetIndex, password, allowed }: { sheetIndex: number; password: string; allowed: string }) {
  const [again, setAgain] = useState("");
  const submit = () => {
    if (again !== password) {
      setAgain("");
      void messageBox("The confirmation password is not identical.");
      return;
    }
    closeModal();
    finishProtect(sheetIndex, password, allowed);
  };
  return (
    <OfficeDialog
      open
      title="Confirm Password"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={submit}>OK</Button>
        </>
      }
    >
      <div className="space-y-2 text-xs">
        <label className={labelCls}>Reenter password to proceed:</label>
        <input type="password" autoFocus value={again} className={fieldCls} onChange={(e) => setAgain(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") submit(); }} />
        <p className="text-[11px] text-[var(--misty-theme-text-muted)]">
          Caution: If you lose or forget the password, it cannot be recovered.
        </p>
      </div>
    </OfficeDialog>
  );
}

function UnprotectSheetModal({ sheetIndex }: { sheetIndex: number }) {
  const [pw, setPw] = useState("");
  const submit = () => {
    try {
      wasm.session_unprotect_sheet(sheetIndex, pw);
      renderTabs();
      draw();
      status.textContent = "sheet unprotected";
      closeModal();
    } catch (e) {
      void messageBox(errText(e));
    }
  };
  return (
    <OfficeDialog
      open
      title="Unprotect Sheet"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={submit}>OK</Button>
        </>
      }
    >
      <div className="space-y-2 text-xs">
        <label className={labelCls}>Password:</label>
        <input type="password" autoFocus value={pw} className={fieldCls} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") submit(); }} />
      </div>
    </OfficeDialog>
  );
}

function GoalSeekModal() {
  const [setRef, setSetRef] = useState(() => A1(state.sel.row, state.sel.col));
  const [toVal, setToVal] = useState(gsLast.to);
  const [changeRef, setChangeRef] = useState(gsLast.change);
  const [result, setResult] = useState<{ set: { r: number; c: number }; change: { r: number; c: number }; target: string; res: GoalSeekResult } | null>(null);

  const run = () => {
    gsLast.to = toVal;
    gsLast.change = changeRef;
    const s = goalSeekCell(setRef);
    if ("error" in s) { void messageBox(s.error); return; }
    const target = Number(toVal.trim());
    if (!toVal.trim() || !Number.isFinite(target)) { void messageBox("Invalid value."); return; }
    const ch = goalSeekCell(changeRef);
    if ("error" in ch) { void messageBox(ch.error); return; }
    try {
      const res = JSON.parse(wasm.session_goal_seek(state.sheet, s.r, s.c, target, ch.r, ch.c)) as GoalSeekResult;
      setResult({ set: s, change: ch, target: toVal.trim(), res });
    } catch (e) {
      void messageBox(errText(e));
    }
  };

  if (result) {
    return (
      <OfficeDialog
        open
        title="Goal Seek Status"
        onOpenChange={(open) => { if (!open) (closeModal)(); }}
        size="sm"
        footer={
          <>
            <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                if (result.res.input !== null) {
                  const err = applyGoalSeekSolution(result.change, result.res.inputText);
                  if (err) { void messageBox(err); return; }
                }
                closeModal();
              }}
            >
              OK
            </Button>
          </>
        }
      >
        <div className="space-y-2 text-xs">
          <p>
            Goal Seeking with Cell {A1(result.set.r, result.set.c)}{" "}
            {result.res.found ? "found a solution." : "may not have found a solution."}
          </p>
          <div className="flex justify-between"><span>Target value:</span><span className="font-mono">{result.target}</span></div>
          <div className="flex justify-between"><span>Current value:</span><span className="font-mono">{result.res.display}</span></div>
        </div>
      </OfficeDialog>
    );
  }

  return (
    <OfficeDialog
      open
      title="Goal Seek"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="sm"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={run}>OK</Button>
        </>
      }
    >
      <div className="space-y-2.5 text-xs">
        <div className="space-y-1">
          <label className={labelCls}>Set cell:</label>
          <input type="text" autoFocus value={setRef} className={`${fieldCls} font-mono`} onChange={(e) => setSetRef(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
        <div className="space-y-1">
          <label className={labelCls}>To value:</label>
          <input type="text" value={toVal} className={`${fieldCls} font-mono`} onChange={(e) => setToVal(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </div>
        <div className="space-y-1">
          <label className={labelCls}>By changing cell:</label>
          <input type="text" value={changeRef} className={`${fieldCls} font-mono`} onChange={(e) => setChangeRef(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") run(); }} />
        </div>
      </div>
    </OfficeDialog>
  );
}

function ManageCfModal() {
  const [rev, setRev] = useState(0);
  void rev;
  let rules: { i: number; range: string; desc: string }[] = [];
  try {
    rules = JSON.parse(wasm.session_cf_rules(state.sheet));
  } catch {}
  return (
    <OfficeDialog
      open
      title="Conditional formatting rules"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="md"
      footer={<Button size="sm" variant="primary" onClick={closeModal}>Close</Button>}
    >
      <div className="max-h-64 space-y-1.5 overflow-y-auto text-xs">
        {!rules.length ? (
          <p className="text-[var(--misty-theme-text-muted)]">No conditional formatting rules on this sheet.</p>
        ) : (
          rules.map((r) => (
            <div key={r.i} className="flex items-center justify-between gap-2 rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-2.5 py-1.5">
              <div className="min-w-0 flex-1">
                <div className="font-mono text-[11px] text-[var(--misty-theme-text-muted)]">{r.range}</div>
                <div className="truncate">{r.desc}</div>
              </div>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  tryEdit(() => wasm.session_delete_cf_rule(state.sheet, r.i));
                  setRev((x) => x + 1);
                  draw();
                }}
              >
                Delete
              </Button>
            </div>
          ))
        )}
      </div>
    </OfficeDialog>
  );
}

function InsertFunctionModal() {
  const { info, categories, recent, implemented } = getFnInfoState();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("Most Recently Used");
  const [chosen, setChosen] = useState<string>("");
  const [step, setStep] = useState<"pick" | "args">("pick");
  const [argVals, setArgVals] = useState<string[]>([]);

  const filtered = (() => {
    if (!info) return [];
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length) {
      return implemented.filter((n) => {
        const text = `${n} ${info[n]?.[1] ?? ""}`.toLowerCase();
        return words.every((w) => text.includes(w));
      });
    }
    if (cat === "Most Recently Used") return recent.filter((n) => info[n] && implemented.includes(n));
    if (cat === "All") return implemented;
    return implemented.filter((n) => info[n]?.[0] === cat);
  })();

  const activeName = chosen && filtered.includes(chosen) ? chosen : (filtered[0] ?? "");

  if (step === "args" && info && activeName && info[activeName]) {
    const [, fdesc, args] = info[activeName];
    const call = () => {
      const vals = argVals.map((v) => v.trim());
      while (vals.length && !vals[vals.length - 1]) vals.pop();
      return `${activeName}(${vals.join(",")})`;
    };
    return (
      <OfficeDialog
        open
        title={`Function Arguments — ${activeName}`}
        onOpenChange={(open) => { if (!open) (closeModal)(); }}
        size="md"
        footer={
          <>
            <Button size="sm" variant="secondary" onClick={() => setStep("pick")}>Back</Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                const expr = call();
                closeModal();
                insertFunctionCall(expr);
              }}
            >
              Insert
            </Button>
          </>
        }
      >
        <div className="space-y-2.5 text-xs">
          <p className="text-[var(--misty-theme-text-muted)]">{fdesc}</p>
          {args.map(([argName, argDesc], idx) => (
            <div key={idx} className="space-y-0.5">
              <label className={labelCls}>{argName.replace(/^\[|\]$/g, "")}</label>
              <input
                type="text"
                value={argVals[idx] ?? ""}
                placeholder={argDesc}
                className={`${fieldCls} font-mono`}
                onChange={(e) => {
                  const next = [...argVals];
                  next[idx] = e.target.value;
                  setArgVals(next);
                }}
                onKeyDown={(e) => e.stopPropagation()}
              />
            </div>
          ))}
        </div>
      </OfficeDialog>
    );
  }

  return (
    <OfficeDialog
      open
      title="Insert Function"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="md"
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button
            size="sm"
            variant="primary"
            disabled={!activeName}
            onClick={() => {
              if (!activeName || !info?.[activeName]) return;
              setArgVals(new Array(info[activeName][2].length).fill(""));
              setStep("args");
            }}
          >
            Next
          </Button>
        </>
      }
    >
      <div className="space-y-2.5 text-xs">
        <input
          type="text"
          autoFocus
          value={query}
          placeholder="Search functions…"
          className={fieldCls}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
        />
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={fieldCls}>
          {(categories ?? ["All"]).map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <div className="max-h-44 space-y-0.5 overflow-y-auto rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-1">
          {filtered.slice(0, 120).map((name) => (
            <button
              key={name}
              type="button"
              className={`block w-full rounded px-2 py-1 text-left font-mono ${
                name === activeName ? "bg-[var(--misty-theme-active)]" : "hover:bg-[var(--misty-theme-hover)]"
              }`}
              onClick={() => setChosen(name)}
              onDoubleClick={() => {
                if (!info?.[name]) return;
                setChosen(name);
                setArgVals(new Array(info[name][2].length).fill(""));
                setStep("args");
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {info && activeName && info[activeName] ? (
          <div className="rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-2">
            <div className="font-mono font-medium">{fnSyntax(activeName)}</div>
            <div className="mt-0.5 text-[var(--misty-theme-text-muted)]">{info[activeName][1]}</div>
          </div>
        ) : null}
      </div>
    </OfficeDialog>
  );
}

function MacrosModal() {
  const [entries, setEntries] = useState<MacroEntry[]>(() => macroEntries());
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [output, setOutput] = useState("");
  const editable = macrosEditable();
  const active = entries[selectedIdx] ?? null;

  const reload = () => setEntries(macroEntries());

  return (
    <OfficeDialog
      open
      title="Macros & Custom Functions"
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="xl"
      footer={<Button size="sm" variant="secondary" onClick={closeModal}>Close</Button>}
    >
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {editable ? (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const entry: MacroEntry = {
                      kind: "macro",
                      name: nextMacroName(entries, "Macro"),
                      guid: newMacroGuid(),
                      source: NEW_MACRO_SOURCE,
                      autostart: false,
                    };
                    saveMacroEntry(entry);
                    reload();
                    setSelectedIdx(entries.length);
                  }}
                >
                  + Macro
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const entry: MacroEntry = {
                      kind: "function",
                      name: nextMacroName(entries, "Function"),
                      guid: newMacroGuid(),
                      source: NEW_FUNCTION_SOURCE,
                      autostart: false,
                    };
                    saveMacroEntry(entry);
                    reload();
                    setSelectedIdx(entries.length);
                  }}
                >
                  + Function
                </Button>
              </>
            ) : null}
          </div>
          <div className="max-h-64 space-y-0.5 overflow-y-auto rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-1">
            {entries.map((e, i) => (
              <button
                key={e.guid}
                type="button"
                className={`block w-full truncate rounded px-2 py-1 text-left ${
                  i === selectedIdx ? "bg-[var(--misty-theme-active)] font-medium" : "hover:bg-[var(--misty-theme-hover)]"
                }`}
                onClick={() => setSelectedIdx(i)}
              >
                {e.name}
              </button>
            ))}
          </div>
        </div>
        <div className="col-span-2 space-y-2">
          {active ? (
            <>
              <textarea
                rows={12}
                readOnly={!editable}
                value={active.source}
                className="w-full rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-2 font-mono text-xs"
                onChange={(e) => {
                  const next = [...entries];
                  next[selectedIdx] = { ...active, source: e.target.value };
                  setEntries(next);
                }}
                onKeyDown={(e) => e.stopPropagation()}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {editable ? (
                  <>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        const err = saveMacroEntry(active);
                        setOutput(err ? `Error: ${err}` : "Saved.");
                        reload();
                      }}
                    >
                      Save
                    </Button>
                    {active.kind === "macro" ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          const res = await runMacroEntry(active);
                          setOutput(res.message);
                        }}
                      >
                        Run
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        deleteMacroEntry(active);
                        reload();
                        setSelectedIdx(0);
                      }}
                    >
                      Delete
                    </Button>
                  </>
                ) : null}
              </div>
              {output ? <div className="text-[11px] text-[var(--misty-theme-text-muted)]">{output}</div> : null}
            </>
          ) : (
            <p className="text-[var(--misty-theme-text-muted)]">Select or create a macro or custom function.</p>
          )}
        </div>
      </div>
    </OfficeDialog>
  );
}

function VbaModal() {
  const proj = vbaProject();
  const [selected, setSelected] = useState(proj.modules[0]?.name ?? "");
  const active = proj.modules.find((m) => m.name === selected) ?? proj.modules[0] ?? null;

  return (
    <OfficeDialog
      open
      title={proj.name || "Visual Basic Project (Read-only)"}
      onOpenChange={(open) => { if (!open) (closeModal)(); }}
      size="xl"
      footer={<Button size="sm" variant="secondary" onClick={closeModal}>Close</Button>}
    >
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="max-h-72 space-y-2 overflow-y-auto rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-2">
          {VBA_FOLDERS.map((folder) => {
            const mods = proj.modules.filter((m) => m.kind === folder.kind);
            if (!mods.length) return null;
            return (
              <div key={folder.kind} className="space-y-0.5">
                <div className={labelCls}>{folder.label}</div>
                {mods.map((m) => (
                  <button
                    key={m.name}
                    type="button"
                    className={`block w-full truncate rounded px-2 py-0.5 text-left ${
                      active?.name === m.name ? "bg-[var(--misty-theme-active)] font-medium" : "hover:bg-[var(--misty-theme-hover)]"
                    }`}
                    onClick={() => setSelected(m.name)}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
        <div className="col-span-2">
          <pre className="max-h-72 overflow-auto rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] p-2.5 font-mono text-[11px]">
            {active ? visibleSource(active.source) : "No VBA modules in this workbook."}
          </pre>
        </div>
      </div>
    </OfficeDialog>
  );
}

export function SheetsModalHost() {
  const modal = sheetsUiSlice.use((s) => s.modal);
  return (
    <>
      <SheetsFindDialog />
      {modal ? <ModalBody modal={modal} /> : null}
    </>
  );
}
