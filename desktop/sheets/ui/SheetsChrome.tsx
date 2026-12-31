// SPDX-License-Identifier: Apache-2.0

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlignVerticalJustifyCenter,
  ArrowDownAZ,
  ArrowUpZA,
  Check,
  ChevronRight,
  Columns2,
  Combine,
  Filter,
  Grid2x2,
  PaintBucket,
  RotateCw,
  Type,
} from "lucide-react";
import { Button } from "../../src/controls/Button";
import { Popover, PopoverContent, PopoverTrigger } from "../../src/overlays/Popover";
import {
  OfficeColorPicker,
  OfficeCommandPalette,
  OfficeDialog,
  OfficeGlyph,
  OfficeMenuBar,
  OfficeToolbar,
  type OfficeCommandSpec,
  type OfficeToolbarGroup,
} from "../../office-chrome";
import { all as allCommands } from "../src/commands";
import { chromeSlice } from "../src/scope";
import {
  setSheetsUi,
  sheetsUiSlice,
  type SheetsContextMenuItem,
} from "../src/sheetsUiStore";
import {
  BD_TITLES,
  SIZE_LADDER,
  borderColor,
  borderStyle,
  canvas,
  commitDocRename,
  doRedo,
  doUndo,
  fontFamilies,
  fontStack,
  getLiveSheetsMenus,
  openPanel,
  openSettings,
  painter,
  setBorderColorValue,
  setBorderStyleValue,
  setFreeze,
  setPainter,
  setScrollSpeed,
  sortRange,
  toggleFilter,
} from "../src/editor.core";
import {
  adjustDecimals,
  armPainter,
  mergeVariant,
  setAlign,
  setBorder,
  setFill,
  setFontColor,
  setFontName,
  setFontSize,
  setIndent,
  setNumberFormat,
  setRotation,
  setTextOverflow,
  setValign,
  stepFontSize,
  toggleBold,
  toggleItalic,
  toggleStrike,
  toggleUnderline,
} from "../src/editor.formatting";
import { closeSheetMenu, customFormatDialog, sortDialog } from "../src/editor.dialogs";
import { applyTheme, currentTheme } from "../src/editor.paint";
import { colName } from "../src/editor.find";

const NUMFMT_OPTIONS: [string, string][] = [
  ["", "General"],
  ["0.00", "Number (0.00)"],
  ["#,##0", "Thousands (1,000)"],
  ["#,##0.00", "Thousands (1,000.00)"],
  ["$#,##0.00", "Currency ($1,000.00)"],
  ['_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)', "Accounting"],
  ["0%", "Percent (10%)"],
  ["0.00%", "Percent (10.00%)"],
  ["yyyy-mm-dd", "Short date"],
  ["d-mmm-yy", "Date (15-Jan-25)"],
  ["h:mm AM/PM", "Time"],
  ["0.00E+00", "Scientific"],
  ["@", "Plain text"],
];

const BORDER_KINDS = [
  "all",
  "inner",
  "outer",
  "horizontal",
  "vertical",
  "none",
  "top",
  "bottom",
  "left",
  "right",
  "topandbottom",
  "bottomdouble",
  "bottomthick",
] as const;

const BORDER_GLYPH_MAP: Record<string, string> = {
  all: "border_all",
  inner: "border_inner",
  outer: "border_outer",
  horizontal: "border_inner",
  vertical: "border_inner",
  none: "border_none",
  top: "border_top",
  bottom: "border_bottom",
  left: "border_left",
  right: "border_right",
  topandbottom: "border_top",
  bottomdouble: "border_bottom",
  bottomthick: "border_bottom",
};

