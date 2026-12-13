// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function Menubar() {
  return (
    <div ref={useElementRef("menubar")} className="menubar" id="menubar" role="menubar" aria-label="Application menu">
      <button ref={useElementRef("menu-more")} id="menu-more" className="menu-top menu-more" type="button" hidden title="More menus" aria-label="More menus" aria-haspopup="true" aria-expanded="false">⋯</button>
      <div ref={useElementRef("menu-more-drop")} id="menu-more-drop" className="menu-drop popmenu" role="menu" hidden />
      <div ref={useElementRef("presence")} className="presence" id="presence" hidden>
        <button ref={useElementRef("presence-btn")} id="presence-btn" className="presence-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="presence-menu" aria-label="Collaborators">
          <span ref={useElementRef("presence-faces")} className="presence-faces" id="presence-faces" aria-hidden="true" />
          <span ref={useElementRef("presence-label")} className="presence-label" id="presence-label">Only you</span>
        </button>
        <div ref={useElementRef("presence-menu")} id="presence-menu" className="popmenu presence-menu" role="menu" aria-label="Collaborators" hidden />
      </div>
      <button ref={useElementRef("hdr-collapse")} id="hdr-collapse" className="menu-collapse" type="button" title="Hide the page header" aria-label="Hide the page header" aria-expanded="true">
        <svg viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="mc-caret"><path d="M1.5 5.5L6 1.5l4.5 4" /></svg>
      </button>
    </div>
  );
}
