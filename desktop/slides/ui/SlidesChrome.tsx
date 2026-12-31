// SPDX-License-Identifier: Apache-2.0

import { useEffect, useMemo, useRef, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "../../src/controls/Button";
import { Input } from "../../src/controls/Input";
import {
  OfficeCommandPalette,
  OfficeGlyph,
  OfficeMenuBar,
  OfficeToolbar,
  type OfficeCommandSpec,
  type OfficeMenuItemSpec,
  type OfficeMenuSection,
  type OfficeToolbarGroup,
  type OfficeToolbarItem,
} from "../../office-chrome";
import { all as allCommands, command, run } from "../src/commands";
import { chromeSlice } from "../src/scope";
import { setSlidesUi, slidesUiSlice, type SlidesPopoverState } from "../src/slidesUiStore";
import { SLIDES_MENU_BAR, type SlidesMenuEntry } from "../src/slidesMenus";
import { finishRename, startRename, stemOf } from "../src/editor.file";
import { HIGHLIGHTS } from "../src/editor.home";
import {
  OUTLINE_ARROWS,
  OUTLINE_DASHES,
  OUTLINE_DASH_ARRAYS,
  OUTLINE_WEIGHTS,
  SHAPE_ICON_UNITS,
  SHAPE_SLOT_NAMES,
  SHAPE_SLOT_TOKENS,
  SHAPE_STANDARD_COLORS,
  SHAPE_STYLE_COLUMNS,
  SHAPE_STYLE_ROWS,
} from "../src/editor.shapes";

function resolveMenuEntry(entry: SlidesMenuEntry): OfficeMenuItemSpec | null {
  if (entry.kind === "separator") return { kind: "separator" };
  if (entry.kind === "sub") {
    const children = entry.items.map(resolveMenuEntry).filter((x): x is OfficeMenuItemSpec => x !== null);
    if (!children.length) return null;
    return { kind: "item", id: `sub:${entry.label}`, label: entry.label, icon: entry.icon, children };
  }
  const cmd = command(entry.id);
  if (!cmd || cmd.hidden()) return null;
  const label = entry.label ?? cmd.label ?? entry.id;
  return {
    kind: "item",
    id: cmd.id,
    label,
    icon: cmd.checked ? undefined : entry.icon,
    shortcut: cmd.shortcut,
    disabled: !cmd.enabled(),
    checked: cmd.checked ? cmd.checked() : undefined,
    onSelect: () => { run(cmd.id); },
  };
}

function cmdButton(id: string, icon: string, fallbackLabel: string, opts?: { showLabel?: boolean }): OfficeToolbarItem {
  const c = command(id);
  const label = c?.label || fallbackLabel;
  return {
    kind: "button",
    id,
    icon,
    label,
    text: opts?.showLabel ? fallbackLabel : undefined,
    shortcut: c?.shortcut,
    disabled: !c || !c.enabled(),
    active: c?.checked?.() ?? false,
    onClick: () => { run(id); },
  };
}

function DocTitleControl() {
  const docName = chromeSlice.use((s) => s.docName);
  const docState = chromeSlice.use((s) => s.docState);
  const hasDeck = chromeSlice.use((s) => s.hasDeck);
  const renaming = slidesUiSlice.use((s) => s.renaming);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renaming) {
      setDraft(stemOf(docName));
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [renaming, docName]);

  return (
    <div className="flex items-center gap-1.5 min-w-0">
      {renaming ? (
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") { e.preventDefault(); finishRename(draft); }
            else if (e.key === "Escape") { e.preventDefault(); finishRename(null); }
          }}
          onBlur={() => finishRename(draft)}
          spellCheck={false}
          autoComplete="off"
          aria-label="Presentation name"
          className="h-6 w-44 rounded border border-border-strong bg-surface-raised px-1.5 text-caption font-medium text-cream outline-none"
        />
      ) : (
        <button
          type="button"
          disabled={!hasDeck}
          onClick={() => startRename()}
          title="Rename presentation"
          aria-label="Rename the presentation"
          className="max-w-[200px] truncate rounded px-1.5 py-0.5 text-caption font-medium text-cream hover:bg-white/[0.06] disabled:pointer-events-none"
        >
          {docName}
        </button>
      )}
      {docState ? <span className="text-micro text-cream-muted whitespace-nowrap">{docState}</span> : null}
    </div>
  );
}