function ContextMenuList({
  items,
  onClose,
}: {
  items: SheetsContextMenuItem[];
  onClose: () => void;
}) {
  const [openSub, setOpenSub] = useState<number | null>(null);

  return (
    <div className="min-w-44 rounded-md border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] py-1 text-xs text-[var(--misty-theme-text)] shadow-lg">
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
        const hasChildren = Boolean(item.children?.length);
        return (
          <div
            key={`${item.label}-${idx}`}
            className="relative"
            onMouseEnter={() => setOpenSub(hasChildren ? idx : null)}
          >
            <button
              type="button"
              disabled={item.disabled}
              className={`flex w-full items-center gap-2 px-2.5 py-1 text-left transition-colors disabled:opacity-40 ${
                item.danger
                  ? "text-red-500 hover:bg-[var(--misty-theme-hover)]"
                  : "hover:bg-[var(--misty-theme-hover)]"
              }`}
              onClick={(e) => {
                e.stopPropagation();
                if (hasChildren) {
                  setOpenSub(openSub === idx ? null : idx);
                  return;
                }
                item.onSelect?.();
                onClose();
              }}
            >
              <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
                {item.checked ? <Check className="h-3 w-3" strokeWidth={2} /> : null}
              </span>
              <span className="flex-1 truncate">{item.label}</span>
              {item.shortcut ? (
                <span className="ml-3 text-[10px] text-[var(--misty-theme-text-muted)]">
                  {item.shortcut}
                </span>
              ) : null}
              {hasChildren ? (
                <ChevronRight className="h-3 w-3 text-[var(--misty-theme-text-muted)]" strokeWidth={1.75} />
              ) : null}
            </button>
            {hasChildren && openSub === idx && item.children ? (
              <div className="absolute left-full top-0 z-50 -mt-1 ml-0.5">
                <ContextMenuList items={item.children} onClose={onClose} />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function SheetsContextMenu() {
  const ctx = sheetsUiSlice.use((s) => s.contextMenu);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ctx) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) closeSheetMenu();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSheetMenu();
    };
    window.addEventListener("mousedown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [ctx]);

  if (!ctx) return null;
  const left = Math.max(4, Math.min(ctx.x, window.innerWidth - 220));
  const top = Math.max(4, Math.min(ctx.y, window.innerHeight - 280));
  return (
    <div ref={ref} className="fixed z-50" style={{ left, top }}>
      <ContextMenuList items={ctx.items} onClose={closeSheetMenu} />
    </div>
  );
}

function SheetsColumnFilter() {
  const filter = sheetsUiSlice.use((s) => s.columnFilter);
  const [query, setQuery] = useState("");
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filter) return;
    setQuery("");
    setChecked(new Set(filter.values.filter((v) => v.c).map((v) => v.v)));
  }, [filter]);

  useEffect(() => {
    if (!filter) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) closeSheetMenu();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSheetMenu();
    };
    window.addEventListener("mousedown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [filter]);

  if (!filter) return null;
  const q = query.trim().toLowerCase();
  const visible = q
    ? filter.values.filter((item) => (item.v || "(Blanks)").toLowerCase().includes(q))
    : filter.values;
  const allChecked = visible.length > 0 && visible.every((item) => checked.has(item.v));
  const left = Math.max(4, Math.min(filter.x, window.innerWidth - 260));
  const top = Math.max(4, Math.min(filter.y, window.innerHeight - 360));

  return (
    <div
      ref={ref}
      className="fixed z-50 flex w-60 flex-col gap-1.5 rounded-md border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] p-2.5 text-xs text-[var(--misty-theme-text)] shadow-lg"
      style={{ left, top }}
    >
      <div className="font-medium text-[var(--misty-theme-text-muted)]">
        Filter column {colName(filter.col)}
      </div>
      <div className="flex flex-col gap-0.5">
        <button
          type="button"
          className="flex items-center gap-1.5 rounded px-2 py-1 text-left hover:bg-[var(--misty-theme-hover)]"
          onClick={() => filter.onSort(true)}
        >
          <ArrowDownAZ className="h-3.5 w-3.5" strokeWidth={1.75} />
          Sort A → Z
        </button>
        <button
          type="button"
          className="flex items-center gap-1.5 rounded px-2 py-1 text-left hover:bg-[var(--misty-theme-hover)]"
          onClick={() => filter.onSort(false)}
        >
          <ArrowUpZA className="h-3.5 w-3.5" strokeWidth={1.75} />
          Sort Z → A
        </button>
        <button
          type="button"
          className="flex items-center gap-1.5 rounded px-2 py-1 text-left hover:bg-[var(--misty-theme-hover)]"
          onClick={() => filter.onCondition()}
        >
          <Filter className="h-3.5 w-3.5" strokeWidth={1.75} />
          {filter.custom ? "Edit condition…" : "Filter by condition…"}
        </button>
      </div>
      {filter.truncated ? (
        <div className="text-[11px] text-[var(--misty-theme-text-muted)]">
          Showing first {filter.values.length} distinct values.
        </div>
      ) : null}
      <input
        type="search"
        value={query}
        placeholder="Search values"
        className="h-7 rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-2 text-xs text-[var(--misty-theme-text)]"
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.stopPropagation()}
      />
      <label className="flex items-center gap-2 px-1 py-0.5 font-medium">
        <input
          type="checkbox"
          checked={allChecked}
          onChange={(e) => {
            const next = new Set(checked);
            if (e.target.checked) {
              for (const item of visible) next.add(item.v);
            } else {
              for (const item of visible) next.delete(item.v);
            }
            setChecked(next);
          }}
        />
        <span>(Select all)</span>
      </label>
      <div className="max-h-40 space-y-0.5 overflow-y-auto border-y border-[var(--misty-theme-border)] py-1">
        {visible.map((item) => (
          <label
            key={item.v}
            className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 hover:bg-[var(--misty-theme-hover)]"
          >
            <input
              type="checkbox"
              checked={checked.has(item.v)}
              onChange={(e) => {
                const next = new Set(checked);
                if (e.target.checked) next.add(item.v);
                else next.delete(item.v);
                setChecked(next);
              }}
            />
            <span className="truncate">{item.v || "(Blanks)"}</span>
          </label>
        ))}
      </div>
      <div className="flex justify-end gap-1.5 pt-1">
        <Button size="sm" variant="quiet" onClick={() => filter.onClear()}>
          Clear
        </Button>
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            const excluded = filter.values.filter((v) => !checked.has(v.v)).map((v) => v.v);
            filter.onApply(excluded);
          }}
        >
          Apply
        </Button>
      </div>
    </div>
  );
}

