// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { keyTipsSlice } from "../src/key_tips";
import { useSlice } from "../src/scope";

/** The key tips' letters over the ribbon (`key_tips.ts`), from `keyTipsSlice`. */
export function KeyTipsLayer() {
  const shown = useSlice(keyTipsSlice, (state) => state.shown);
  const badges = useSlice(keyTipsSlice, (state) => state.badges);
  // Pictures of letters. Everything they say is already each control's
  // accessible name; the mechanism itself is a keyboard accelerator, which a
  // screen-reader user reaches through the same tab strip and band roving.
  return (
    <div className="key-tips" aria-hidden="true" hidden={!shown}>
      {badges.map((badge, at) => (
        <span
          key={at}
          className={badge.unavailable ? "key-tip is-unavailable" : "key-tip"}
          data-target={badge.target ?? undefined}
          style={{ left: `${badge.left}px`, top: `${badge.top}px` }}
          hidden={badge.hidden}
        >
          {badge.code}
        </span>
      ))}
    </div>
  );
}
