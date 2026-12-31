// SPDX-License-Identifier: Apache-2.0

import { useEffect, useState } from "react";
import { Button } from "../../src";
import { OfficeDialog } from "../../office-chrome";
import { compatFindingsSlice } from "../src/compatFindings";
import { docsUiSlice, setDocsUi } from "../src/docsUiStore";
import { useEd, useScope, useSlice } from "../src/scope";
import { wordCountSlice } from "../src/wordCount";

const COMMON_SYMBOLS = [
  "©", "®", "™", "§", "¶", "†", "‡", "•", "…", "–", "—", "±", "×", "÷", "≠", "≤", "≥", "≈", "∞", "°",
  "€", "£", "¥", "¢", "←", "→", "↑", "↓", "↔", "⇒", "✓", "✗", "α", "β", "γ", "δ", "π", "σ", "Ω", "μ",
];

const COMMON_EMOJIS = [
  "😀", "😊", "🎉", "👍", "👏", "🔥", "✨", "💡", "✅", "⚠️", "❌", "📌", "📝", "📎", "📅", "🚀",
  "💬", "🔍", "⭐", "❤️", "🙌", "🤝", "📊", "📁",
];

const SHORTCUTS: ReadonlyArray<[string, string]> = [
  ["⌘K / ⇧⌘P", "Open Command Palette"],
  ["⌘B / ⌘I / ⌘U", "Bold / Italic / Underline"],
  ["⌘Z / ⇧⌘Z", "Undo / Redo"],
  ["⌘F", "Find & Replace"],
  ["⌘S", "Save Document"],
  ["⌘P", "Print"],
  ["⌘0", "Reset Zoom to 100%"],
  ["⌘\\", "Clear Formatting"],
  ["⇧⌘G", "Word Count"],
];

