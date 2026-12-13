// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { pagesPanelJump, pagesPanelSlice, type PagesPanelCard } from "../src/pages_panel";
import { useScope, useSlice } from "../src/scope";

function Thumbnail({ image }: { image: ImageData }) {
  const draw = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return;
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext("2d")!.putImageData(image, 0, 0);
    },
    [image],
  );
  return <canvas ref={draw} className="page-thumb-canvas" />;
}

function Card({ card, active }: { card: PagesPanelCard; active: boolean }) {
  const scope = useScope();
  const n = card.pageNumber;
  return (
    <button
      type="button"
      className={active ? "page-thumb is-active" : "page-thumb"}
      data-page={String(n)}
      title={`Page ${n}`}
      aria-label={`Page ${n}`}
      aria-current={active ? "page" : undefined}
      onClick={() => pagesPanelJump(scope).onJump(n)}
    >
      <span className={card.image ? "page-thumb-box" : "page-thumb-box is-empty"} style={{ aspectRatio: card.aspectRatio }}>
        {card.image ? <Thumbnail image={card.image} /> : null}
      </span>
      <span className="page-thumb-num">{String(n)}</span>
    </button>
  );
}

/** The Pages navigator's thumbnail column, from `pagesPanelSlice` (`pages_panel.ts`). */
export function PagesPanelBody() {
  const empty = useSlice(pagesPanelSlice, (state) => state.empty);
  const note = useSlice(pagesPanelSlice, (state) => state.note);
  const cards = useSlice(pagesPanelSlice, (state) => state.cards);
  const active = useSlice(pagesPanelSlice, (state) => state.active);
  if (empty) return <div className="outline-empty">No pages yet.</div>;
  return (
    <>
      {note !== null ? <p className="panel-window-note">{note}</p> : null}
      {cards.map((card) => (
        <Card key={card.pageNumber} card={card} active={card.pageNumber === active} />
      ))}
    </>
  );
}
