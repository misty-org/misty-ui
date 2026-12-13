// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { chromeSlice, useElementRef } from "../src/scope";

export function BottomBar() {
  const slideIndicator = chromeSlice.use((s) => s.slideIndicator);
  const statusText = chromeSlice.use((s) => s.statusText);
  const zoomPct = chromeSlice.use((s) => s.zoomPct);
  const notesOpen = chromeSlice.use((s) => s.notesOpen);
  const hasDeck = chromeSlice.use((s) => s.hasDeck);
  return (
    <footer className="bottom-bar" role="status">
      <span ref={useElementRef<HTMLSpanElement>("slide-indicator")} className="slide-indicator" id="slide-indicator">{slideIndicator}</span>
      <span ref={useElementRef<HTMLSpanElement>("tb-status")} className="tb-status" id="tb-status">{statusText || "Loading the engine…"}</span>
      <button ref={useElementRef<HTMLButtonElement>("report-btn")} className="report-btn" id="report-btn" type="button" hidden />
      <span className="bottom-status">
        <span className="dot" />
        Local only
        <span className="bottom-status-more">· nothing uploaded</span>
      </span>
      <span ref={useElementRef<HTMLSpanElement>("autosave-state")} className="autosave-state" id="autosave-state" hidden />
      <span className="bar-spacer" />
      <button ref={useElementRef<HTMLButtonElement>("notes-toggle")} className="bar-btn bar-text" id="notes-toggle" type="button" aria-pressed={notesOpen} title="Notes"><span>Notes</span></button>
      <button ref={useElementRef<HTMLButtonElement>("comments-toggle")} className="bar-btn bar-text" id="comments-toggle" type="button" data-cmd="review.show-comments" title="Comments"><span>Comments</span></button>
      <div ref={useElementRef<HTMLDivElement>("view-switch")} className="view-switch" role="group" aria-label="Views" id="view-switch" />
      <div className="zoom" role="group" aria-label="Zoom">
        <button ref={useElementRef<HTMLButtonElement>("zoom-out")} className="bar-btn" id="zoom-out" type="button" disabled={!hasDeck} title="Zoom out" aria-label="Zoom out">−</button>
        <input ref={useElementRef<HTMLInputElement>("zoom-slider")} className="zoom-slider" id="zoom-slider" type="range" min="10" max="400" step="1" defaultValue="100" disabled={!hasDeck} aria-label="Zoom" title="Zoom" />
        <button ref={useElementRef<HTMLButtonElement>("zoom-in")} className="bar-btn" id="zoom-in" type="button" disabled={!hasDeck} title="Zoom in" aria-label="Zoom in">+</button>
        <button ref={useElementRef<HTMLButtonElement>("zoom-level")} className="bar-btn zoom-level" id="zoom-level" type="button" disabled={!hasDeck} title="Zoom level. Click to fit the slide to the window">{hasDeck ? `${zoomPct}%` : "Fit"}</button>
        <button ref={useElementRef<HTMLButtonElement>("zoom-fit")} className="bar-btn" id="zoom-fit" type="button" disabled={!hasDeck} title="Fit slide to current window" aria-label="Fit slide to current window" />
      </div>
    </footer>
  );
}
