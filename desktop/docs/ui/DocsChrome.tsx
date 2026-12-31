// SPDX-License-Identifier: Apache-2.0

import { useEffect, useMemo, useRef } from "react";
import {
  ChevronDown,
  ExternalLink,
  Eye,
  GitCompareArrows,
  History,
  PenLine,
  Search,
  X,
} from "lucide-react";
import { Button } from "../../src";
import {
  OfficeColorPicker,
  OfficeCommandPalette,
  OfficeMenuBar,
  OfficeToolbar,
  type OfficeToolbarGroup,
  type OfficeToolbarItem,
} from "../../office-chrome";
import { buildDocsMenus, flattenMenusToCommands } from "../src/docsMenus";
import {
  docsUiSlice,
  openDocsPanel,
  setDocsUi,
  toggleDocsPanel,
  type DocsContextMenuItem,
} from "../src/docsUiStore";
import { useBootInert } from "../src/engineBoot";
import { useEd, useScope, useSlice } from "../src/scope";

const FONT_FAMILIES = [
  "Inter",
  "Calibri",
  "Cambria",
  "Arial",
  "Georgia",
  "Times New Roman",
  "Helvetica",
  "Verdana",
  "Trebuchet MS",
  "Courier New",
  "JetBrains Mono",
];

const FONT_SIZES = ["8", "9", "10", "10.5", "11", "12", "14", "16", "18", "20", "24", "28", "32", "36", "48", "72"];

const HIGHLIGHT_SWATCHES = [
  "#fef08a",
  "#bbf7d0",
  "#bae6fd",
  "#fbcfe8",
  "#fed7aa",
  "#e9d5ff",
  "#fecaca",
  "#e5e7eb",
];