function SheetsSettingsDialog() {
  const open = sheetsUiSlice.use((s) => s.settingsOpen);
  const scrollSpeed = sheetsUiSlice.use((s) => s.scrollSpeed);
  const [theme, setTheme] = useState(() => currentTheme());

  useEffect(() => {
    if (open) setTheme(currentTheme());
  }, [open]);

  if (!open) return null;

  return (
    <OfficeDialog
      open={open}
      title="Sheets Settings"
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setSheetsUi({ settingsOpen: false });
          canvas?.focus();
        }
      }}
      size="sm"
      footer={
        <Button
          size="sm"
          variant="primary"
          onClick={() => {
            setSheetsUi({ settingsOpen: false });
            canvas?.focus();
          }}
        >
          Done
        </Button>
      }
    >
      <div className="space-y-4 text-xs text-[var(--misty-theme-text)]">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label htmlFor="sheets-set-scroll" className="font-medium">
              Scroll speed
            </label>
            <span className="font-mono text-[var(--misty-theme-text-muted)]">
              {scrollSpeed.toFixed(2)}
            </span>
          </div>
          <input
            id="sheets-set-scroll"
            type="range"
            min={0.2}
            max={2.0}
            step={0.05}
            value={scrollSpeed}
            className="w-full"
            onChange={(e) => setScrollSpeed(parseFloat(e.target.value), true)}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="sheets-set-theme" className="block font-medium">
            Appearance
          </label>
          <select
            id="sheets-set-theme"
            value={theme}
            className="h-8 w-full rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-2 text-xs text-[var(--misty-theme-text)]"
            onChange={(e) => {
              setTheme(e.target.value);
              applyTheme(e.target.value);
            }}
          >
            <option value="auto">Match system</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>
      </div>
    </OfficeDialog>
  );
}

