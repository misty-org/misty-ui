// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function SettingsPanel() {
  return (
    <div ref={useElementRef("settings-panel")} id="settings-panel" className="settings-panel" hidden role="dialog" aria-labelledby="settings-title">
      <div className="settings-head">
        <h2 ref={useElementRef("settings-title")} className="settings-title" id="settings-title">Settings</h2>
        <button ref={useElementRef("settings-close")} className="settings-close" id="settings-close" type="button" title="Close (Esc)" aria-label="Close">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><use href="#fi-dismiss" /></svg>
        </button>
      </div>
      <label className="set-row">
        <span>Scroll speed</span>
        <span className="range-wrap">
          <input ref={useElementRef<HTMLInputElement>("set-scroll")} id="set-scroll" type="range" min="0.1" max="1.5" step="0.05" defaultValue="0.8" />
          <span ref={useElementRef("set-scroll-val")} className="range-val" id="set-scroll-val">0.80</span>
        </span>
      </label>
      <div className="set-row">
        <span>Accent</span>
        <span ref={useElementRef("set-accent")} className="swatches" id="set-accent">
          <button data-c="#0e7a55" style={{ background: "#0e7a55" }} aria-label="Green" />
          <button data-c="#2f6df6" style={{ background: "#2f6df6" }} aria-label="Blue" />
          <button data-c="#db2777" style={{ background: "#db2777" }} aria-label="Pink" />
          <button data-c="#f59e0b" style={{ background: "#f59e0b" }} aria-label="Amber" />
          <button data-c="#8b5cf6" style={{ background: "#8b5cf6" }} aria-label="Violet" />
        </span>
      </div>
    </div>
  );
}