/* ── Color helpers for Shapes/Font popovers ──────────────────────────────── */

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex, 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToCss([h, s, l]: [number, number, number]): string {
  return `hsl(${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(Math.max(0, Math.min(1, l)) * 100)}%)`;
}

function variations(hex: string | undefined): [number, number, string][] {
  const l = hexToHsl(hex || "808080")[2];
  if (l >= 0.99) return [[95000, 0, "Darker 5%"], [85000, 0, "Darker 15%"], [75000, 0, "Darker 25%"], [65000, 0, "Darker 35%"], [50000, 0, "Darker 50%"]];
  if (l <= 0.01) return [[50000, 50000, "Lighter 50%"], [65000, 35000, "Lighter 35%"], [75000, 25000, "Lighter 25%"], [85000, 15000, "Lighter 15%"], [95000, 5000, "Lighter 5%"]];
  if (l > 0.8) return [[90000, 0, "Darker 10%"], [75000, 0, "Darker 25%"], [50000, 0, "Darker 50%"], [25000, 0, "Darker 75%"], [10000, 0, "Darker 90%"]];
  if (l < 0.2) return [[10000, 90000, "Lighter 90%"], [25000, 75000, "Lighter 75%"], [50000, 50000, "Lighter 50%"], [75000, 25000, "Lighter 25%"], [90000, 10000, "Lighter 10%"]];
  return [[20000, 80000, "Lighter 80%"], [40000, 60000, "Lighter 60%"], [60000, 40000, "Lighter 40%"], [75000, 0, "Darker 25%"], [50000, 0, "Darker 50%"]];
}

function ColorGridContent({
  colours,
  noneLabel,
  onPick,
}: {
  colours: string[];
  noneLabel: string;
  onPick: (spec: string) => void;
}) {
  const hsl = SHAPE_SLOT_TOKENS.map((_, i) => hexToHsl(colours[i] || "808080"));
  return (
    <div className="flex flex-col gap-2">
      <div className="text-micro font-medium text-cream-muted">Theme Colors</div>
      <div className="grid grid-cols-10 gap-1">
        {SHAPE_SLOT_TOKENS.map((token, i) => {
          const hex = colours[i] || "";
          return (
            <button
              key={token}
              type="button"
              title={SHAPE_SLOT_NAMES[i]}
              aria-label={SHAPE_SLOT_NAMES[i]}
              onClick={() => onPick(`scheme ${token}`)}
              className="h-5 w-5 rounded-sm border border-border-strong transition-transform hover:scale-110"
              style={{ background: hex ? `#${hex}` : "transparent" }}
            />
          );
        })}
        {[0, 1, 2, 3, 4].map((row) =>
          SHAPE_SLOT_TOKENS.map((token, i) => {
            const [mod, off, label] = variations(colours[i])[row];
            const [h, s, l] = hsl[i];
            const spec = `scheme ${token} lumMod ${mod}${off ? ` lumOff ${off}` : ""}`;
            return (
              <button
                key={`${token}-${row}`}
                type="button"
                title={`${SHAPE_SLOT_NAMES[i]}, ${label}`}
                aria-label={`${SHAPE_SLOT_NAMES[i]}, ${label}`}
                onClick={() => onPick(spec)}
                className="h-5 w-5 rounded-sm border border-border-strong transition-transform hover:scale-110"
                style={{ background: hslToCss([h, s, l * (mod / 100000) + off / 100000]) }}
              />
            );
          }),
        )}
      </div>
      <div className="text-micro font-medium text-cream-muted">Standard Colors</div>
      <div className="grid grid-cols-10 gap-1">
        {SHAPE_STANDARD_COLORS.map(([hex, name]) => (
          <button
            key={hex}
            type="button"
            title={name}
            aria-label={name}
            onClick={() => onPick(`srgb ${hex}`)}
            className="h-5 w-5 rounded-sm border border-border-strong transition-transform hover:scale-110"
            style={{ background: `#${hex}` }}
          />
        ))}
      </div>
      <div className="border-t border-border pt-1.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onPick("none")}
          className="rounded px-2 py-1 text-caption text-cream hover:bg-white/[0.08]"
        >
          {noneLabel}
        </button>
        <label className="flex items-center gap-1.5 rounded px-2 py-1 text-caption text-cream hover:bg-white/[0.08] cursor-pointer">
          <span>Custom…</span>
          <input
            type="color"
            className="h-4 w-5 cursor-pointer bg-transparent border-0 p-0"
            onChange={(e) => {
              const hex = e.target.value.replace("#", "").toUpperCase();
              if (/^[0-9A-F]{6}$/.test(hex)) onPick(`srgb ${hex}`);
            }}
          />
        </label>
      </div>
    </div>
  );
}