export function SheetsChrome() {
  const docName = chromeSlice.use((s) => s.docName);
  const docState = chromeSlice.use((s) => s.docState);
  const fmt = sheetsUiSlice.use((s) => s.fmt);
  const contextual = sheetsUiSlice.use((s) => s.contextual);
  const syncTick = sheetsUiSlice.use((s) => s.syncTick);
  const commandPaletteOpen = sheetsUiSlice.use((s) => s.commandPaletteOpen);
  const renaming = sheetsUiSlice.use((s) => s.renaming);

  const [renameDraft, setRenameDraft] = useState(docName);
  const [bdStyle, setBdStyle] = useState(borderStyle);
  const [bdColor, setBdColor] = useState(borderColor);
  const renameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!renaming) return;
    setRenameDraft(docName);
    requestAnimationFrame(() => {
      renameRef.current?.focus();
      renameRef.current?.select();
    });
  }, [renaming, docName]);

  const menus = useMemo(() => getLiveSheetsMenus(), [syncTick, fmt]);

  const paletteCommands: OfficeCommandSpec[] = useMemo(() => {
    return allCommands()
      .filter((c) => !c.hidden())
      .map((c) => ({
        id: c.id,
        label: c.label || c.id,
        group: c.id.split(".")[0]?.toUpperCase(),
        run: () => {
          c.run();
          canvas?.focus();
        },
      }));
  }, [commandPaletteOpen, syncTick]);

  const families = useMemo(() => {
    try {
      return fontFamilies();
    } catch {
      return [];
    }
  }, [syncTick]);

  const groups: OfficeToolbarGroup[] = useMemo(() => {
    const list: OfficeToolbarGroup[] = [
      {
        id: "history",
        label: "History",
        items: [
          {
            id: "undo",
            label: fmt.undoTip || "Undo",
            icon: "undo",
            disabled: !fmt.canUndo,
            shortcut: "⌘Z",
            onClick: () => {
              doUndo();
              canvas?.focus();
            },
          },
          {
            id: "redo",
            label: fmt.redoTip || "Redo",
            icon: "redo",
            disabled: !fmt.canRedo,
            shortcut: "⇧⌘Z",
            onClick: () => {
              doRedo();
              canvas?.focus();
            },
          },
          {
            id: "painter",
            label: "Format painter",
            icon: "paintbrush",
            active: fmt.painterActive,
            onClick: () => {
              if (painter) setPainter(null);
              else armPainter(false);
              canvas?.focus();
            },
          },
        ],
      },
      {
        id: "font",
        label: "Font",
        items: [
          {
            kind: "custom",
            id: "font-family",
            label: "Font family",
            render: () => (
              <select
                aria-label="Font family"
                value={fmt.font}
                className="h-6 w-28 rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-1.5 text-xs text-[var(--misty-theme-text)]"
                onChange={(e) => {
                  setFontName(e.target.value);
                  canvas?.focus();
                }}
              >
                <option value="">Default</option>
                {families.map((f: { n: string }) => (
                  <option key={f.n} value={f.n} style={{ fontFamily: fontStack(f.n) }}>
                    {f.n}
                  </option>
                ))}
              </select>
            ),
          },
          {
            kind: "custom",
            id: "font-size",
            label: "Font size",
            render: () => (
              <select
                aria-label="Font size"
                value={fmt.size}
                className="h-6 w-14 rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-1 text-xs text-[var(--misty-theme-text)]"
                onChange={(e) => {
                  const n = parseFloat(e.target.value);
                  setFontSize(Number.isFinite(n) && n > 0 ? n : 0);
                  canvas?.focus();
                }}
              >
                <option value="">Auto</option>
                {SIZE_LADDER.map((n) => (
                  <option key={n} value={String(n)}>
                    {n}
                  </option>
                ))}
              </select>
            ),
          },
          {
            id: "bold",
            label: "Bold",
            icon: "bold",
            active: fmt.bold,
            shortcut: "⌘B",
            onClick: () => {
              toggleBold();
              canvas?.focus();
            },
          },
          {
            id: "italic",
            label: "Italic",
            icon: "italic",
            active: fmt.italic,
            shortcut: "⌘I",
            onClick: () => {
              toggleItalic();
              canvas?.focus();
            },
          },
          {
            id: "underline",
            label: "Underline",
            icon: "underline",
            active: fmt.underline,
            shortcut: "⌘U",
            onClick: () => {
              toggleUnderline();
              canvas?.focus();
            },
          },
          {
            id: "strike",
            label: "Strikethrough",
            icon: "strike",
            active: fmt.strike,
            onClick: () => {
              toggleStrike();
              canvas?.focus();
            },
          },
          {
            kind: "custom",
            id: "font-color",
            label: "Font color",
            render: () => (
              <OfficeColorPicker
                title="Font color"
                resetLabel="Automatic"
                onChange={(hex: string | null) => {
                  setFontColor(hex ? hex.replace(/^#/, "") : "");
                  canvas?.focus();
                }}
                trigger={
                  <button
                    type="button"
                    title="Font color"
                    aria-label="Font color"
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
                  >
                    <Type className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                }
              />
            ),
          },
          {
            kind: "custom",
            id: "fill-color",
            label: "Fill color",
            render: () => (
              <OfficeColorPicker
                title="Fill color"
                resetLabel="No fill"
                onChange={(hex: string | null) => {
                  setFill(hex ? hex.replace(/^#/, "") : "");
                  canvas?.focus();
                }}
                trigger={
                  <button
                    type="button"
                    title="Fill color"
                    aria-label="Fill color"
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
                  >
                    <PaintBucket className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                }
              />
            ),
          },
          {
            kind: "custom",
            id: "borders",
            label: "Borders",
            render: () => (
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    title="Borders"
                    aria-label="Borders"
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
                  >
                    <Grid2x2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start">
                  <div className="w-52 space-y-2 p-2 text-xs text-[var(--misty-theme-text)]">
                    <div className="grid grid-cols-5 gap-1">
                      {BORDER_KINDS.map((kind) => (
                        <button
                          key={kind}
                          type="button"
                          title={BD_TITLES[kind] || kind}
                          aria-label={BD_TITLES[kind] || kind}
                          className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--misty-theme-border)] hover:bg-[var(--misty-theme-hover)]"
                          onClick={() => {
                            setBorder(kind);
                            canvas?.focus();
                          }}
                        >
                          <OfficeGlyph name={BORDER_GLYPH_MAP[kind] || "border-all"} size={14} />
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label="Border line style"
                        value={bdStyle}
                        className="h-6 flex-1 rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-card)] px-1 text-xs"
                        onChange={(e) => {
                          setBdStyle(e.target.value);
                          setBorderStyleValue(e.target.value);
                        }}
                      >
                        <option value="thin">Thin</option>
                        <option value="medium">Medium</option>
                        <option value="thick">Thick</option>
                        <option value="dashed">Dashed</option>
                        <option value="dotted">Dotted</option>
                        <option value="double">Double</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {["", "000000", "2f6df6", "e5484d", "16a34a", "f59e0b", "8b5cf6", "64748b"].map((c) => (
                        <button
                          key={c || "auto"}
                          type="button"
                          title={c ? `#${c}` : "Automatic"}
                          className={`h-5 w-5 rounded border text-[10px] ${
                            bdColor === c
                              ? "border-[var(--misty-theme-text)] font-semibold"
                              : "border-[var(--misty-theme-border)]"
                          }`}
                          style={c ? { backgroundColor: `#${c}` } : undefined}
                          onClick={() => {
                            setBdColor(c);
                            setBorderColorValue(c);
                          }}
                        >
                          {c ? "" : "A"}
                        </button>
                      ))}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            ),
          },
        ],
      },
      {
        id: "alignment",
        label: "Alignment",
        items: [
          {
            id: "align-left",
            label: "Align left",
            icon: "align_left",
            active: fmt.align === "left",
            onClick: () => {
              setAlign("left");
              canvas?.focus();
            },
          },
          {
            id: "align-center",
            label: "Align center",
            icon: "align_center",
            active: fmt.align === "center",
            onClick: () => {
              setAlign("center");
              canvas?.focus();
            },
          },
          {
            id: "align-right",
            label: "Align right",
            icon: "align_right",
            active: fmt.align === "right",
            onClick: () => {
              setAlign("right");
              canvas?.focus();
            },
          },
          {
            kind: "custom",
            id: "valign",
            label: "Vertical align",
            render: () => (
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    title="Vertical align"
                    aria-label="Vertical align"
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
                  >
                    <AlignVerticalJustifyCenter className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start">
                  <div className="flex flex-col py-1 text-xs">
                    {[
                      ["top", "Top"],
                      ["middle", "Middle"],
                      ["bottom", "Bottom"],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className="px-3 py-1 text-left hover:bg-[var(--misty-theme-hover)]"
                        onClick={() => {
                          setValign(val);
                          canvas?.focus();
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            ),
          },
          {
            id: "wrap",
            label: "Wrap text",
            icon: "wrap",
            active: fmt.wrap,
            onClick: () => {
              setTextOverflow(fmt.wrap ? "overflow" : "wrap");
              canvas?.focus();
            },
          },
          {
            id: "indent-less",
            label: "Decrease indent",
            icon: "indent_decrease",
            onClick: () => {
              setIndent(-1);
              canvas?.focus();
            },
          },
          {
            id: "indent-more",
            label: "Increase indent",
            icon: "indent_increase",
            onClick: () => {
              setIndent(1);
              canvas?.focus();
            },
          },
          {
            kind: "custom",
            id: "merge",
            label: "Merge cells",
            render: () => (
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    title="Merge cells"
                    aria-label="Merge cells"
                    className={`inline-flex h-6 w-6 items-center justify-center rounded text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)] ${
                      fmt.merged ? "bg-[var(--misty-theme-active)]" : ""
                    }`}
                  >
                    <Combine className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start">
                  <div className="flex flex-col py-1 text-xs">
                    {[
                      ["all", "Merge all"],
                      ["horiz", "Merge horizontally"],
                      ["vert", "Merge vertically"],
                      ["unmerge", "Unmerge"],
                    ].map(([kind, label]) => (
                      <button
                        key={kind}
                        type="button"
                        className="px-3 py-1 text-left hover:bg-[var(--misty-theme-hover)]"
                        onClick={() => {
                          void mergeVariant(kind);
                          canvas?.focus();
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            ),
          },
          {
            kind: "custom",
            id: "rotate",
            label: "Text rotation",
            render: () => (
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    title="Text rotation"
                    aria-label="Text rotation"
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
                  >
                    <RotateCw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start">
                  <div className="flex flex-col py-1 text-xs">
                    {[
                      [0, "None (0°)"],
                      [45, "Tilt up (+45°)"],
                      [-45, "Tilt down (−45°)"],
                      [90, "Rotate up (+90°)"],
                      [-90, "Rotate down (−90°)"],
                    ].map(([deg, label]) => (
                      <button
                        key={deg}
                        type="button"
                        className="px-3 py-1 text-left hover:bg-[var(--misty-theme-hover)]"
                        onClick={() => {
                          setRotation(Number(deg));
                          canvas?.focus();
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            ),
          },
        ],
      },
      {
        id: "number",
        label: "Number",
        items: [
          {
            kind: "custom",
            id: "numfmt",
            label: "Number format",
            render: () => (
              <select
                aria-label="Number format"
                value={NUMFMT_OPTIONS.some(([code]) => code === fmt.numfmt) ? fmt.numfmt : "__custom__"}
                className="h-6 w-28 rounded border border-[var(--misty-theme-border)] bg-[var(--misty-theme-bg)] px-1.5 text-xs text-[var(--misty-theme-text)]"
                onChange={(e) => {
                  if (e.target.value === "__custom__") customFormatDialog();
                  else setNumberFormat(e.target.value);
                  canvas?.focus();
                }}
              >
                {NUMFMT_OPTIONS.map(([code, label]) => (
                  <option key={code || "general"} value={code}>
                    {label}
                  </option>
                ))}
                <option value="__custom__">Custom…</option>
              </select>
            ),
          },
          {
            id: "currency",
            label: "Currency",
            text: "$",
            onClick: () => {
              setNumberFormat("$#,##0.00");
              canvas?.focus();
            },
          },
          {
            id: "percent",
            label: "Percent",
            text: "%",
            onClick: () => {
              setNumberFormat(fmt.numfmt === "0%" ? "" : "0%");
              canvas?.focus();
            },
          },
          {
            id: "dec-dec",
            label: "Decrease decimal",
            text: ".0",
            onClick: () => {
              adjustDecimals(-1);
              canvas?.focus();
            },
          },
          {
            id: "inc-dec",
            label: "Increase decimal",
            text: ".00",
            onClick: () => {
              adjustDecimals(1);
              canvas?.focus();
            },
          },
        ],
      },
      {
        id: "data",
        label: "Data & View",
        items: [
          {
            id: "filter",
            label: "Filter",
            icon: "filter",
            active: fmt.filterActive,
            onClick: () => {
              toggleFilter();
              canvas?.focus();
            },
          },
          {
            kind: "custom",
            id: "sort",
            label: "Sort",
            render: () => (
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    title="Sort"
                    aria-label="Sort"
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
                  >
                    <ArrowDownAZ className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start">
                  <div className="flex flex-col py-1 text-xs">
                    <button
                      type="button"
                      className="px-3 py-1 text-left hover:bg-[var(--misty-theme-hover)]"
                      onClick={() => {
                        sortRange(false);
                        canvas?.focus();
                      }}
                    >
                      Sort A → Z
                    </button>
                    <button
                      type="button"
                      className="px-3 py-1 text-left hover:bg-[var(--misty-theme-hover)]"
                      onClick={() => {
                        sortRange(true);
                        canvas?.focus();
                      }}
                    >
                      Sort Z → A
                    </button>
                    <button
                      type="button"
                      className="px-3 py-1 text-left hover:bg-[var(--misty-theme-hover)]"
                      onClick={() => void sortDialog()}
                    >
                      Custom sort…
                    </button>
                  </div>
                </PopoverContent>
              </Popover>
            ),
          },
          {
            kind: "custom",
            id: "freeze",
            label: "Freeze panes",
            render: () => (
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    title="Freeze panes"
                    aria-label="Freeze panes"
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
                  >
                    <Columns2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start">
                  <div className="flex flex-col py-1 text-xs">
                    {[
                      ["sel", "Freeze up to selection"],
                      ["row", "Freeze top row"],
                      ["col", "Freeze first column"],
                      ["none", "Unfreeze panes"],
                    ].map(([fz, label]) => (
                      <button
                        key={fz}
                        type="button"
                        className="px-3 py-1 text-left hover:bg-[var(--misty-theme-hover)]"
                        onClick={() => {
                          setFreeze(fz as Parameters<typeof setFreeze>[0]);
                          canvas?.focus();
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            ),
          },
          {
            id: "comments",
            label: "Comments",
            icon: "comment",
            onClick: () => openPanel("comments"),
          },
          {
            id: "settings",
            label: "Settings",
            icon: "settings",
            onClick: () => openSettings(),
          },
          {
            id: "size-up",
            label: "Increase font size",
            text: "A+",
            onClick: () => {
              stepFontSize(1);
              canvas?.focus();
            },
          },
          {
            id: "size-down",
            label: "Decrease font size",
            text: "A−",
            onClick: () => {
              stepFontSize(-1);
              canvas?.focus();
            },
          },
        ],
      },
    ];

    // Contextual triggers when cursor sits inside a Chart, PivotTable, or Table.
    if (contextual.chart || contextual.pivot || contextual.table) {
      const ctxItems: import("../../office-chrome").OfficeToolbarItem[] = [];
      if (contextual.chart) {
        ctxItems.push({
          id: "ctx-chart",
          label: "Chart options",
          text: "Chart",
          icon: "chart",
          onClick: () => openPanel("chart"),
        });
      }
      if (contextual.pivot) {
        ctxItems.push({
          id: "ctx-pivot",
          label: "PivotTable fields",
          text: "Pivot",
          icon: "table",
          onClick: () => openPanel("pivot"),
        });
      }
      if (contextual.table) {
        ctxItems.push({
          id: "ctx-table",
          label: "Table design",
          text: "Table",
          icon: "table",
          onClick: () => openPanel("table"),
        });
      }
      list.push({ id: "contextual", label: "Contextual", contextual: true, items: ctxItems });
    }

    return list;
  }, [fmt, contextual, families, bdStyle, bdColor]);

  return (
    <>
      <OfficeMenuBar
        menus={menus}
        onOpenCommandPalette={() => setSheetsUi({ commandPaletteOpen: true })}
        trailing={
          <div className="flex items-center gap-2 text-xs">
            {renaming ? (
              <input
                ref={renameRef}
                type="text"
                value={renameDraft}
                aria-label="Workbook name"
                className="h-6 w-44 rounded border border-[var(--misty-theme-border-strong)] bg-[var(--misty-theme-bg)] px-1.5 text-xs text-[var(--misty-theme-text)]"
                onChange={(e) => setRenameDraft(e.target.value)}
                onBlur={() => {
                  setSheetsUi({ renaming: false });
                  commitDocRename(renameDraft);
                }}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setSheetsUi({ renaming: false });
                    commitDocRename(renameDraft);
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setSheetsUi({ renaming: false });
                    canvas?.focus();
                  }
                }}
              />
            ) : (
              <button
                type="button"
                className="max-w-48 truncate rounded px-1.5 py-0.5 text-xs font-medium text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
                title="Click to rename workbook"
                onClick={() => setSheetsUi({ renaming: true })}
              >
                {docName}
              </button>
            )}
            <span className="text-[11px] text-[var(--misty-theme-text-muted)]">{docState}</span>
          </div>
        }
      />
      <OfficeToolbar groups={groups} />
      <OfficeCommandPalette
        open={commandPaletteOpen}
        onOpenChange={(open) => {
          setSheetsUi({ commandPaletteOpen: open });
          if (!open) canvas?.focus();
        }}
        commands={paletteCommands}
        placeholder="Search spreadsheet commands…"
      />
      <SheetsContextMenu />
      <SheetsColumnFilter />
      <SheetsSettingsDialog />
    </>
  );
}
