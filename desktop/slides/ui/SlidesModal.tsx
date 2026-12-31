// SPDX-License-Identifier: Apache-2.0

import { useEffect, useState } from "react";
import { Button } from "../../src/controls/Button";
import { Input } from "../../src/controls/Input";
import { OfficeDialog } from "../../office-chrome";
import { slidesUiSlice, setSlidesUi, type ChartSeries, type DeckExtension, type DocumentInfo, type SlidesModalState } from "../src/slidesUiStore";
import { closeModal, SLIDES_SHORTCUTS } from "../src/editor.dialogs";
import { findNextAction, getFindState, openFindDialog, replaceAllAction, replaceOneAction } from "../src/editor.find";
import { DECK_TYPES, isDeckExtension, PROPERTY_FIELDS, stemOf } from "../src/editor.file";
import { FONT_UNDERLINES } from "../src/editor.home";

const CUSTOM_KINDS: ReadonlyArray<readonly [string, string, number]> = [
  ["text", "Text", 0],
  ["date", "Date", 2],
  ["number", "Number", 1],
  ["yesno", "Yes or no", 3],
];

function dateLabel(s: string | undefined): string {
  if (!s) return "—";
  const d = new Date(s);
  return Number.isFinite(d.getTime()) ? d.toLocaleString() : s;
}

/* ── Individual declarative modal bodies ────────────────────────────────── */

function PromptBody({ m }: { m: Extract<SlidesModalState, { kind: "prompt" }> }) {
  const [val, setVal] = useState(m.value);
  const submit = () => {
    const trimmed = val.trim();
    if (!trimmed) return;
    closeModal();
    m.onSubmit(trimmed);
  };
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-caption text-cream">
        <span>{m.label}</span>
        <Input
          autoFocus
          value={val}
          maxLength={m.maxLength}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); submit(); } }}
        />
      </label>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
        <Button size="sm" variant="primary" onClick={submit}>{m.submitLabel}</Button>
      </div>
    </div>
  );
}

function NumberBody({ m }: { m: Extract<SlidesModalState, { kind: "number" }> }) {
  const [val, setVal] = useState(String(m.value));
  const [checked, setChecked] = useState(m.checked ?? true);
  const submit = () => {
    const n = Number(val);
    if (checked && !(Number.isFinite(n) && n >= m.min && n <= m.max)) return;
    m.onSubmit(n, checked);
  };
  return (
    <div className="flex flex-col gap-3">
      {m.checkboxLabel ? (
        <label className="flex items-center gap-2 text-caption text-cream">
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          <span>{m.checkboxLabel}</span>
        </label>
      ) : null}
      <label className="flex flex-col gap-1 text-caption text-cream">
        <span>{m.label}</span>
        <Input
          autoFocus
          type="number"
          min={m.min}
          max={m.max}
          step={m.step}
          value={val}
          onChange={(e) => { setVal(e.target.value); if (m.checkboxLabel) setChecked(true); }}
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); submit(); } }}
        />
      </label>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
        <Button size="sm" variant="primary" onClick={submit}>OK</Button>
      </div>
    </div>
  );
}

