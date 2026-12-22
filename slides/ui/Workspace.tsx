// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { chromeSlice, useElementRef } from "../src/scope";

export function Workspace() {
  const notesOpen = chromeSlice.use((s) => s.notesOpen);
  return (
    <main ref={useElementRef<HTMLElement>("workspace")} className="workspace" id="workspace">
      <nav ref={useElementRef<HTMLElement>("slide-pane")} className="slide-pane" id="slide-pane" aria-label="Slides">
        <ol ref={useElementRef<HTMLOListElement>("thumbs")} className="thumbs" id="thumbs" role="listbox" aria-label="Slides" tabIndex={0} />
      </nav>
      <div className="stage-col">
        <section ref={useElementRef<HTMLElement>("stage")} className="stage" id="stage" tabIndex={0} aria-label="Slide" aria-roledescription="slide">
          <div ref={useElementRef<HTMLDivElement>("slide-frame")} className="slide-frame" id="slide-frame" hidden>
            <img ref={useElementRef<HTMLImageElement>("slide-img")} className="slide-img" id="slide-img" alt="" draggable="false" />
          </div>
          <div ref={useElementRef<HTMLDivElement>("empty-state")} className="empty-state" id="empty-state">
            <div className="empty-card">
              <span className="empty-art" aria-hidden="true" />
              <h1 className="empty-title">Open a presentation</h1>
              <p className="empty-text">
                Choose a PowerPoint file, or drop one here. It is read in this browser and never uploaded.
              </p>
              <button ref={useElementRef<HTMLButtonElement>("open-button")} className="misty-slides-btn primary" id="open-button" type="button">Open a file…</button>
            </div>
          </div>
          <div ref={useElementRef<HTMLDivElement>("drop-veil")} className="drop-veil" id="drop-veil" hidden><span>Drop to open</span></div>
        </section>
        <section ref={useElementRef<HTMLElement>("notes-pane")} className="notes-pane" id="notes-pane" aria-label="Notes" hidden={!notesOpen}>
          <p ref={useElementRef<HTMLParagraphElement>("notes-text")} className="notes-text" id="notes-text">Speaker notes are not shown yet.</p>
        </section>
      </div>
    </main>
  );
}