function ContextMenuList({
  items,
  onClose,
}: {
  items: DocsContextMenuItem[];
  onClose: () => void;
}) {
  return (
    <div className="flex flex-col py-1">
      {items.map((item, idx) => {
        if (item.kind === "separator") {
          return <div key={`sep-${idx}`} className="my-1 h-px bg-[var(--misty-theme-border)]" />;
        }
        if (item.kind === "label") {
          return (
            <div
              key={`lbl-${idx}`}
              className="px-2.5 py-1 text-[11px] font-medium text-[var(--misty-theme-text-muted)]"
            >
              {item.label}
            </div>
          );
        }
        return (
          <button
            key={`item-${idx}-${item.label}`}
            type="button"
            disabled={item.disabled}
            onClick={() => {
              onClose();
              item.onSelect?.();
            }}
            className="flex w-full items-center justify-between gap-4 px-2.5 py-1.5 text-left text-[12px] text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)] disabled:opacity-40"
          >
            <span className="truncate">{item.label}</span>
            {item.shortcut ? (
              <span className="shrink-0 text-[11px] text-[var(--misty-theme-text-muted)]">
                {item.shortcut}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function DocsChrome() {
  const ed = useEd();
  const scope = useScope();
  const bootInert = useBootInert();
  const ui = useSlice(docsUiSlice, (s) => s);
  const ctxRef = useRef<HTMLDivElement | null>(null);

  const menus = useMemo(() => buildDocsMenus(ed, ui.fmt), [ed, ui.fmt, ui.reviewMode, ui.syncTick]);
  const commands = useMemo(() => flattenMenusToCommands(menus), [menus]);

  // Dismiss context menu / paste popup / link chip on outside click or Escape
  useEffect(() => {
    if (!ui.contextMenu && !ui.pasteOptions) return undefined;
    const onDown = (e: MouseEvent) => {
      if (ctxRef.current && e.target instanceof Node && ctxRef.current.contains(e.target)) return;
      setDocsUi({ contextMenu: null, pasteOptions: null }, scope);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDocsUi({ contextMenu: null, pasteOptions: null }, scope);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [ui.contextMenu, ui.pasteOptions, scope]);

  // Auto-dismiss transient toast
  useEffect(() => {
    if (!ui.toast) return undefined;
    const t = window.setTimeout(() => setDocsUi({ toast: null }, scope), 3600);
    return () => window.clearTimeout(t);
  }, [ui.toast, scope]);

  const styleOptions = useMemo(() => {
    const base = ["Normal", "Heading 1", "Heading 2", "Heading 3", "Title", "Subtitle", "Quote"];
    const extra = ed?.stylesList ?? [];
    const seen = new Set(base);
    const merged = [...base];
    for (const s of extra) {
      if (s && !seen.has(s)) {
        seen.add(s);
        merged.push(s);
      }
    }
    return merged;
  }, [ed?.stylesList, ui.syncTick]);

  const fmt = ui.fmt;
  const noDoc = !fmt.hasDoc;
  const noSel = !fmt.hasDoc || !fmt.hasSelection;

  const toolbarGroups = useMemo<OfficeToolbarGroup[]>(() => {
    const groups: OfficeToolbarGroup[] = [
      {
        id: "history",
        label: "History",
        items: [
          {
            id: "undo",
            label: "Undo",
            icon: "undo",
            shortcut: "⌘Z",
            disabled: !fmt.canUndo,
            onClick: () => ed?.undo?.(),
          },
          {
            id: "redo",
            label: "Redo",
            icon: "redo",
            shortcut: "⇧⌘Z",
            disabled: !fmt.canRedo,
            onClick: () => ed?.redo?.(),
          },
          {
            id: "painter",
            label: "Format Painter",
            icon: "paintbrush",
            active: fmt.painterActive,
            disabled: noSel,
            onClick: () => ed?.toggleFormatPainter?.(),
          },
        ],
      },
      {
        id: "style",
        label: "Style",
        items: [
          {
            kind: "custom",
            id: "style-select",
            label: "Paragraph Style",
            render: () => (
              <select
                aria-label="Paragraph style"
                disabled={noSel}
                value={fmt.styleName || "Normal"}
                onChange={(e) => ed?.applyParagraphStyle?.(e.target.value)}
                className="h-7 w-[112px] rounded-[5px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-2 text-[12px] text-[var(--misty-theme-text)] disabled:opacity-45"
              >
                {styleOptions.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            ),
          },
          {
            kind: "custom",
            id: "font-family",
            label: "Font Family",
            render: () => (
              <select
                aria-label="Font family"
                disabled={noSel}
                value={fmt.font || "Inter"}
                onChange={(e) => ed?.applyFontFamily?.(e.target.value)}
                className="h-7 w-[118px] rounded-[5px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-2 text-[12px] text-[var(--misty-theme-text)] disabled:opacity-45"
              >
                {fmt.font && !FONT_FAMILIES.includes(fmt.font) ? (
                  <option value={fmt.font}>{fmt.font}</option>
                ) : null}
                {FONT_FAMILIES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            ),
          },
          {
            kind: "custom",
            id: "font-size",
            label: "Font Size",
            render: () => (
              <select
                aria-label="Font size"
                disabled={noSel}
                value={fmt.size || "11"}
                onChange={(e) => {
                  const pt = Number(e.target.value);
                  if (Number.isFinite(pt) && pt > 0) ed?.applyFontSize?.(pt);
                }}
                className="h-7 w-[58px] rounded-[5px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-1.5 text-[12px] text-[var(--misty-theme-text)] disabled:opacity-45"
              >
                {fmt.size && !FONT_SIZES.includes(fmt.size) ? (
                  <option value={fmt.size}>{fmt.size}</option>
                ) : null}
                {FONT_SIZES.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            ),
          },
        ],
      },
      {
        id: "inline",
        label: "Formatting",
        items: [
          {
            id: "bold",
            label: "Bold",
            icon: "bold",
            shortcut: "⌘B",
            active: fmt.bold,
            disabled: noSel,
            onClick: () => ed?.toggleFormat?.("bold"),
          },
          {
            id: "italic",
            label: "Italic",
            icon: "italic",
            shortcut: "⌘I",
            active: fmt.italic,
            disabled: noSel,
            onClick: () => ed?.toggleFormat?.("italic"),
          },
          {
            id: "underline",
            label: "Underline",
            icon: "underline",
            shortcut: "⌘U",
            active: fmt.underline,
            disabled: noSel,
            onClick: () => ed?.toggleFormat?.("underline"),
          },
          {
            id: "strike",
            label: "Strikethrough",
            icon: "strike",
            active: fmt.strike,
            disabled: noSel,
            onClick: () => ed?.toggleFormat?.("strike"),
          },
          {
            kind: "custom",
            id: "text-color",
            label: "Text Color",
            render: () => (
              <OfficeColorPicker
                title="Text color"
                value={fmt.color || "#000000"}
                resetLabel="Automatic"
                onChange={(hex) => ed?.applyTextColor?.(hex ?? "")}
                trigger={
                  <button
                    type="button"
                    disabled={noSel}
                    title="Text color"
                    className="inline-flex h-7 items-center gap-0.5 rounded-[5px] px-1.5 text-[12px] font-semibold text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)] disabled:opacity-40"
                  >
                    <span className="flex flex-col items-center leading-none">
                      <span>A</span>
                      <span
                        className="mt-0.5 h-[3px] w-3 rounded-[1px]"
                        style={{ backgroundColor: fmt.color || "var(--misty-theme-text)" }}
                      />
                    </span>
                    <ChevronDown size={11} strokeWidth={1.75} className="opacity-60" />
                  </button>
                }
              />
            ),
          },
          {
            kind: "custom",
            id: "highlight-color",
            label: "Highlight Color",
            render: () => (
              <OfficeColorPicker
                title="Highlight"
                value={fmt.highlight || undefined}
                swatches={HIGHLIGHT_SWATCHES}
                resetLabel="No highlight"
                onChange={(hex) => ed?.applyHighlight?.(hex ?? "none")}
                trigger={
                  <button
                    type="button"
                    disabled={noSel}
                    title="Highlight color"
                    className="inline-flex h-7 items-center gap-0.5 rounded-[5px] px-1.5 text-[12px] text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)] disabled:opacity-40"
                  >
                    <span
                      className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] border border-[var(--misty-theme-border)] text-[10px] font-semibold"
                      style={{ backgroundColor: fmt.highlight || "transparent" }}
                    >
                      ab
                    </span>
                    <ChevronDown size={11} strokeWidth={1.75} className="opacity-60" />
                  </button>
                }
              />
            ),
          },
          {
            id: "clear-fmt",
            label: "Clear Formatting",
            icon: "remove_formatting",
            shortcut: "⌘\\",
            disabled: noSel,
            onClick: () => ed?.clearFormattingCommand?.(),
          },
        ],
      },
      {
        id: "paragraph",
        label: "Paragraph",
        items: [
          {
            id: "align-left",
            label: "Align Left",
            icon: "align_left",
            active: fmt.align === "left",
            disabled: noSel,
            onClick: () => ed?.applyParagraphAlign?.("left"),
          },
          {
            id: "align-center",
            label: "Align Center",
            icon: "align_center",
            active: fmt.align === "center",
            disabled: noSel,
            onClick: () => ed?.applyParagraphAlign?.("center"),
          },
          {
            id: "align-right",
            label: "Align Right",
            icon: "align_right",
            active: fmt.align === "right",
            disabled: noSel,
            onClick: () => ed?.applyParagraphAlign?.("right"),
          },
          {
            id: "align-justify",
            label: "Justify",
            icon: "align_justify",
            active: fmt.align === "justify",
            disabled: noSel,
            onClick: () => ed?.applyParagraphAlign?.("justify"),
          },
          {
            id: "list-bullet",
            label: "Bulleted List",
            icon: "list_bullet",
            active: fmt.listKind === "bullet",
            disabled: noSel,
            onClick: () => ed?.applyListKind?.(fmt.listKind === "bullet" ? "" : "bullet"),
          },
          {
            id: "list-number",
            label: "Numbered List",
            icon: "list_number",
            active: fmt.listKind === "decimal",
            disabled: noSel,
            onClick: () => ed?.applyListKind?.(fmt.listKind === "decimal" ? "" : "decimal"),
          },
          {
            id: "list-check",
            label: "Checklist",
            icon: "checklist",
            active: fmt.listKind === "check",
            disabled: noSel,
            onClick: () => ed?.applyListKind?.(fmt.listKind === "check" ? "" : "check"),
          },
        ],
      },
      {
        id: "insert",
        label: "Insert",
        items: [
          {
            id: "insert-link",
            label: "Insert Link",
            icon: "link",
            shortcut: "⌘K",
            disabled: noDoc,
            onClick: () => setDocsUi({ modal: { kind: "link" } }, scope),
          },
          {
            id: "insert-table",
            label: "Insert Table",
            icon: "table",
            disabled: noDoc,
            onClick: () => setDocsUi({ modal: { kind: "tableInsert" } }, scope),
          },
          {
            id: "insert-image",
            label: "Insert Image",
            icon: "image",
            disabled: noDoc,
            onClick: () => ed?.insertImageFromFile?.(),
          },
          {
            id: "insert-comment",
            label: "Add Comment",
            icon: "comment",
            disabled: noDoc,
            onClick: () => openDocsPanel("review", scope),
          },
        ],
      },
      {
        id: "tools",
        label: "Tools",
        items: [
          {
            id: "find",
            label: "Find & Replace",
            icon: "search",
            shortcut: "⌘F",
            active: ui.activePanel === "find",
            disabled: noDoc,
            onClick: () => toggleDocsPanel("find", scope),
          },
          {
            id: "para-props",
            label: "Paragraph Properties",
            icon: "sliders",
            active: ui.activePanel === "paragraph",
            disabled: noSel,
            onClick: () => toggleDocsPanel("paragraph", scope),
          },
          {
            id: "formatting-marks",
            label: "Show Formatting Marks",
            icon: "pilcrow",
            active: fmt.formattingMarks,
            disabled: noDoc,
            onClick: () => ed?.toggleFormattingMarks?.(),
          },
        ],
      },
    ];

    // Contextual triggers for Table, Object, Chart, Header/Footer
    const contextual: OfficeToolbarItem[] = [];
    if (fmt.inTable) {
      contextual.push(
        {
          id: "ctx-table",
          label: "Table Properties",
          icon: "table",
          text: "Table",
          active: ui.activePanel === "table",
          onClick: () => toggleDocsPanel("table", scope),
        },
        {
          id: "ctx-table-borders",
          label: "Table Borders",
          icon: "border_all",
          onClick: () => setDocsUi({ modal: { kind: "tableBorders" } }, scope),
        },
      );
    }
    if (fmt.hasObject) {
      contextual.push({
        id: "ctx-object",
        label: "Object Size & Layout",
        icon: "layers",
        text: fmt.objectKind === "chart" ? "Chart" : "Object",
        active: ui.activePanel === (fmt.objectKind === "chart" ? "chart" : "object"),
        onClick: () => toggleDocsPanel(fmt.objectKind === "chart" ? "chart" : "object", scope),
      });
    }
    if (fmt.inHeaderFooter) {
      contextual.push({
        id: "ctx-hf-close",
        label: "Close Header & Footer",
        icon: "close",
        text: "Close Header/Footer",
        onClick: () => ed?.exitRunningContent?.(),
      });
    }
    if (contextual.length > 0) {
      groups.push({ id: "contextual", label: "Contextual", items: contextual });
    }
    return groups;
  }, [ed, fmt, noDoc, noSel, scope, styleOptions, ui.activePanel]);

  return (
    <div {...bootInert} className="shrink-0">
      <OfficeMenuBar
        menus={menus}
        onOpenCommandPalette={() => setDocsUi({ commandPaletteOpen: true }, scope)}
        leading={
          <div className="flex items-center gap-2 pr-1">
            <span
              className="max-w-[180px] truncate text-[12px] font-medium text-[var(--misty-theme-text-bright)]"
              title={ui.docName}
            >
              {ui.docName}
            </span>
            {ui.dirty ? (
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--misty-theme-text-muted)]"
                title="Unsaved changes"
              />
            ) : null}
          </div>
        }
        trailing={
          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center rounded-[5px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-1.5 py-0.5 text-[11px] text-[var(--misty-theme-text)]">
              {ui.reviewMode === "viewing" ? (
                <Eye size={12} strokeWidth={1.75} className="mr-1 opacity-70" />
              ) : ui.reviewMode === "suggesting" ? (
                <GitCompareArrows size={12} strokeWidth={1.75} className="mr-1 opacity-70" />
              ) : (
                <PenLine size={12} strokeWidth={1.75} className="mr-1 opacity-70" />
              )}
              <select
                aria-label="Document mode"
                disabled={noDoc}
                value={ui.reviewMode}
                onChange={(e) =>
                  ed?.setReviewMode?.(e.target.value as "editing" | "suggesting" | "viewing")
                }
                className="bg-transparent text-[11px] text-[var(--misty-theme-text)] outline-none"
              >
                <option value="editing">Editing</option>
                <option value="suggesting">Suggesting</option>
                <option value="viewing">Viewing</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => setDocsUi({ commandPaletteOpen: true }, scope)}
              title="Search commands (⌘K)"
              className="inline-flex h-6 items-center gap-1 rounded-[5px] border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-2 text-[11px] text-[var(--misty-theme-text-muted)] hover:bg-[var(--misty-theme-hover)] hover:text-[var(--misty-theme-text)]"
            >
              <Search size={11} strokeWidth={1.75} />
              <span>⌘K</span>
            </button>
          </div>
        }
      />

      <OfficeToolbar groups={toolbarGroups} />

      {/* Contextual banners */}
      {ui.reviewMode === "viewing" ? (
        <div className="flex items-center justify-between border-b border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-3 py-1.5 text-[12px] text-[var(--misty-theme-text)]">
          <span>
            Viewing mode — read-only{ui.readOnlyReason ? ` (${ui.readOnlyReason})` : ""}.
          </span>
          <Button size="sm" variant="secondary" onClick={() => ed?.setReviewMode?.("editing")}>
            Switch to Editing
          </Button>
        </div>
      ) : null}

      {ui.reviewMode === "suggesting" ? (
        <div className="flex items-center justify-between border-b border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-3 py-1.5 text-[12px] text-[var(--misty-theme-text)]">
          <span>Suggesting mode — edits are recorded as tracked changes.</span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="quiet" onClick={() => openDocsPanel("review", scope)}>
              Review panel
            </Button>
            <Button size="sm" variant="secondary" onClick={() => ed?.setReviewMode?.("editing")}>
              Done suggesting
            </Button>
          </div>
        </div>
      ) : null}

      {ui.versionPreview ? (
        <div className="flex items-center justify-between border-b border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-3 py-1.5 text-[12px] text-[var(--misty-theme-text)]">
          <span className="flex items-center gap-1.5">
            <History size={13} strokeWidth={1.75} />
            Previewing version: {ui.versionPreview.label}
          </span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="primary" onClick={ui.versionPreview.onRestore}>
              Restore this version
            </Button>
            <Button size="sm" variant="quiet" onClick={ui.versionPreview.onExit}>
              Return to current
            </Button>
          </div>
        </div>
      ) : null}

      {ui.draftRecovery ? (
        <div className="flex items-center justify-between border-b border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-3 py-1.5 text-[12px] text-[var(--misty-theme-text)]">
          <span>{ui.draftRecovery.label}</span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="primary" onClick={ui.draftRecovery.onRestore}>
              Restore draft
            </Button>
            <Button size="sm" variant="quiet" onClick={ui.draftRecovery.onDiscard}>
              Discard
            </Button>
          </div>
        </div>
      ) : null}

      {/* Floating Link Chip */}
      {ui.linkChip ? (
        <div
          style={{ left: ui.linkChip.x, top: ui.linkChip.y }}
          className="fixed z-40 flex items-center gap-2 rounded-[6px] border border-[var(--misty-theme-border-strong)] bg-[var(--misty-theme-card)] px-2.5 py-1.5 text-[12px] text-[var(--misty-theme-text)] shadow-md"
        >
          <a
            href={ui.linkChip.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex max-w-[240px] items-center gap-1 truncate text-[var(--misty-theme-text-bright)] underline"
          >
            <ExternalLink size={12} strokeWidth={1.75} />
            <span className="truncate">{ui.linkChip.label || ui.linkChip.href}</span>
          </a>
          <button
            type="button"
            onClick={() =>
              setDocsUi(
                {
                  linkChip: null,
                  modal: {
                    kind: "link",
                    initialHref: ui.linkChip?.href,
                    initialText: ui.linkChip?.label,
                  },
                },
                scope,
              )
            }
            className="rounded px-1.5 py-0.5 text-[11px] hover:bg-[var(--misty-theme-hover)]"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => setDocsUi({ linkChip: null }, scope)}
            aria-label="Dismiss link preview"
            className="rounded p-0.5 text-[var(--misty-theme-text-muted)] hover:bg-[var(--misty-theme-hover)]"
          >
            <X size={12} strokeWidth={1.75} />
          </button>
        </div>
      ) : null}

      {/* Floating Context Menu */}
      {ui.contextMenu ? (
        <div
          ref={ctxRef}
          role="menu"
          style={{
            left: Math.min(ui.contextMenu.x, Math.max(8, window.innerWidth - 220)),
            top: Math.min(ui.contextMenu.y, Math.max(8, window.innerHeight - 280)),
          }}
          className="fixed z-50 min-w-[200px] rounded-[7px] border border-[var(--misty-theme-border-strong)] bg-[var(--misty-theme-card)] shadow-lg"
        >
          <ContextMenuList
            items={ui.contextMenu.items}
            onClose={() => setDocsUi({ contextMenu: null }, scope)}
          />
        </div>
      ) : null}

      {/* Floating Paste Options */}
      {ui.pasteOptions ? (
        <div
          ref={ctxRef}
          style={{ left: ui.pasteOptions.x, top: ui.pasteOptions.y }}
          className="fixed z-50 flex items-center gap-1 rounded-[6px] border border-[var(--misty-theme-border-strong)] bg-[var(--misty-theme-card)] p-1 text-[11px] shadow-md"
        >
          {[
            { id: "keep", label: "Keep Formatting" },
            { id: "merge", label: "Merge Formatting" },
            { id: "text", label: "Plain Text" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                const pick = ui.pasteOptions?.onPick;
                setDocsUi({ pasteOptions: null }, scope);
                pick?.(opt.id);
              }}
              className="rounded px-2 py-1 text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
            >
              {opt.label}
            </button>
          ))}
        </div>
      ) : null}

      {/* Toast / Undo Snackbar */}
      {ui.toast ? (
        <div className="fixed bottom-10 right-4 z-50 rounded-[6px] border border-[var(--misty-theme-border-strong)] bg-[var(--misty-theme-card)] px-3 py-2 text-[12px] text-[var(--misty-theme-text-bright)] shadow-md">
          {ui.toast.text}
        </div>
      ) : null}

      {ui.undoSnackbar ? (
        <div className="fixed bottom-10 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-[6px] border border-[var(--misty-theme-border-strong)] bg-[var(--misty-theme-card)] px-3 py-2 text-[12px] text-[var(--misty-theme-text)] shadow-md">
          <span>{ui.undoSnackbar.text}</span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const fn = ui.undoSnackbar?.onUndo;
              setDocsUi({ undoSnackbar: null }, scope);
              fn?.();
            }}
          >
            Undo
          </Button>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setDocsUi({ undoSnackbar: null }, scope)}
            className="text-[var(--misty-theme-text-muted)] hover:text-[var(--misty-theme-text)]"
          >
            <X size={13} strokeWidth={1.75} />
          </button>
        </div>
      ) : null}

      <OfficeCommandPalette
        open={ui.commandPaletteOpen}
        onOpenChange={(open) => setDocsUi({ commandPaletteOpen: open }, scope)}
        commands={commands}
        placeholder="Type a document command…"
      />
    </div>
  );
}