function CustomSizeBody({ m }: { m: Extract<SlidesModalState, { kind: "customSize" }> }) {
  const [w, setW] = useState(m.widthIn.toFixed(2));
  const [h, setH] = useState(m.heightIn.toFixed(2));
  const [note, setNote] = useState(`Each side from ${m.min} to ${m.max} inches.`);
  const submit = () => {
    const a = Number(w), b = Number(h);
    const fits = (x: number) => Number.isFinite(x) && x >= m.min && x <= m.max;
    if (!fits(a) || !fits(b)) { setNote(`Enter each side from ${m.min} to ${m.max} inches.`); return; }
    m.onSubmit(a, b);
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-caption text-cream">
          <span>Width (in)</span>
          <Input type="number" min={m.min} max={m.max} step={0.01} value={w} onChange={(e) => setW(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-caption text-cream">
          <span>Height (in)</span>
          <Input type="number" min={m.min} max={m.max} step={0.01} value={h} onChange={(e) => setH(e.target.value)} />
        </label>
      </div>
      <p className="text-micro text-cream-muted">{note}</p>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
        <Button size="sm" variant="primary" onClick={submit}>OK</Button>
      </div>
    </div>
  );
}

function BackgroundBody({ m }: { m: Extract<SlidesModalState, { kind: "background" }> }) {
  const [mode, setMode] = useState<"solid" | "gradient">("solid");
  const [c1, setC1] = useState("#ffffff");
  const [c2, setC2] = useState("#1f6fb2");
  const [angle, setAngle] = useState(90);
  const hexInt = (s: string) => parseInt(s.slice(1), 16) >>> 0;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4 text-caption text-cream">
        <label className="flex items-center gap-1.5">
          <input type="radio" checked={mode === "solid"} onChange={() => setMode("solid")} />
          <span>Solid fill</span>
        </label>
        <label className="flex items-center gap-1.5">
          <input type="radio" checked={mode === "gradient"} onChange={() => setMode("gradient")} />
          <span>Gradient fill</span>
        </label>
      </div>
      <div className="flex items-center justify-between text-caption text-cream">
        <span>Color</span>
        <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="h-7 w-12 rounded border border-border bg-transparent" />
      </div>
      {mode === "gradient" ? (
        <>
          <div className="flex items-center justify-between text-caption text-cream">
            <span>Second color</span>
            <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className="h-7 w-12 rounded border border-border bg-transparent" />
          </div>
          <div className="flex items-center justify-between text-caption text-cream">
            <span>Angle</span>
            <select
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="h-7 rounded border border-border bg-surface-raised px-2 text-caption text-cream"
            >
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <option key={a} value={a}>{a}°</option>)}
            </select>
          </div>
        </>
      ) : null}
      <div className="flex justify-end gap-2 pt-1">
        <Button size="sm" variant="secondary" onClick={() => m.onApply("reset", 0, 0, 0, false)}>Reset</Button>
        <Button size="sm" variant="secondary" onClick={() => m.onApply(mode, hexInt(c1), hexInt(c2), angle, true)}>Apply to All</Button>
        <Button size="sm" variant="primary" onClick={() => m.onApply(mode, hexInt(c1), hexInt(c2), angle, false)}>Apply</Button>
      </div>
    </div>
  );
}

function FindBody({ replace }: { replace: boolean }) {
  const init = getFindState();
  const [query, setQuery] = useState(init.query);
  const [withText, setWithText] = useState(init.with);
  const [matchCase, setMatchCase] = useState(init.matchCase);
  const [note, setNote] = useState("");
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-caption text-cream">
        <span>Find what</span>
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") { e.preventDefault(); void findNextAction(query, matchCase).then(setNote); }
          }}
        />
      </label>
      {replace ? (
        <label className="flex flex-col gap-1 text-caption text-cream">
          <span>Replace with</span>
          <Input value={withText} onChange={(e) => setWithText(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
        </label>
      ) : null}
      <label className="flex items-center gap-2 text-caption text-cream">
        <input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} />
        <span>Match case</span>
      </label>
      {note ? <p role="status" className="text-micro text-cream-muted">{note}</p> : null}
      <div className="flex flex-wrap justify-end gap-2">
        {!replace ? (
          <Button size="sm" variant="secondary" onClick={() => openFindDialog(true)}>Replace…</Button>
        ) : null}
        <Button size="sm" variant={replace ? "secondary" : "primary"} onClick={() => { void findNextAction(query, matchCase).then(setNote); }}>Find Next</Button>
        {replace ? (
          <>
            <Button size="sm" variant="secondary" onClick={() => { void replaceOneAction(query, withText, matchCase).then(setNote); }}>Replace</Button>
            <Button size="sm" variant="primary" onClick={() => { void replaceAllAction(query, withText, matchCase).then(setNote); }}>Replace All</Button>
          </>
        ) : null}
      </div>
    </div>
  );
}

function LinkBody({ m }: { m: Extract<SlidesModalState, { kind: "link" }> }) {
  const [url, setUrl] = useState(m.currentUrl || "");
  const [note, setNote] = useState(
    m.currentUrl === "" ? "This shape has a link from the file." : "Stored in the presentation; Misty Slides never opens it.",
  );
  const save = async () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    const err = await m.onSave(trimmed);
    if (err) setNote(err);
  };
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-caption text-cream">
        <span>Address</span>
        <Input
          autoFocus
          type="url"
          placeholder="https://"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); void save(); } }}
        />
      </label>
      <p className="text-micro text-cream-muted">{note}</p>
      <div className="flex justify-end gap-2">
        {m.onRemove ? (
          <Button size="sm" variant="secondary" onClick={() => { void m.onRemove?.(); }}>Remove Link</Button>
        ) : null}
        <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
        <Button size="sm" variant="primary" onClick={() => { void save(); }}>OK</Button>
      </div>
    </div>
  );
}

