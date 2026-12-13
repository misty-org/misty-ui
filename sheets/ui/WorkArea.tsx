// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { chromeSlice, useElementRef } from "../src/scope";

export function WorkArea() {
  const sidePanelTitle = chromeSlice.use((s) => s.sidePanelTitle);
  return (
    <div className="work-area">
      <div ref={useElementRef("grid-wrap")} className="grid-wrap" id="grid-wrap">
        <canvas ref={useElementRef<HTMLCanvasElement>("grid")} id="grid" tabIndex={0} role="grid" aria-label="Spreadsheet grid" aria-owns="grid-a11y" aria-describedby="grid-live" />
        <div ref={useElementRef("grid-a11y")} id="grid-a11y" className="sr-only" aria-hidden="false" />
        <div ref={useElementRef("grid-live")} id="grid-live" className="sr-only" role="status" aria-live="polite" />
        <textarea ref={useElementRef<HTMLTextAreaElement>("inline-edit")} id="inline-edit" className="inline-edit" spellCheck="false" rows={1} wrap="off" />
        <div ref={useElementRef("ac-menu")} id="ac-menu" className="ac-menu" hidden />
        <div ref={useElementRef("sig-tip")} id="sig-tip" className="sig-tip" role="status" hidden />
        <div ref={useElementRef("comment-tip")} id="comment-tip" className="comment-tip" hidden />
        <div ref={useElementRef("vscroll")} className="scrollbar vscroll" id="vscroll"><div ref={useElementRef("vthumb")} className="thumb" id="vthumb" /></div>
      </div>
      <div ref={useElementRef("dv-prompt")} id="dv-prompt" className="dv-prompt" hidden role="note" />
      <aside ref={useElementRef("side-panel")} className="side-panel" id="side-panel" hidden aria-label="Tool panel">
        <div className="side-panel-head">
          <span ref={useElementRef("side-panel-title")} className="side-panel-title" id="side-panel-title">{sidePanelTitle}</span>
          <button ref={useElementRef("side-panel-close")} className="side-panel-close" id="side-panel-close" title="Close (Esc)" aria-label="Close panel">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><use href="#fi-dismiss" /></svg>
          </button>
        </div>
        <div ref={useElementRef("side-panel-body")} className="side-panel-body" id="side-panel-body" />
      </aside>
    </div>
  );
}
