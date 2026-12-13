// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { diffNavigatorLocal, diffNavigatorSlice, type DiffNavigatorView } from "../src/diff_canvas";
import { useScope, useSlice } from "../src/scope";

function StepButton({ icon, title, disabled, onClick }: { icon: string; title: string | null; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" className="diff-nav-step" title={title ?? undefined} aria-label={title ?? undefined} disabled={disabled} onClick={onClick}>
      <span className="ms" aria-hidden="true">
        {icon}
      </span>
    </button>
  );
}

function DiffNavigatorBody({ id, view }: { id: number; view: DiffNavigatorView }) {
  const scope = useScope();
  const step = (delta: number) => diffNavigatorLocal(scope).steps.get(id)?.(delta);
  const tint = { "--diff-author-color": view.color } as CSSProperties;
  return (
    <>
      <span className="diff-nav-author">
        {view.by !== null ? (
          <>
            <span className="diff-author-swatch" style={tint} aria-hidden="true" />
            <span>{view.by}</span>
          </>
        ) : null}
      </span>
      <span className="diff-nav-steps">
        <StepButton icon="keyboard_arrow_up" title={view.previousTitle} disabled={view.disabled} onClick={() => step(-1)} />
        <span className="diff-nav-position" aria-live="polite">
          {view.position}
        </span>
        <StepButton icon="keyboard_arrow_down" title={view.nextTitle} disabled={view.disabled} onClick={() => step(1)} />
      </span>
      <span className="diff-legend">
        {view.legend.map((chip) => (
          <span key={chip.kind} className={`diff-legend-item diff-legend-${chip.kind}`} data-diff-kind={chip.kind}>
            <span className="diff-legend-sample" style={tint}>
              {chip.label}
            </span>
            <span className="diff-legend-count">{chip.count}</span>
          </span>
        ))}
      </span>
    </>
  );
}

/** Every change navigator `diff_canvas.ts` has made (version history's, Review ▸ Compare's), each rendered from
 *  `diffNavigatorSlice` into the root its caller handed it. */
export function DiffNavigators() {
  const byId = useSlice(diffNavigatorSlice, (state) => state.byId);
  return (
    <>
      {Object.entries(byId).map(([id, view]) => createPortal(<DiffNavigatorBody id={Number(id)} view={view} />, view.root, id))}
    </>
  );
}