function HeaderFooterBody({ m }: { m: Extract<SlidesModalState, { kind: "headerFooter" }> }) {
  const [dateOn, setDateOn] = useState(false);
  const [date, setDate] = useState(() => new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }));
  const [slideNumber, setSlideNumber] = useState(false);
  const [footerOn, setFooterOn] = useState(false);
  const [footer, setFooter] = useState("");
  const [hideOnTitle, setHideOnTitle] = useState(false);
  const go = (all: boolean) => m.onApply({ date: dateOn ? date : "", footer: footerOn ? footer : "", slideNumber, hideOnTitle, all });
  return (
    <div className="flex flex-col gap-3 text-caption text-cream">
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={dateOn} onChange={(e) => setDateOn(e.target.checked)} />
        <span>Date and time</span>
      </label>
      <Input value={date} maxLength={255} onChange={(e) => { setDate(e.target.value); setDateOn(true); }} onKeyDown={(e) => e.stopPropagation()} />
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={slideNumber} onChange={(e) => setSlideNumber(e.target.checked)} />
        <span>Slide number</span>
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={footerOn} onChange={(e) => setFooterOn(e.target.checked)} />
        <span>Footer</span>
      </label>
      <Input value={footer} maxLength={255} placeholder="Footer text" onChange={(e) => { setFooter(e.target.value); setFooterOn(!!e.target.value.trim()); }} onKeyDown={(e) => e.stopPropagation()} />
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={hideOnTitle} onChange={(e) => setHideOnTitle(e.target.checked)} />
        <span>Don't show on title slide</span>
      </label>
      <div className="flex justify-end gap-2 pt-1">
        <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
        <Button size="sm" variant="secondary" onClick={() => go(false)}>Apply</Button>
        <Button size="sm" variant="primary" onClick={() => go(true)}>Apply to All</Button>
      </div>
    </div>
  );
}

function TablePickerBody({ m }: { m: Extract<SlidesModalState, { kind: "tablePicker" }> }) {
  const [hover, setHover] = useState<[number, number]>([0, 0]);
  const [cols, setCols] = useState("5");
  const [rows, setRows] = useState("2");
  return (
    <div className="flex flex-col gap-3">
      <p className="text-caption text-cream-muted">{hover[1] + 1} × {hover[0] + 1} Table</p>
      <div className="grid grid-cols-10 gap-1 w-fit">
        {Array.from({ length: 8 }, (_, r) =>
          Array.from({ length: 10 }, (_, c) => {
            const on = r <= hover[0] && c <= hover[1];
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                aria-label={`${c + 1} by ${r + 1} table`}
                onMouseEnter={() => setHover([r, c])}
                onFocus={() => setHover([r, c])}
                onClick={() => m.onPick(r + 1, c + 1)}
                className={
                  on
                    ? "h-5 w-5 rounded-sm border border-cream bg-white/[0.18]"
                    : "h-5 w-5 rounded-sm border border-border bg-surface-raised"
                }
              />
            );
          }),
        )}
      </div>
      <div className="flex items-center gap-2 pt-1 text-caption text-cream-muted">
        <span>Columns</span>
        <Input type="number" min={1} max={75} value={cols} onChange={(e) => setCols(e.target.value)} className="w-16" />
        <span>Rows</span>
        <Input type="number" min={1} max={75} value={rows} onChange={(e) => setRows(e.target.value)} className="w-16" />
        <Button
          size="sm"
          variant="primary"
          onClick={() => m.onPick(Math.max(1, Math.min(75, Number(rows) | 0)), Math.max(1, Math.min(75, Number(cols) | 0)))}
        >
          Insert
        </Button>
      </div>
    </div>
  );
}