function ShapeSvg({ data }: { data: string | undefined }) {
  const fillOpacities: Record<string, string> = { f: "0.12", l: "0.04", L: "0.08", d: "0.4", D: "0.25" };
  const paths = (data || "")
    .split("\n")
    .filter((l) => l.length >= 3 && /^[MLQCZ0-9 .\-]*$/.test(l.slice(3)));
  return (
    <svg viewBox={`-2 -2 ${SHAPE_ICON_UNITS + 4} ${SHAPE_ICON_UNITS + 4}`} width={22} height={22} aria-hidden="true">
      {paths.map((line, i) => (
        <path
          key={i}
          d={line.slice(3)}
          fill={line[0] === "n" ? "none" : "currentColor"}
          fillOpacity={fillOpacities[line[0]] || "0"}
          stroke={line[1] === "s" ? "currentColor" : "none"}
          strokeWidth={1.4}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

function ComboPopoverBody({ pop }: { pop: Extract<SlidesPopoverState, { kind: "combo" }> }) {
  const [filter, setFilter] = useState(pop.current);
  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? pop.options.filter((o) => o.label.toLowerCase().includes(q)) : pop.options;
  }, [filter, pop.options]);

  return (
    <div className="flex flex-col gap-1.5 w-56">
      <div className="text-micro font-medium text-cream-muted">{pop.title}</div>
      <Input
        autoFocus
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") {
            e.preventDefault();
            const typed = filter.trim();
            if (filtered.length > 0 && filtered[0].label.toLowerCase().includes(typed.toLowerCase())) {
              pop.onPick(filtered[0].v);
            } else if (typed) {
              pop.onPick(typed);
            }
          } else if (e.key === "Escape") {
            e.preventDefault();
            setSlidesUi({ popover: null });
          }
        }}
        placeholder={`Type or pick ${pop.title.toLowerCase()}…`}
      />
      <div role="listbox" className="max-h-60 overflow-y-auto flex flex-col gap-0.5">
        {filtered.map((o) => (
          <button
            key={o.v}
            type="button"
            role="option"
            aria-selected={o.v.toLowerCase() === pop.current.toLowerCase()}
            title={o.title}
            style={o.font ? { fontFamily: o.font } : undefined}
            onClick={() => pop.onPick(o.v)}
            className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-caption text-cream hover:bg-white/[0.08] aria-selected:bg-white/[0.12] aria-selected:font-medium"
          >
            <span className="truncate">{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function SlidesPopoverHost() {
  const popover = slidesUiSlice.use((s) => s.popover);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!popover) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); setSlidesUi({ popover: null }); }
    };
    const onDown = (e: PointerEvent) => {
      if (panelRef.current && e.target instanceof Node && !panelRef.current.contains(e.target)) {
        setSlidesUi({ popover: null });
      }
    };
    window.addEventListener("keydown", onKey, true);
    const id = window.setTimeout(() => window.addEventListener("pointerdown", onDown, true), 0);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onDown, true);
    };
  }, [popover]);

  if (!popover) return null;

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Picker"
      className="fixed left-1/2 top-20 z-50 -translate-x-1/2 max-h-[70vh] overflow-y-auto rounded-lg border border-border-strong bg-surface-overlay p-3 text-cream shadow-lg"
    >
      {popover.kind === "shapes" ? (
        <div className="flex flex-col gap-2 w-80">
          {popover.groups.map((grp) => (
            <div key={grp.name} className="flex flex-col gap-1">
              <div className="text-micro font-medium text-cream-muted">{grp.name}</div>
              <div className="grid grid-cols-8 gap-1">
                {grp.items.map((item) => (
                  <button
                    key={`${grp.name}-${item.prst}-${item.name}`}
                    type="button"
                    title={item.name}
                    aria-label={item.name}
                    onClick={() => popover.onPick(item)}
                    className="flex h-8 w-8 items-center justify-center rounded text-cream hover:bg-white/[0.1]"
                  >
                    <ShapeSvg data={popover.icons.get(item.prst)} />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {popover.kind === "color" ? (
        <ColorGridContent colours={popover.colours} noneLabel={popover.noneLabel} onPick={popover.onPick} />
      ) : null}

      {popover.kind === "highlight" ? (
        <div className="flex flex-col gap-2">
          <div className="text-micro font-medium text-cream-muted">Text Highlight Color</div>
          <div className="grid grid-cols-5 gap-1">
            {HIGHLIGHTS.map(([hex, name]) => (
              <button
                key={hex}
                type="button"
                title={name}
                aria-label={name}
                onClick={() => popover.onPick(`srgb ${hex}`)}
                className="h-6 w-6 rounded-sm border border-border-strong hover:scale-110 transition-transform"
                style={{ background: `#${hex}` }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => popover.onPick("")}
            className="rounded px-2 py-1 text-left text-caption text-cream hover:bg-white/[0.08]"
          >
            No Color
          </button>
        </div>
      ) : null}

      {popover.kind === "outline" ? (
        <div className="flex flex-col gap-3 w-72">
          <ColorGridContent colours={popover.colours} noneLabel="No Outline" onPick={popover.onPickColor} />
          <div className="border-t border-border pt-2 flex flex-col gap-1">
            <div className="text-micro font-medium text-cream-muted">Weight</div>
            <div className="grid grid-cols-3 gap-1">
              {OUTLINE_WEIGHTS.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => popover.onPickWeight(String(Math.round(w * 12700)))}
                  className="flex items-center justify-between gap-1.5 rounded px-2 py-1 text-micro text-cream hover:bg-white/[0.08]"
                >
                  <span>{w} pt</span>
                  <svg width={28} height={8} aria-hidden="true">
                    <line x1={0} y1={4} x2={28} y2={4} stroke="currentColor" strokeWidth={Math.max(0.5, Math.min(5, w))} />
                  </svg>
                </button>
              ))}
            </div>
          </div>
          <div className="border-t border-border pt-2 flex flex-col gap-1">
            <div className="text-micro font-medium text-cream-muted">Dashes</div>
            <div className="grid grid-cols-2 gap-1">
              {OUTLINE_DASHES.map(([token, label]) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => popover.onPickDash(token)}
                  className="flex items-center justify-between gap-1.5 rounded px-2 py-1 text-micro text-cream hover:bg-white/[0.08]"
                >
                  <span className="truncate">{label}</span>
                  <svg width={28} height={8} aria-hidden="true">
                    <line x1={0} y1={4} x2={28} y2={4} stroke="currentColor" strokeWidth={1.5} strokeDasharray={OUTLINE_DASH_ARRAYS[token] || undefined} />
                  </svg>
                </button>
              ))}
            </div>
          </div>
          <div className="border-t border-border pt-2 flex flex-col gap-1">
            <div className="text-micro font-medium text-cream-muted">Arrows</div>
            <div className="grid grid-cols-2 gap-1">
              {OUTLINE_ARROWS.map(([token, label]) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => popover.onPickArrow(token)}
                  className="rounded px-2 py-1 text-left text-micro text-cream hover:bg-white/[0.08]"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {popover.kind === "styles" ? (
        <div className="flex flex-col gap-2">
          <div className="text-micro font-medium text-cream-muted">Theme Styles</div>
          <div className="grid grid-cols-7 gap-1.5">
            {SHAPE_STYLE_ROWS.map((rowName, row) => {
              const light = popover.colours[0] || "FFFFFF";
              const dark = popover.colours[1] || "000000";
              const base = [dark, ...popover.colours.slice(4, 10)];
              return SHAPE_STYLE_COLUMNS.map((colName, col) => {
                const hex = base[col] || "808080";
                const c = `#${hex}`;
                const [h, s, l] = hexToHsl(hex);
                const lighter = hslToCss([h, s, Math.min(1, l + (1 - l) * 0.6)]);
                const darker = hslToCss([h, s, l * 0.5]);
                const looks: React.CSSProperties[] = [
                  { background: `#${light}`, border: `2px solid ${c}`, color: `#${dark}` },
                  { background: c, border: `2px solid ${darker}`, color: `#${light}` },
                  { background: c, border: `2px solid #${light}`, color: `#${light}` },
                  { background: `linear-gradient(${lighter}, ${c})`, border: `1px solid ${c}`, color: `#${dark}` },
                  { background: `linear-gradient(${c}, ${darker})`, color: `#${light}` },
                  { background: `linear-gradient(${lighter}, ${c} 50%, ${darker})`, color: `#${light}` },
                ];
                const label = `${rowName} - ${colName}`;
                return (
                  <button
                    key={`${row}-${col}`}
                    type="button"
                    title={label}
                    aria-label={label}
                    onClick={() => popover.onPick(row, col)}
                    className="flex h-8 w-10 items-center justify-center rounded text-micro font-medium hover:scale-105 transition-transform"
                    style={looks[row]}
                  >
                    Abc
                  </button>
                );
              });
            })}
          </div>
        </div>
      ) : null}

      {popover.kind === "combo" ? <ComboPopoverBody pop={popover} /> : null}
    </div>
  );
}

function SlidesContextMenuHost() {
  const ctx = slidesUiSlice.use((s) => s.contextMenu);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ctx) return;
    const close = () => setSlidesUi({ contextMenu: null });
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && e.target instanceof Node && !menuRef.current.contains(e.target)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [ctx]);

  if (!ctx) return null;

  const left = Math.max(8, Math.min(ctx.x, window.innerWidth - 220));
  const top = Math.max(8, Math.min(ctx.y, window.innerHeight - 320));

  return (
    <div
      ref={menuRef}
      role="menu"
      style={{ left, top }}
      className="fixed z-50 min-w-[200px] max-h-[75vh] overflow-y-auto rounded-lg border border-border-strong bg-surface-overlay p-1 text-cream shadow-lg"
    >
      {ctx.ids.map((id, idx) => {
        if (id === null) return <div key={`sep-${idx}`} className="my-1 h-px bg-border" />;
        const c = command(id);
        if (!c || c.hidden()) return null;
        const disabled = !c.enabled();
        return (
          <button
            key={id}
            type="button"
            role="menuitem"
            disabled={disabled}
            onClick={() => {
              setSlidesUi({ contextMenu: null });
              run(id);
            }}
            className="flex w-full items-center justify-between gap-4 rounded px-2.5 py-1.5 text-left text-caption text-cream hover:bg-white/[0.08] disabled:opacity-40 disabled:pointer-events-none"
          >
            <span>{c.label || id}</span>
            {c.shortcut ? <span className="text-micro text-cream-muted">{c.shortcut}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

export function SlidesChrome() {
  const syncTick = slidesUiSlice.use((s) => s.syncTick);
  const contextual = slidesUiSlice.use((s) => s.contextual);
  const paletteOpen = slidesUiSlice.use((s) => s.commandPaletteOpen);
  const hasDeck = chromeSlice.use((s) => s.hasDeck);

  const menuSections: OfficeMenuSection[] = useMemo(() => {
    void syncTick;
    return SLIDES_MENU_BAR.map((sec) => ({
      id: sec.id,
      label: sec.label,
      items: sec.items.map(resolveMenuEntry).filter((x): x is OfficeMenuItemSpec => x !== null),
    }));
  }, [syncTick]);

  const toolbarGroups: OfficeToolbarGroup[] = useMemo(() => {
    void syncTick;
    const fontName = command("font.name")?.value?.() || "Font";
    const fontSize = command("font.size")?.value?.() || "Size";
    return [
      {
        id: "history",
        label: "History",
        items: [
          cmdButton("edit.undo", "arrow_undo", "Undo"),
          cmdButton("edit.redo", "arrow_redo", "Redo"),
        ],
      },
      {
        id: "slides",
        label: "Slides",
        items: [
          cmdButton("home.new-slide", "slide_add", "New Slide", { showLabel: true }),
          cmdButton("home.layout", "slide_layout", "Layout"),
        ],
      },
      {
        id: "insert",
        label: "Insert",
        items: [
          cmdButton("insert.text-box", "textbox", "Text Box"),
          cmdButton("insert.shapes", "shapes", "Shapes"),
          cmdButton("insert.pictures", "image_add", "Pictures"),
          cmdButton("insert.table", "table_add", "Table"),
          cmdButton("insert.chart", "data_bar_vertical", "Chart"),
        ],
      },
      {
        id: "font",
        label: "Font",
        items: [
          {
            kind: "custom",
            id: "font.name",
            label: "Font",
            onOverflowSelect: () => { run("font.name"); },
            render: () => (
              <button
                type="button"
                disabled={!command("font.name")?.enabled()}
                onClick={() => run("font.name")}
                title="Font"
                className="flex h-7 w-28 items-center justify-between gap-1 rounded border border-border bg-surface-raised px-2 text-caption text-cream hover:bg-white/[0.06] disabled:opacity-40"
              >
                <span className="truncate">{fontName}</span>
                <OfficeGlyph name="chevron_down" size={12} />
              </button>
            ),
          },
          {
            kind: "custom",
            id: "font.size",
            label: "Font Size",
            onOverflowSelect: () => { run("font.size"); },
            render: () => (
              <button
                type="button"
                disabled={!command("font.size")?.enabled()}
                onClick={() => run("font.size")}
                title="Font Size"
                className="flex h-7 w-14 items-center justify-between gap-1 rounded border border-border bg-surface-raised px-2 text-caption text-cream hover:bg-white/[0.06] disabled:opacity-40"
              >
                <span className="truncate">{fontSize}</span>
                <OfficeGlyph name="chevron_down" size={12} />
              </button>
            ),
          },
          cmdButton("font.bold", "text_bold", "Bold"),
          cmdButton("font.italic", "text_italic", "Italic"),
          cmdButton("font.underline", "text_underline", "Underline"),
          cmdButton("font.strike", "text_strikethrough", "Strikethrough"),
          cmdButton("font.color", "text_color", "Font Color"),
          cmdButton("font.highlight", "highlight", "Highlight Color"),
        ],
      },
      {
        id: "paragraph",
        label: "Paragraph",
        items: [
          cmdButton("para.left", "text_align_left", "Align Left"),
          cmdButton("para.center", "text_align_center", "Center"),
          cmdButton("para.right", "text_align_right", "Align Right"),
          cmdButton("para.justify", "text_align_justify", "Justify"),
          cmdButton("para.bullets", "text_bullet_list_ltr", "Bullets"),
          cmdButton("para.numbering", "text_number_list_ltr", "Numbering"),
        ],
      },
      {
        id: "ctx-shape",
        label: "Shape",
        when: Boolean(contextual.shape),
        contextual: true,
        items: [
          cmdButton("drawing.fill", "color_fill", "Fill", { showLabel: true }),
          cmdButton("drawing.outline", "color_line", "Outline", { showLabel: true }),
          cmdButton("drawing.quick-styles", "text_edit_style", "Styles"),
          cmdButton("format.shape-pane", "shapes", "Format"),
        ],
      },
      {
        id: "ctx-picture",
        label: "Picture",
        when: Boolean(contextual.picture),
        contextual: true,
        items: [
          cmdButton("picture.crop", "crop", "Crop", { showLabel: true }),
          cmdButton("picture.reset", "arrow_reset", "Reset Picture"),
          cmdButton("picture.styles", "image", "Style"),
        ],
      },
      {
        id: "ctx-table",
        label: "Table",
        when: Boolean(contextual.table),
        contextual: true,
        items: [
          cmdButton("table.insert-below", "table_add", "Add Row", { showLabel: true }),
          cmdButton("table.insert-right", "table_add", "Add Col", { showLabel: true }),
          cmdButton("table.delete-rows", "delete", "Del Row"),
          cmdButton("table.delete-columns", "delete", "Del Col"),
          cmdButton("table.styles", "text_edit_style", "Styles"),
        ],
      },
      {
        id: "ctx-chart",
        label: "Chart",
        when: Boolean(contextual.chart),
        contextual: true,
        items: [
          cmdButton("chart.edit-data", "data_bar_vertical", "Edit Data", { showLabel: true }),
        ],
      },
      {
        id: "tools",
        label: "Tools",
        items: [
          cmdButton("design.themes", "color_fill", "Themes"),
          cmdButton("transitions.gallery", "slide_transition", "Transition"),
          cmdButton("animations.pane", "sparkle", "Animations"),
          cmdButton("arrange.selection-pane", "layers", "Selection"),
          cmdButton("review.show-comments", "comment", "Comments"),
          cmdButton("edit.find", "search", "Find"),
        ],
      },
    ];
  }, [syncTick, contextual]);

  const paletteCommands: OfficeCommandSpec[] = useMemo(() => {
    if (!paletteOpen) return [];
    void syncTick;
    return allCommands().map((c) => ({
      id: c.id,
      label: c.label || c.id,
      shortcut: c.shortcut,
      disabled: !c.enabled(),
      run: () => { run(c.id); },
    }));
  }, [paletteOpen, syncTick]);

  return (
    <div className="flex-none flex flex-col">
      <OfficeMenuBar
        menus={menuSections}
        leading={<DocTitleControl />}
        onOpenCommandPalette={hasDeck ? () => setSlidesUi({ commandPaletteOpen: true }) : undefined}
        trailing={
          <Button
            size="sm"
            variant="primary"
            disabled={!hasDeck}
            onClick={() => run("slideshow.from-current")}
            title="Present from current slide (Shift+F5)"
          >
            <Play size={13} strokeWidth={1.75} />
            <span>Present</span>
          </Button>
        }
      />
      <OfficeToolbar groups={toolbarGroups} />
      <OfficeCommandPalette
        open={paletteOpen}
        onOpenChange={(open) => setSlidesUi({ commandPaletteOpen: open })}
        commands={paletteCommands}
        placeholder="Search presentation commands…"
      />
      <SlidesPopoverHost />
      <SlidesContextMenuHost />
    </div>
  );
}
