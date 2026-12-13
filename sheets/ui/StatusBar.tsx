// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { chromeSlice, useElementRef } from "../src/scope";

export function StatusBar() {
  const cellMode = chromeSlice.use((s) => s.cellMode);
  const zoomPct = chromeSlice.use((s) => s.zoomPct);
  return (
    <div ref={useElementRef("status-bar")} className="bottom-bar" id="status-bar">
      <span ref={useElementRef("cell-mode")} className="cell-mode" id="cell-mode" aria-live="off">{cellMode}</span>
      <span ref={useElementRef("sb-caps-lock")} className="sb-indicator" id="sb-caps-lock" hidden>Caps Lock</span>
      <span ref={useElementRef("sb-num-lock")} className="sb-indicator" id="sb-num-lock" hidden>Num Lock</span>
      <span ref={useElementRef("tb-status")} className="tb-status" id="tb-status">loading engine…</span>
      <label ref={useElementRef("locale-picker")} className="locale-picker" id="locale-picker" hidden>
        <span className="sr-only">Language</span>
        <select ref={useElementRef<HTMLSelectElement>("locale-select")} id="locale-select" aria-label="Language" />
      </label>
      <span className="bottom-status">
        <span className="dot" />
        Local only
        <span className="bottom-status-more">· nothing uploaded</span>
      </span>
      <span ref={useElementRef("autosave-state")} className="autosave-state" id="autosave-state" role="status" hidden />
      <span ref={useElementRef("sel-stats")} className="sel-stats" id="sel-stats" />
      <div ref={useElementRef("zoom-widget")} className="zoom-widget" id="zoom-widget">
        <button ref={useElementRef("zoom-out")} className="zoom-step" id="zoom-out" type="button" title="Zoom out" aria-label="Zoom out">
          <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><use href="#fi-subtract" /></svg>
        </button>
        <input ref={useElementRef<HTMLInputElement>("zoom-slider")} className="zoom-slider" id="zoom-slider" type="range" min="25" max="200" step="5" defaultValue="100" aria-label="Zoom level" title="Zoom" />
        <button ref={useElementRef("zoom-in")} className="zoom-step" id="zoom-in" type="button" title="Zoom in" aria-label="Zoom in">
          <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><use href="#fi-add" /></svg>
        </button>
        <button ref={useElementRef("zoom-level")} className="zoom-level" id="zoom-level" type="button" title="Reset zoom to 100%" aria-label="Zoom level, reset to 100%">{zoomPct}%</button>
      </div>
    </div>
  );
}