function ChartDataBody({ m }: { m: Extract<SlidesModalState, { kind: "chartData" }> }) {
  const [cats, setCats] = useState<string[]>(() => m.cats.slice());
  const [series, setSeries] = useState<ChartSeries[]>(() => m.series.map((s) => ({ name: s.name, values: s.values.slice() })));
  return (
    <div className="flex flex-col gap-3">
      <div className="max-h-[45vh] overflow-auto border border-border rounded">
        <table className="w-full border-collapse text-caption">
          <thead>
            <tr>
              <th className="border-b border-r border-border bg-surface-raised p-1" />
              {series.map((s, j) => (
                <th key={j} className="border-b border-r border-border bg-surface-raised p-0">
                  <input
                    type="text"
                    value={s.name}
                    aria-label={`Series ${j + 1} name`}
                    onChange={(e) => setSeries((prev) => prev.map((it, idx) => (idx === j ? { ...it, name: e.target.value } : it)))}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="w-24 bg-transparent px-1.5 py-1 font-medium text-cream outline-none"
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cats.map((c, k) => (
              <tr key={k}>
                <th className="border-b border-r border-border bg-surface-raised p-0">
                  <input
                    type="text"
                    value={c}
                    aria-label={`Category ${k + 1}`}
                    onChange={(e) => setCats((prev) => prev.map((it, idx) => (idx === k ? e.target.value : it)))}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="w-24 bg-transparent px-1.5 py-1 font-medium text-cream outline-none"
                  />
                </th>
                {series.map((s, j) => (
                  <td key={j} className="border-b border-r border-border p-0">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={s.values[k] ?? ""}
                      aria-label={`Series ${j + 1}, category ${k + 1}`}
                      onChange={(e) =>
                        setSeries((prev) =>
                          prev.map((it, idx) =>
                            idx === j ? { ...it, values: it.values.map((v, vi) => (vi === k ? e.target.value : v)) } : it,
                          ),
                        )
                      }
                      onKeyDown={(e) => e.stopPropagation()}
                      className="w-24 bg-transparent px-1.5 py-1 text-cream outline-none"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-micro text-cream-muted">A chart from the file keeps its number of categories and series.</p>
      <div className="flex flex-wrap justify-between gap-2">
        <div className="flex gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setCats((p) => [...p, `Category ${p.length + 1}`]);
              setSeries((p) => p.map((s) => ({ ...s, values: [...s.values, ""] })));
            }}
          >
            Add Category
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={m.kindCode === "3"}
            onClick={() => setSeries((p) => [...p, { name: `Series ${p.length + 1}`, values: cats.map(() => "") }])}
          >
            Add Series
          </Button>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
          <Button size="sm" variant="primary" onClick={() => m.onSave(cats, series)}>OK</Button>
        </div>
      </div>
    </div>
  );
}

function FontDialogBody({ m }: { m: Extract<SlidesModalState, { kind: "font" }> }) {
  const [tab, setTab] = useState<"Font" | "Character Spacing">(m.startTab);
  const [font, setFont] = useState(m.initial.font);
  const [style, setStyle] = useState(m.initial.style);
  const [size, setSize] = useState(m.initial.size);
  const [color, setColor] = useState("#000000");
  const [colorSet, setColorSet] = useState(false);
  const [underline, setUnderline] = useState(m.initial.underline);
  const [strike, setStrike] = useState(m.initial.strike === "single");
  const [dstrike, setDstrike] = useState(m.initial.strike === "double");
  const [sup, setSup] = useState(m.initial.baseline > 0);
  const [sub, setSub] = useState(m.initial.baseline < 0);
  const [offset, setOffset] = useState(String(m.initial.baseline));
  const initKind = m.initial.spacing > 0 ? "expanded" : m.initial.spacing < 0 ? "condensed" : "normal";
  const [spacing, setSpacing] = useState(initKind);
  const [by, setBy] = useState(String(Math.abs(m.initial.spacing) || ""));
  const [note, setNote] = useState("");

  const apply = () => {
    const fields: string[] = [];
    const put = (k: string, v: string | number) => fields.push(k, String(v));
    const name = font.trim();
    if (name && name !== m.initial.font) put("font", name);
    if (size && Number(size) !== Number(m.initial.size)) {
      const n = Number(size);
      if (!(n >= 1 && n <= 4000)) { setNote("Enter a size from 1 to 4000 points."); return; }
      put("size", n);
    }
    if (style !== m.initial.style) { put("bold", style.includes("b") ? 1 : 0); put("italic", style.includes("i") ? 1 : 0); }
    if (colorSet) put("color", `srgb ${color.slice(1).toUpperCase()}`);
    if (underline !== m.initial.underline) put("underline", underline);
    const st = dstrike ? "double" : strike ? "single" : "none";
    if (st !== m.initial.strike) put("strike", st);
    let base = sup || sub ? Math.round(Number(offset)) : 0;
    if (!Number.isFinite(base) || Math.abs(base) > 100) { setNote("Enter an offset from -100% to 100%."); return; }
    if (sub && base > 0) base = -base;
    if (sup && base < 0) base = -base;
    if (base !== m.initial.baseline) put("baseline", base);
    const amount = spacing === "normal" ? 0 : Number(by) * (spacing === "condensed" ? -1 : 1);
    if (!Number.isFinite(amount) || Math.abs(amount) > 1584) { setNote("Enter spacing from 0 to 1584 points."); return; }
    if (amount !== m.initial.spacing) put("spacing", amount ? amount : "");
    m.onApply(fields);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-1 border-b border-border pb-1.5">
        {(["Font", "Character Spacing"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={
              tab === t
                ? "rounded px-2.5 py-1 text-caption font-medium bg-white/[0.1] text-cream"
                : "rounded px-2.5 py-1 text-caption text-cream-muted hover:text-cream"
            }
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Font" ? (
        <div className="flex flex-col gap-2.5 text-caption text-cream">
          <label className="flex flex-col gap-1">
            <span>Latin text font</span>
            <Input list="misty-slides-font-families" value={font} onChange={(e) => setFont(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
            <datalist id="misty-slides-font-families">
              {m.families.map((n) => <option key={n} value={n} />)}
            </datalist>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span>Font style</span>
              <select value={style} onChange={(e) => setStyle(e.target.value)} className="h-8 rounded border border-border bg-surface-raised px-2 text-caption text-cream">
                <option value="">Regular</option>
                <option value="i">Italic</option>
                <option value="b">Bold</option>
                <option value="bi">Bold Italic</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span>Size</span>
              <Input type="number" min={1} max={4000} step={0.5} value={size} onChange={(e) => setSize(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2 items-end">
            <label className="flex flex-col gap-1">
              <span>Underline style</span>
              <select value={underline} onChange={(e) => setUnderline(e.target.value)} className="h-8 rounded border border-border bg-surface-raised px-2 text-caption text-cream">
                {FONT_UNDERLINES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
              </select>
            </label>
            <label className="flex items-center justify-between gap-2 h-8 px-2 rounded border border-border bg-surface-raised">
              <span>Font color</span>
              <input type="color" value={color} onChange={(e) => { setColor(e.target.value); setColorSet(true); }} className="h-5 w-8 border-0 bg-transparent" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={strike} onChange={(e) => { setStrike(e.target.checked); if (e.target.checked) setDstrike(false); }} />
              <span>Strikethrough</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={dstrike} onChange={(e) => { setDstrike(e.target.checked); if (e.target.checked) setStrike(false); }} />
              <span>Double Strikethrough</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={sup} onChange={(e) => { setSup(e.target.checked); if (e.target.checked) { setSub(false); setOffset("30"); } else setOffset("0"); }} />
              <span>Superscript</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={sub} onChange={(e) => { setSub(e.target.checked); if (e.target.checked) { setSup(false); setOffset("-25"); } else setOffset("0"); }} />
              <span>Subscript</span>
            </label>
          </div>
          <label className="flex items-center justify-between gap-2">
            <span>Offset (%)</span>
            <Input type="number" min={-100} max={100} step={1} value={offset} onChange={(e) => setOffset(e.target.value)} className="w-24" onKeyDown={(e) => e.stopPropagation()} />
          </label>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 text-caption text-cream">
          <label className="flex flex-col gap-1">
            <span>Spacing</span>
            <select
              value={spacing}
              onChange={(e) => {
                setSpacing(e.target.value);
                if (e.target.value === "normal") setBy("");
                else if (!Number(by)) setBy("1");
              }}
              className="h-8 rounded border border-border bg-surface-raised px-2 text-caption text-cream"
            >
              <option value="normal">Normal</option>
              <option value="expanded">Expanded</option>
              <option value="condensed">Condensed</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span>By (pt)</span>
            <Input type="number" min={0} max={1584} step={0.1} value={by} onChange={(e) => setBy(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
          </label>
        </div>
      )}
      {note ? <p className="text-micro text-cream-muted">{note}</p> : null}
      <div className="flex justify-end gap-2 pt-1">
        <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
        <Button size="sm" variant="primary" onClick={apply}>OK</Button>
      </div>
    </div>
  );
}

function SaveAsBody({ m }: { m: Extract<SlidesModalState, { kind: "saveAs" }> }) {
  const [name, setName] = useState(stemOf(m.deckName));
  const [ext, setExt] = useState<DeckExtension>(m.initialExt);
  return (
    <div className="flex flex-col gap-3 text-caption text-cream">
      <label className="flex flex-col gap-1">
        <span>File name</span>
        <Input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); m.onSave(name, ext); } }}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span>Save as type</span>
        <select
          value={ext}
          onChange={(e) => setExt(e.target.value as DeckExtension)}
          className="h-8 rounded border border-border bg-surface-raised px-2 text-caption text-cream"
        >
          {m.offered.map((o) => <option key={o} value={o}>{`${DECK_TYPES[o][0]} (*.${o})`}</option>)}
        </select>
      </label>
      <p className="text-micro text-cream-muted">
        {m.macros && !ext.endsWith("m")
          ? "This presentation has a macro project. A type without macros leaves it out of the copy."
          : "The file is created locally and downloaded. Nothing is uploaded."}
      </p>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="secondary" onClick={closeModal}>Cancel</Button>
        <Button size="sm" variant="primary" onClick={() => m.onSave(name, ext)}>Save</Button>
      </div>
    </div>
  );
}

function PropertiesBody({ m }: { m: Extract<SlidesModalState, { kind: "properties" }> }) {
  const [tab, setTab] = useState<"summary" | "statistics" | "custom">("summary");
  const [info, setInfo] = useState<DocumentInfo>(m.info);
  const [fields, setFields] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const [k] of PROPERTY_FIELDS) out[k] = typeof m.info[k] === "string" ? String(m.info[k]) : "";
    return out;
  });
  const [customName, setCustomName] = useState("");
  const [customKind, setCustomKind] = useState("text");
  const [customVal, setCustomVal] = useState("");
  const [customNote, setCustomNote] = useState("");

  useEffect(() => { setInfo(m.info); }, [m.info]);

  const fmtLabel = isDeckExtension(info.format) ? DECK_TYPES[info.format][0] : info.format;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-1 border-b border-border pb-1.5">
        {([["summary", "Summary"], ["statistics", "Statistics"], ["custom", "Custom"]] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={
              tab === id
                ? "rounded px-2.5 py-1 text-caption font-medium bg-white/[0.1] text-cream"
                : "rounded px-2.5 py-1 text-caption text-cream-muted hover:text-cream"
            }
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "summary" ? (
        <div className="flex flex-col gap-2 max-h-[50vh] overflow-y-auto pr-1">
          {PROPERTY_FIELDS.map(([key, label, hint]) => (
            <label key={key} className="grid grid-cols-[90px_1fr] items-center gap-2 text-caption text-cream">
              <span className="text-cream-muted">{label}</span>
              <Input
                value={fields[key] ?? ""}
                placeholder={hint}
                onChange={(e) => setFields((prev) => ({ ...prev, [key]: e.target.value }))}
                onBlur={() => { void m.onCommitField(key, fields[key] ?? ""); }}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") { e.preventDefault(); void m.onCommitField(key, fields[key] ?? ""); }
                }}
              />
            </label>
          ))}
        </div>
      ) : null}

      {tab === "statistics" ? (
        <div className="flex flex-col gap-1.5 text-caption">
          {[
            ["Created", dateLabel(info.created)],
            ["Modified", dateLabel(info.modified)],
            ["Last saved by", info.lastModifiedBy || "—"],
            ["Slides", String(info.slides)],
            ["Words", String(info.words)],
            ["Type", `${fmtLabel} (.${info.format})`],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[120px_1fr] gap-2">
              <span className="text-cream-muted">{k}</span>
              <span className="text-cream">{v}</span>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "custom" ? (
        <div className="flex flex-col gap-2 text-caption">
          <div className="flex flex-wrap items-center gap-1.5">
            <Input placeholder="Name" value={customName} onChange={(e) => setCustomName(e.target.value)} className="w-28" onKeyDown={(e) => e.stopPropagation()} />
            <select
              value={customKind}
              onChange={(e) => setCustomKind(e.target.value)}
              className="h-8 rounded border border-border bg-surface-raised px-2 text-caption text-cream"
            >
              {CUSTOM_KINDS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select>
            <Input
              type={customKind === "date" ? "date" : customKind === "number" ? "number" : "text"}
              placeholder={customKind === "yesno" ? "Yes or No" : "Value"}
              value={customVal}
              onChange={(e) => setCustomVal(e.target.value)}
              className="flex-1 min-w-[90px]"
              onKeyDown={(e) => e.stopPropagation()}
            />
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                const code = CUSTOM_KINDS.find((x) => x[0] === customKind)?.[2] ?? 0;
                void m.onSetCustom(customName, code, customVal).then(async (res) => {
                  setCustomNote(res.error ?? (res.ok ? `${customName.trim()} saved.` : "Nothing changed."));
                  setInfo(await m.onRefresh());
                });
              }}
            >
              Add
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                void m.onRemoveCustom(customName).then(async (res) => {
                  setCustomNote(res.error ?? (res.ok ? `${customName.trim()} deleted.` : "Not found."));
                  setInfo(await m.onRefresh());
                });
              }}
            >
              Delete
            </Button>
          </div>
          {customNote ? <p className="text-micro text-cream-muted">{customNote}</p> : null}
          <div className="max-h-40 overflow-y-auto rounded border border-border">
            {(info.custom || []).length === 0 ? (
              <div className="p-2 text-micro text-cream-muted">No custom properties</div>
            ) : (
              (info.custom || []).map(([n, k, v]) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => { setCustomName(n); if (k !== "other") { setCustomKind(k); setCustomVal(v); } }}
                  className="grid w-full grid-cols-3 gap-2 border-b border-border px-2 py-1 text-left text-micro hover:bg-white/[0.06]"
                >
                  <span className="truncate font-medium text-cream">{n}</span>
                  <span className="truncate text-cream">{k === "other" ? "(read-only)" : v}</span>
                  <span className="truncate text-cream-muted">{CUSTOM_KINDS.find((x) => x[0] === k)?.[1] || "Kept as is"}</span>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}

      <div className="flex justify-end pt-1">
        <Button size="sm" variant="primary" onClick={closeModal}>Done</Button>
      </div>
    </div>
  );
}

/* ── Modal Host ─────────────────────────────────────────────────────────── */

function titleFor(modal: SlidesModalState): string {
  switch (modal.kind) {
    case "message":
    case "report":
    case "choices":
    case "confirm":
    case "prompt":
    case "number":
    case "themes":
      return modal.title;
    case "shortcuts":
      return "Keyboard shortcuts";
    case "customSize":
      return "Slide Size";
    case "background":
      return "Format Background";
    case "find":
      return modal.replace ? "Replace" : "Find";
    case "symbol":
      return "Symbol";
    case "link":
      return "Insert Link";
    case "headerFooter":
      return "Header and Footer";
    case "tablePicker":
      return "Insert Table";
    case "chartData":
      return "Edit Chart Data";
    case "font":
      return "Font";
    case "saveAs":
      return "Save As";
    case "properties":
      return `${modal.deckName} Properties`;
  }
}

export function SlidesModal() {
  const modal = slidesUiSlice.use((s) => s.modal);
  if (!modal) return null;

  const size = modal.kind === "chartData" || modal.kind === "properties" || modal.kind === "themes" ? "lg" : "md";

  return (
    <OfficeDialog
      open
      onOpenChange={(open) => { if (!open) setSlidesUi({ modal: null }); }}
      title={titleFor(modal)}
      size={size}
    >
      {modal.kind === "message" ? (
        <div className="flex flex-col gap-3">
          <p className="text-caption text-cream">{modal.text}</p>
          {modal.detail ? <p className="text-micro text-cream-muted">{modal.detail}</p> : null}
          <div className="flex justify-end">
            <Button size="sm" variant="primary" onClick={closeModal}>OK</Button>
          </div>
        </div>
      ) : null}

      {modal.kind === "report" ? (
        <div className="flex flex-col gap-2 text-caption text-cream">
          {modal.lines.length === 0 ? (
            <p>Everything on this slide that the engine reads is drawn.</p>
          ) : (
            <>
              <p className="text-cream-muted">This build draws the slide without these. The file itself is unchanged.</p>
              <ul className="list-disc pl-5 max-h-60 overflow-y-auto space-y-1">
                {modal.lines.map((line, i) => <li key={i}>{line}</li>)}
              </ul>
            </>
          )}
          <div className="flex justify-end pt-2">
            <Button size="sm" variant="primary" onClick={closeModal}>OK</Button>
          </div>
        </div>
      ) : null}

      {modal.kind === "shortcuts" ? (
        <div className="flex flex-col gap-1.5 max-h-[60vh] overflow-y-auto">
          {SLIDES_SHORTCUTS.map(([what, keys]) => (
            <div key={what} className="flex items-center justify-between gap-4 py-1 border-b border-border text-caption">
              <span className="text-cream">{what}</span>
              <kbd className="rounded border border-border bg-surface-raised px-1.5 py-0.5 text-micro font-mono text-cream-muted">{keys}</kbd>
            </div>
          ))}
        </div>
      ) : null}

      {modal.kind === "choices" ? (
        <div className="flex flex-col gap-3">
          {modal.description ? <p className="text-caption text-cream-muted">{modal.description}</p> : null}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[55vh] overflow-y-auto">
            {modal.items.map((it, i) => (
              <Button
                key={`${it.label}-${i}`}
                size="sm"
                variant={it.active ? "primary" : "secondary"}
                title={it.hint}
                onClick={it.onPick}
                className="justify-center min-h-[42px] whitespace-normal text-center"
              >
                {it.label}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      {modal.kind === "confirm" ? (
        <div className="flex flex-col gap-4">
          <p className="text-caption text-cream">{modal.text}</p>
          <div className="flex justify-end gap-2">
            {modal.actions.map((a) => (
              <Button key={a.label} size="sm" variant={a.primary ? "primary" : "secondary"} onClick={a.onClick}>
                {a.label}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      {modal.kind === "prompt" ? <PromptBody m={modal} /> : null}
      {modal.kind === "number" ? <NumberBody m={modal} /> : null}
      {modal.kind === "customSize" ? <CustomSizeBody m={modal} /> : null}

      {modal.kind === "themes" ? (
        <div className="flex flex-col gap-3">
          <p className="text-caption text-cream-muted">{modal.subtitle}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[55vh] overflow-y-auto">
            {modal.cards.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={c.onPick}
                className="flex flex-col gap-1.5 rounded-md border border-border bg-surface-raised p-2 text-left hover:border-border-strong"
              >
                <span
                  className="flex h-12 items-center justify-center rounded text-lg font-semibold"
                  style={{ fontFamily: `"${c.font}", sans-serif`, color: `#${c.colors[2]}`, backgroundColor: `#${c.colors[1]}` }}
                >
                  Aa
                </span>
                <span className="flex gap-1">
                  {c.colors.slice(4, 10).map((col, idx) => (
                    <span key={idx} className="h-2.5 flex-1 rounded-sm" style={{ backgroundColor: `#${col}` }} />
                  ))}
                </span>
                <span className="text-caption font-medium text-cream truncate">{c.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {modal.kind === "background" ? <BackgroundBody m={modal} /> : null}
      {modal.kind === "find" ? <FindBody replace={modal.replace} /> : null}

      {modal.kind === "symbol" ? (
        <div role="grid" className="grid grid-cols-10 gap-1 max-h-64 overflow-y-auto">
          {modal.symbols.map((cp) => {
            const ch = String.fromCodePoint(cp);
            return (
              <button
                key={cp}
                type="button"
                title={`U+${cp.toString(16).toUpperCase().padStart(4, "0")}`}
                onClick={() => modal.onPick(ch)}
                className="flex h-8 w-8 items-center justify-center rounded border border-border bg-surface-raised text-body text-cream hover:bg-white/[0.1]"
              >
                {ch}
              </button>
            );
          })}
        </div>
      ) : null}

      {modal.kind === "link" ? <LinkBody m={modal} /> : null}
      {modal.kind === "headerFooter" ? <HeaderFooterBody m={modal} /> : null}
      {modal.kind === "tablePicker" ? <TablePickerBody m={modal} /> : null}
      {modal.kind === "chartData" ? <ChartDataBody m={modal} /> : null}
      {modal.kind === "font" ? <FontDialogBody m={modal} /> : null}
      {modal.kind === "saveAs" ? <SaveAsBody m={modal} /> : null}
      {modal.kind === "properties" ? <PropertiesBody m={modal} /> : null}
    </OfficeDialog>
  );
}
