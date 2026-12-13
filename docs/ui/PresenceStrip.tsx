// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useState, type CSSProperties } from "react";
import { presenceStripHandlers, presenceStripSlice, type PresenceChipView } from "../src/presence_strip";
import { useElementRef, useScope, useSlice } from "../src/scope";

function chipStyle(view: PresenceChipView): CSSProperties {
  return { "--presence-color": view.color, "--presence-ink": view.ink } as CSSProperties;
}

function chipClass(view: PresenceChipView): string {
  return ["presence-chip", view.isSelf ? "is-self" : "", view.unverified ? "is-unverified" : ""].filter(Boolean).join(" ");
}

function ChipFace({ view, revision }: { view: PresenceChipView; revision: number }) {
  const [failedAt, setFailedAt] = useState<number | null>(null);
  if (view.avatarUrl !== null && failedAt !== revision) {
    return <img key={view.avatarUrl} alt="" referrerPolicy="no-referrer" decoding="async" loading="lazy" src={view.avatarUrl} onError={() => setFailedAt(revision)} />;
  }
  return <span aria-hidden="true">{view.initials}</span>;
}

/** The people in a shared document's room, at the end of the header's document row, from `presenceStripSlice`
 *  (`presence_strip.ts`). */
export function PresenceStrip() {
  const scope = useScope();
  const handlers = presenceStripHandlers(scope);
  const s = useSlice(presenceStripSlice, (state) => state);
  return (
    <div ref={useElementRef<HTMLDivElement>("presenceStrip")} id="presenceStrip" className="presence-strip" role="group" hidden={!s.shown} aria-label={s.label ?? undefined}>
      <div className="presence-chips">
        {s.chips.map((view) =>
          view.isSelf ? (
            <span key={`span:${view.key}`} className={chipClass(view)} style={chipStyle(view)} data-participant={view.key} data-verified={String(view.verified)} title={view.label} aria-label={view.label} role="img">
              <ChipFace view={view} revision={s.revision} />
            </span>
          ) : (
            <button key={`button:${view.key}`} type="button" className={chipClass(view)} style={chipStyle(view)} data-participant={view.key} data-verified={String(view.verified)} title={view.label} aria-label={view.label} onClick={() => handlers.press(view.key)}>
              <ChipFace view={view} revision={s.revision} />
            </button>
          ),
        )}
      </div>
      <button
        type="button"
        id="presenceMore"
        className="presence-chip presence-more"
        aria-haspopup="true"
        aria-expanded={s.expanded === "more"}
        aria-controls="presenceList"
        hidden={s.moreHidden}
        title={s.moreTitle ?? undefined}
        aria-label={s.moreTitle ?? undefined}
        onClick={(e) => handlers.toggle("more", e.currentTarget)}
      >
        {s.moreText}
      </button>
      <button
        type="button"
        id="presencePeople"
        className="btn presence-people"
        aria-haspopup="true"
        aria-expanded={s.expanded === "people"}
        aria-controls="presenceList"
        title={s.peopleTitle ?? undefined}
        aria-label={s.peopleTitle ?? undefined}
        onClick={(e) => handlers.toggle("people", e.currentTarget)}
      >
        <span className="ms" aria-hidden="true">group</span>
        <span className="presence-people-count" aria-hidden="true">{s.peopleCount}</span>
      </button>
      <div id="presenceList" className="presence-list" role="group" hidden={!s.open} aria-labelledby="presenceListHeading" onKeyDown={(e) => handlers.keydown(e.nativeEvent)}>
        <div id="presenceListHeading" className="presence-list-heading">{s.heading}</div>
        <ul ref={useElementRef<HTMLUListElement>("presenceListRows")} className="presence-list-rows">
          {s.rows.map((view) => {
            const chip = (
              <span className={chipClass(view)} style={chipStyle(view)} data-participant={view.key} data-verified={String(view.verified)} aria-hidden="true">
                <ChipFace view={view} revision={s.revision} />
              </span>
            );
            const label = <span className="presence-row-label">{view.label}</span>;
            return (
              <li key={view.key}>
                {view.isSelf ? (
                  <div className="presence-row">{chip}{label}</div>
                ) : (
                  <button type="button" className="presence-row" data-participant={view.key} onClick={() => handlers.pressRow(view.key)}>{chip}{label}</button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <span className="sr-only" id="presenceLive" role="status" aria-live="polite">{s.live}</span>
    </div>
  );
}
