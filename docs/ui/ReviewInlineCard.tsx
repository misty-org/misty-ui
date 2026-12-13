// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { reviewInlineCardHandlers, reviewInlineCardSlice } from "../src/editor_review_decisions";
import { useElementRef, useScope, useSlice } from "../src/scope";

/** The inline accept/reject card over a tracked change (`editor_review_decisions.ts`), from
 *  `reviewInlineCardSlice`. The module places it under its marker and focuses it when pinned. */
export function ReviewInlineCard() {
  const scope = useScope();
  const card = useSlice(reviewInlineCardSlice, (state) => state.card);
  const ref = useElementRef<HTMLDivElement>("reviewInlineCard");
  if (!card) return null;
  const handlers = reviewInlineCardHandlers(scope);
  const button = (icon: string, text: string, label: string, danger: boolean, accept: boolean) => (
    <button
      type="button"
      className={danger ? "danger" : undefined}
      aria-label={label}
      title={label}
      onClick={async (event) => {
        event.stopPropagation();
        await handlers.decide?.(accept);
      }}
    >
      <span className="ms" aria-hidden="true">
        {icon}
      </span>
      {text}
    </button>
  );
  return (
    <div
      ref={ref}
      className="review-inline-card"
      role="dialog"
      aria-label={card.label}
      tabIndex={-1}
      onMouseEnter={() => handlers.enter?.()}
      onMouseLeave={() => handlers.leave?.()}
    >
      <div className="review-inline-head">
        <span className="review-inline-dot" style={{ background: card.color }} />
        <div className="review-inline-who">
          <strong>{card.author}</strong>
          <small>{card.meta}</small>
        </div>
      </div>
      <p className="review-inline-body">{card.summary}</p>
      {card.decide ? (
        <div className="review-inline-bar">
          {button("check", card.acceptText, card.acceptLabel, false, true)}
          {button("close", card.rejectText, card.rejectLabel, true, false)}
        </div>
      ) : null}
    </div>
  );
}