export function DocsModalHost() {
  const ed = useEd();
  const scope = useScope();
  const modal = useSlice(docsUiSlice, (s) => s.modal);
  const wc = useSlice(wordCountSlice, (s) => s);
  const compat = useSlice(compatFindingsSlice, (s) => s);

  const close = () => setDocsUi({ modal: null }, scope);

  // Shared form state reset per modal open
  const [textA, setTextA] = useState("");
  const [textB, setTextB] = useState("");
  const [textC, setTextC] = useState("");
  const [numA, setNumA] = useState("3");
  const [numB, setNumB] = useState("3");
  const [flagA, setFlagA] = useState(false);

  useEffect(() => {
    if (!modal) return;
    if (modal.kind === "prompt") {
      setTextA(modal.initial);
    } else if (modal.kind === "link") {
      setTextA(modal.initialHref ?? "https://");
      setTextB(modal.initialText ?? "");
      setTextC(modal.initialTooltip ?? "");
    } else if (modal.kind === "tableInsert") {
      setNumA("3");
      setNumB("3");
    } else if (modal.kind === "splitCell") {
      setNumA("2");
      setNumB("1");
    } else if (modal.kind === "pageSetup") {
      setNumA("1");
      setNumB("1");
      setTextA("portrait");
    } else if (modal.kind === "watermark") {
      setTextA("CONFIDENTIAL");
    } else if (modal.kind === "field") {
      setTextA("PAGE");
    } else if (modal.kind === "bookmark") {
      setTextA("");
    } else if (modal.kind === "textLanguage") {
      setTextA("en-US");
    } else if (modal.kind === "pictureUrl") {
      setTextA("https://");
    } else if (modal.kind === "caption") {
      setTextA("Figure");
      setTextB("");
    } else if (modal.kind === "chartData") {
      setTextA("Category,Series 1,Series 2\nQ1,12,18\nQ2,19,24\nQ3,27,21\nQ4,32,29");
    } else {
      setTextA("");
      setTextB("");
      setTextC("");
      setFlagA(false);
    }
  }, [modal]);

  if (!modal) return null;

  const doc = ed?.doc ?? null;
  const inputCls =
    "h-8 w-full rounded-[5px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-2.5 text-[12px] text-[var(--misty-theme-text)]";
  const labelCls = "block text-[11px] font-medium text-[var(--misty-theme-text-muted)] mb-1";

  // Confirm modal
  if (modal.kind === "confirm") {
    return (
      <OfficeDialog
        open
        title={modal.title}
        size="sm"
        confirmLabel={modal.confirmLabel}
        cancelLabel={modal.cancelLabel}
        confirmVariant={modal.danger ? "danger" : "primary"}
        onOpenChange={(open) => {
          if (!open) {
            close();
            modal.onResolve(false);
          }
        }}
        onConfirm={() => {
          close();
          modal.onResolve(true);
        }}
      >
        <p className="text-[12px] text-[var(--misty-theme-text)]">{modal.message}</p>
        {modal.note ? (
          <p className="mt-2 text-[11px] text-[var(--misty-theme-text-muted)]">{modal.note}</p>
        ) : null}
      </OfficeDialog>
    );
  }

  // Prompt modal
  if (modal.kind === "prompt") {
    return (
      <OfficeDialog
        open
        title={modal.title}
        size="sm"
        confirmLabel={modal.confirmLabel}
        onOpenChange={(open) => {
          if (!open) {
            close();
            modal.onResolve(null);
          }
        }}
        onConfirm={() => {
          const val = textA;
          close();
          modal.onResolve(val);
        }}
      >
        <label className={labelCls}>{modal.label}</label>
        <input autoFocus value={textA} onChange={(e) => setTextA(e.target.value)} className={inputCls} />
      </OfficeDialog>
    );
  }

  // About
  if (modal.kind === "about") {
    return (
      <OfficeDialog open title="About Misty Docs" size="sm" cancelLabel="Close" onOpenChange={(o) => !o && close()}>
        <div className="space-y-2 text-[12px] text-[var(--misty-theme-text)]">
          <p className="font-medium text-[var(--misty-theme-text-bright)]">Misty Docs</p>
          <p className="text-[var(--misty-theme-text-muted)]">
            Local-first `.docx` word processor powered by WebAssembly and Misty UI.
          </p>
        </div>
      </OfficeDialog>
    );
  }

  // Shortcuts
  if (modal.kind === "shortcuts") {
    return (
      <OfficeDialog open title="Keyboard Shortcuts" size="md" cancelLabel="Close" onOpenChange={(o) => !o && close()}>
        <div className="divide-y divide-[var(--misty-theme-border)] text-[12px]">
          {SHORTCUTS.map(([keys, desc]) => (
            <div key={keys} className="flex items-center justify-between py-1.5">
              <span className="text-[var(--misty-theme-text)]">{desc}</span>
              <kbd className="rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--misty-theme-text-muted)]">
                {keys}
              </kbd>
            </div>
          ))}
        </div>
      </OfficeDialog>
    );
  }

  // Word Count
  if (modal.kind === "wordCount") {
    const figures = ed?.wordCount?.figures?.();
    const d = figures?.document;
    const s = figures?.selection;
    return (
      <OfficeDialog open title="Word Count" size="sm" cancelLabel="Close" onOpenChange={(o) => !o && close()}>
        <div className="space-y-1.5 text-[12px]">
          {[
            ["Pages", d?.pages ?? wc.rows?.pages?.document ?? "—", "—"],
            ["Words", d?.words ?? wc.rows?.words?.document ?? "—", s?.words ?? "—"],
            ["Characters (no spaces)", d?.characters ?? "—", s?.characters ?? "—"],
            ["Characters (with spaces)", d?.charactersWithSpaces ?? "—", s?.charactersWithSpaces ?? "—"],
            ["Paragraphs", d?.paragraphs ?? "—", s?.paragraphs ?? "—"],
          ].map(([label, total, sel]) => (
            <div
              key={String(label)}
              className="flex items-center justify-between border-b border-[var(--misty-theme-border)] py-1.5 last:border-0"
            >
              <span className="text-[var(--misty-theme-text-muted)]">{label}</span>
              <div className="flex items-center gap-4 tabular-nums text-[var(--misty-theme-text-bright)]">
                <span>{String(total)}</span>
                {s ? <span className="text-[var(--misty-theme-text-muted)]">{String(sel)}</span> : null}
              </div>
            </div>
          ))}
        </div>
      </OfficeDialog>
    );
  }

  // Hyperlink
  if (modal.kind === "link") {
    return (
      <OfficeDialog
        open
        title="Insert Hyperlink"
        size="sm"
        confirmLabel="Insert"
        onOpenChange={(o) => !o && close()}
        onConfirm={async () => {
          if (doc && ed && textA.trim()) {
            await ed.runToolbarEdit((a, b, c, d) =>
              (doc as any).insertHyperlink?.(a, b, c, d, textA.trim(), textB.trim() || textA.trim(), textC.trim() || null),
            );
          }
          close();
        }}
      >
        <div className="space-y-3">
          <div>
            <label className={labelCls}>URL</label>
            <input autoFocus value={textA} onChange={(e) => setTextA(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Display text (optional)</label>
            <input value={textB} onChange={(e) => setTextB(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Tooltip (optional)</label>
            <input value={textC} onChange={(e) => setTextC(e.target.value)} className={inputCls} />
          </div>
        </div>
      </OfficeDialog>
    );
  }

  // Insert Table
  if (modal.kind === "tableInsert") {
    return (
      <OfficeDialog
        open
        title="Insert Table"
        size="sm"
        confirmLabel="Insert"
        onOpenChange={(o) => !o && close()}
        onConfirm={async () => {
          if (doc && ed) {
            const rows = Math.max(1, Math.min(50, Number(numA) || 3));
            const cols = Math.max(1, Math.min(20, Number(numB) || 3));
            await ed.runToolbarEdit((a) => doc.insertTable(a, rows, cols));
          }
          close();
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Rows</label>
            <input type="number" min={1} max={50} value={numA} onChange={(e) => setNumA(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Columns</label>
            <input type="number" min={1} max={20} value={numB} onChange={(e) => setNumB(e.target.value)} className={inputCls} />
          </div>
        </div>
      </OfficeDialog>
    );
  }

  // Split Cell
  if (modal.kind === "splitCell") {
    return (
      <OfficeDialog
        open
        title="Split Cell"
        size="sm"
        confirmLabel="Split"
        onOpenChange={(o) => !o && close()}
        onConfirm={async () => {
          if (doc && ed) {
            const cols = Math.max(1, Math.min(10, Number(numA) || 2));
            const rows = Math.max(1, Math.min(10, Number(numB) || 1));
            await ed.runNodeEdit((n) => (doc as any).splitTableCell?.(n, rows, cols));
          }
          close();
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Columns</label>
            <input type="number" min={1} max={10} value={numA} onChange={(e) => setNumA(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Rows</label>
            <input type="number" min={1} max={10} value={numB} onChange={(e) => setNumB(e.target.value)} className={inputCls} />
          </div>
        </div>
      </OfficeDialog>
    );
  }

  // Symbol / Emoji Picker
  if (modal.kind === "symbol" || modal.kind === "emoji") {
    const items = modal.kind === "symbol" ? COMMON_SYMBOLS : COMMON_EMOJIS;
    return (
      <OfficeDialog
        open
        title={modal.kind === "symbol" ? "Insert Symbol" : "Insert Emoji"}
        size="sm"
        cancelLabel="Close"
        onOpenChange={(o) => !o && close()}
      >
        <div className="grid grid-cols-8 gap-1">
          {items.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={async () => {
                if (doc && ed) {
                  await ed.runToolbarEdit((a, b, c, d) =>
                    (doc as any).replaceRangeText?.(a, b, c, d, ch) ?? (doc as any).insertText?.(a, b, ch),
                  );
                }
                close();
              }}
              className="flex h-8 w-8 items-center justify-center rounded-[5px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] text-[15px] hover:bg-[var(--misty-theme-hover)]"
            >
              {ch}
            </button>
          ))}
        </div>
      </OfficeDialog>
    );
  }

  // Page Setup
  if (modal.kind === "pageSetup") {
    return (
      <OfficeDialog
        open
        title="Page Setup"
        size="sm"
        confirmLabel="Apply"
        onOpenChange={(o) => !o && close()}
        onConfirm={async () => {
          if (doc && ed) {
            const marginTwip = Math.round((Number(numA) || 1) * 1440);
            const landscape = textA === "landscape";
            await ed.runEdit(() =>
              (doc as any).setPageSetup?.(
                landscape ? 15840 : 12240,
                landscape ? 12240 : 15840,
                marginTwip,
                marginTwip,
                marginTwip,
                marginTwip,
              ),
            );
          }
          close();
        }}
      >
        <div className="space-y-3">
          <div>
            <label className={labelCls}>Orientation</label>
            <select value={textA} onChange={(e) => setTextA(e.target.value)} className={inputCls}>
              <option value="portrait">Portrait (8.5″ × 11″)</option>
              <option value="landscape">Landscape (11″ × 8.5″)</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Margins (inches)</label>
            <input type="number" step="0.25" min={0.25} max={3} value={numA} onChange={(e) => setNumA(e.target.value)} className={inputCls} />
          </div>
        </div>
      </OfficeDialog>
    );
  }

  // Watermark
  if (modal.kind === "watermark") {
    return (
      <OfficeDialog
        open
        title="Watermark"
        size="sm"
        confirmLabel="Apply"
        onOpenChange={(o) => !o && close()}
        onConfirm={async () => {
          if (doc && ed) {
            await ed.runEdit(() => (doc as any).setWatermark?.(textA.trim() || null));
          }
          close();
        }}
      >
        <label className={labelCls}>Watermark text (leave blank to remove)</label>
        <input value={textA} onChange={(e) => setTextA(e.target.value)} className={inputCls} />
      </OfficeDialog>
    );
  }

  // Bookmark
  if (modal.kind === "bookmark") {
    return (
      <OfficeDialog
        open
        title="Insert Bookmark"
        size="sm"
        confirmLabel="Add"
        onOpenChange={(o) => !o && close()}
        onConfirm={async () => {
          if (doc && ed && textA.trim()) {
            await ed.runToolbarEdit((a, b, c, d) => (doc as any).insertBookmark?.(a, b, c, d, textA.trim()));
          }
          close();
        }}
      >
        <label className={labelCls}>Bookmark name</label>
        <input autoFocus value={textA} onChange={(e) => setTextA(e.target.value)} placeholder="e.g. SectionOne" className={inputCls} />
      </OfficeDialog>
    );
  }

  // Field
  if (modal.kind === "field") {
    return (
      <OfficeDialog
        open
        title="Insert Field"
        size="sm"
        confirmLabel="Insert"
        onOpenChange={(o) => !o && close()}
        onConfirm={async () => {
          if (doc && ed && textA.trim()) {
            await ed.runToolbarEdit((a, b) => (doc as any).insertField?.(a, b, textA.trim()));
          }
          close();
        }}
      >
        <label className={labelCls}>Field code</label>
        <select value={textA} onChange={(e) => setTextA(e.target.value)} className={inputCls}>
          <option value="PAGE">Page Number (PAGE)</option>
          <option value="NUMPAGES">Total Pages (NUMPAGES)</option>
          <option value="DATE">Date (DATE)</option>
          <option value="AUTHOR">Author (AUTHOR)</option>
          <option value="TITLE">Title (TITLE)</option>
        </select>
      </OfficeDialog>
    );
  }

  // Compatibility Findings
  if (modal.kind === "compatFindings") {
    return (
      <OfficeDialog
        open
        title={compat.title || "Compatibility Report"}
        size="lg"
        cancelLabel="Close"
        onOpenChange={(o) => !o && close()}
      >
        <div className="space-y-3 text-[12px]">
          {compat.intro ? <p className="text-[var(--misty-theme-text-muted)]">{compat.intro}</p> : null}
          {compat.groups.length === 0 ? (
            <p className="text-[var(--misty-theme-text-muted)]">No compatibility findings reported for this document.</p>
          ) : (
            compat.groups.map((g) => (
              <div key={g.id} className="rounded-[6px] border border-[var(--misty-theme-border)] p-2.5">
                <div className="mb-1.5 flex items-center justify-between font-medium text-[var(--misty-theme-text-bright)]">
                  <span>{g.title}</span>
                  {g.total ? <span className="text-[11px] text-[var(--misty-theme-text-muted)]">{g.total}</span> : null}
                </div>
                <ul className="space-y-1 text-[11px] text-[var(--misty-theme-text)]">
                  {g.rows.map((r) => (
                    <li key={r.feature} className="flex items-center justify-between gap-2">
                      <span>{r.text}</span>
                      <span className="shrink-0 text-[var(--misty-theme-text-muted)]">{r.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </OfficeDialog>
    );
  }

  // Font Advanced
  if (modal.kind === "fontAdvanced") {
    return (
      <OfficeDialog
        open
        title="Font Options"
        size="sm"
        confirmLabel="Apply"
        onOpenChange={(o) => !o && close()}
        onConfirm={async () => {
          if (doc && ed) {
            await ed.runToolbarEdit((a, b, c, d) =>
              (doc as any).setCharacterFormat?.(a, b, c, d, JSON.stringify({ allCaps: flagA })),
            );
          }
          close();
        }}
      >
        <div className="space-y-2 text-[12px]">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={flagA} onChange={(e) => setFlagA(e.target.checked)} />
            All Caps
          </label>
          <div className="flex gap-2 pt-1">
            <Button size="sm" variant="secondary" onClick={() => ed?.toggleFormat?.("superscript")}>
              Superscript
            </Button>
            <Button size="sm" variant="secondary" onClick={() => ed?.toggleFormat?.("subscript")}>
              Subscript
            </Button>
          </div>
        </div>
      </OfficeDialog>
    );
  }

  // Text Language
  if (modal.kind === "textLanguage") {
    return (
      <OfficeDialog
        open
        title="Set Text Language"
        size="sm"
        confirmLabel="Apply"
        onOpenChange={(o) => !o && close()}
        onConfirm={async () => {
          if (doc && ed && textA) {
            await ed.runToolbarEdit((a, b, c, d) => (doc as any).setTextLanguage?.(a, b, c, d, textA));
          }
          close();
        }}
      >
        <label className={labelCls}>Language tag (BCP-47)</label>
        <select value={textA} onChange={(e) => setTextA(e.target.value)} className={inputCls}>
          <option value="en-US">English (United States)</option>
          <option value="en-GB">English (United Kingdom)</option>
          <option value="es-ES">Spanish</option>
          <option value="fr-FR">French</option>
          <option value="de-DE">German</option>
          <option value="ja-JP">Japanese</option>
          <option value="zh-CN">Chinese (Simplified)</option>
        </select>
      </OfficeDialog>
    );
  }

  // Generic lightweight dialog for remaining specialized modals (toc, caption, crossRef, dropCap, tabStops, pageBorders, headerFooter, noteSettings, convertNotes, restrictEditing, textToTable, tableToText, tableInsertCells, tableDeleteCells, tableBorders, tablePosition, altText, objectLayout, shapeShadow, pictureUrl, proofLanguages, dictionary, autocorrect, a11yCheck, controlProps, controlFill, formRoles, chartData)
  const titleMap: Record<string, string> = {
    toc: "Table of Contents",
    caption: "Insert Caption",
    crossRef: "Cross-reference",
    dropCap: "Drop Cap",
    tabStops: "Tab Stops",
    pageBorders: "Page Borders",
    headerFooter: "Header & Footer Settings",
    noteSettings: "Footnote & Endnote Settings",
    convertNotes: "Convert Footnotes & Endnotes",
    restrictEditing: "Restrict Editing",
    textToTable: "Convert Text to Table",
    tableToText: "Convert Table to Text",
    tableInsertCells: "Insert Cells",
    tableDeleteCells: "Delete Cells",
    tableBorders: "Table Borders & Shading",
    tablePosition: "Table Positioning",
    altText: "Object Alt Text",
    objectLayout: "Object Size & Layout",
    shapeShadow: "Shape Shadow",
    pictureUrl: "Insert Image from URL",
    proofLanguages: "Proofing Languages",
    dictionary: "Custom Dictionary",
    autocorrect: "AutoCorrect Options",
    a11yCheck: "Accessibility Check",
    controlProps: "Content Control Properties",
    controlFill: "Content Control Shading",
    formRoles: "Form Field Roles",
    chartData: "Edit Chart Data",
  };

  return (
    <OfficeDialog
      open
      title={titleMap[modal.kind] ?? "Document Options"}
      size="md"
      confirmLabel="Apply"
      onOpenChange={(o) => !o && close()}
      onConfirm={async () => {
        if (doc && ed) {
          if (modal.kind === "toc") {
            await ed.runToolbarEdit((a, b) => (doc as any).insertToc?.(a, b, 3));
          } else if (modal.kind === "textToTable") {
            await ed.runToolbarEdit((a, b, c, d) => (doc as any).textToTable?.(a, b, c, d, "\t"));
          } else if (modal.kind === "tableToText") {
            await ed.runNodeEdit((n) => (doc as any).tableToText?.(n, "\t"));
          } else if (modal.kind === "tableBorders") {
            await ed.runNodeEdit((n) => (doc as any).setTableBorders?.(n, "single", 4, "#888888"));
          } else if (modal.kind === "dropCap") {
            await ed.runNodeEdit((n) => (doc as any).setDropCap?.(n, "dropped", 3));
          }
        }
        close();
      }}
    >
      {modal.kind === "chartData" ? (
        <div>
          <label className={labelCls}>CSV Data</label>
          <textarea
            rows={6}
            value={textA}
            onChange={(e) => setTextA(e.target.value)}
            className="w-full rounded-[5px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] p-2 font-mono text-[11px] text-[var(--misty-theme-text)]"
          />
        </div>
      ) : (
        <div className="space-y-3 text-[12px]">
          <p className="text-[var(--misty-theme-text-muted)]">
            Configure {titleMap[modal.kind] ?? modal.kind} for the current selection or document.
          </p>
          {(modal.kind === "pictureUrl" || modal.kind === "altText" || modal.kind === "caption") ? (
            <div>
              <label className={labelCls}>
                {modal.kind === "pictureUrl" ? "Image URL" : modal.kind === "altText" ? "Description" : "Caption label"}
              </label>
              <input value={textA} onChange={(e) => setTextA(e.target.value)} className={inputCls} />
            </div>
          ) : null}
        </div>
      )}
    </OfficeDialog>
  );
}
