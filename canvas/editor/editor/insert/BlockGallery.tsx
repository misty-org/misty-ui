// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

// The insert gallery, "Browse all blocks" (INS-01 frame 8a): All blocks and the insert menu's
// categories on the left, with counts; cards with a static sketch; a detail pane with a variant
// block's choices as chips. Arrow keys move between cards, Enter inserts, Escape closes. Lazy.
import { useEffect, useMemo, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { Ic } from "../../icons";
import { Modal, ModalHead } from "../../components/overlay";
import { CATS, type BlockDef, type CatId } from "./catalogue";
import { catBlocks, catCount, currentVariant, offered, variantsOf } from "./model";
import { insertCtx, insertRowAtSelection } from "./controller";
import { DiagramSketch } from "./InsertMenu";

const ALL = "all";

function Preview({ b }: { b: BlockDef }) {
  if (b.key === "diagram")
    return (
      <div className="misty-canvas-gal-sketch dg" aria-hidden="true">
        <DiagramSketch id="flowchart" lg />
      </div>
    );
  return (
    <div className="misty-canvas-gal-sketch" aria-hidden="true">
      <span className="tile"><Ic name={b.icon} size={20} /></span>
      <i />
      <i />
      <i className="s" />
    </div>
  );
}

export default function BlockGallery({ editor, onClose }: { editor: Editor; onClose(): void }) {
  const ctx = useMemo(() => insertCtx(), []);
  const all = useMemo(() => offered(ctx), [ctx]);
  const [cat, setCat] = useState<typeof ALL | CatId>(ALL);
  const items = useMemo(() => (cat === ALL ? all : catBlocks(cat, ctx)), [cat, all, ctx]);
  const [sel, setSel] = useState(0);
  const [vsel, setVsel] = useState<Record<string, string>>({});
  const grid = useRef<HTMLDivElement>(null);
  const cur = items[Math.min(sel, items.length - 1)];
  const curVariants = cur ? variantsOf(cur) : [];
  const curVariant = cur ? curVariants.find((v) => v.id === vsel[cur.key]) ?? currentVariant(cur, ctx) : undefined;
  useEffect(() => setSel(0), [cat]);
  useEffect(() => {
    grid.current?.querySelector<HTMLElement>(`[data-i="${sel}"]`)?.focus();
  }, [sel, cat]);

  const insert = (b: BlockDef) => {
    onClose();
    const v = b === cur ? curVariant : currentVariant(b, ctx);
    insertRowAtSelection(editor, { key: b.key, block: b, variant: v, fixed: true });
  };
  const key = (e: React.KeyboardEvent) => {
    const cols = grid.current ? Math.max(1, Math.round(grid.current.clientWidth / 180)) : 3;
    const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (move !== undefined) {
      e.preventDefault();
      setSel((s) => Math.max(0, Math.min(items.length - 1, s + move)));
    } else if (e.key === "Enter" && cur) {
      e.preventDefault();
      insert(cur);
    }
  };
  const count = (id: typeof ALL | CatId) => (id === ALL ? all.filter((b) => !b.action).length : catCount(id, ctx));

  return (
    <Modal onClose={onClose} wide label="Insert a block">
      <ModalHead title="Insert a block" onClose={onClose} />
      <div className="misty-canvas-gal">
        <nav className="misty-canvas-gal-cats" aria-label="Categories">
          {[{ id: ALL, icon: "layout-grid", title: "All blocks" } as const, ...CATS].map((c) => (
            <button key={c.id} className={"mi" + (c.id === cat ? " on" : "")} aria-pressed={c.id === cat} onClick={() => setCat(c.id)}>
              <Ic name={c.icon} />
              {c.title}
              <span className="cnt">{count(c.id)}</span>
            </button>
          ))}
        </nav>
        <div className="misty-canvas-gal-grid" ref={grid} role="listbox" aria-label={cat === ALL ? "All blocks" : CATS.find((c) => c.id === cat)?.title} onKeyDown={key}>
          {items.map((b, i) => (
            <button
              key={b.key}
              data-i={i}
              role="option"
              aria-selected={i === sel}
              tabIndex={i === sel ? 0 : -1}
              className={"misty-canvas-gal-card" + (i === sel ? " on" : "")}
              onClick={() => setSel(i)}
              onFocus={() => setSel(i)}
              onDoubleClick={() => insert(b)}
            >
              <Preview b={b} />
              <b>{b.title}</b>
              <span>{b.desc}</span>
            </button>
          ))}
        </div>
        {cur ? (
          <aside className="misty-canvas-gal-detail">
            <Preview b={cur} />
            <h3>{cur.title}</h3>
            <p>{cur.desc}</p>
            {curVariants.length > 1 ? (
              <>
                <h4>{cur.segLabel ? cur.segLabel[0].toUpperCase() + cur.segLabel.slice(1) : "Variant"}</h4>
                <div className="misty-canvas-gal-vars" role="radiogroup" aria-label={cur.segLabel ?? "Variant"}>
                  {curVariants.map((v) => (
                    <button key={v.id} role="radio" aria-checked={v.id === curVariant?.id} className={"misty-canvas-gal-var" + (v.id === curVariant?.id ? " on" : "")} onClick={() => setVsel({ ...vsel, [cur.key]: v.id })}>
                      {v.label}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            <button className="btn primary" onClick={() => insert(cur)}>
              <Ic name="plus" size={15} />
              {curVariants.length > 1 && curVariant ? `Insert ${curVariant.label}` : "Insert"}
            </button>
          </aside>
        ) : null}
      </div>
    </Modal>
  );
}
