// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function SheetsModal() {
  return (
    <div ref={useElementRef("misty-sheets-modal")} className="misty-sheets-modal" id="misty-sheets-modal" hidden>
      <div className="misty-sheets-modal-box" role="dialog" aria-modal="true" aria-labelledby="misty-sheets-modal-title">
        <button ref={useElementRef("misty-sheets-modal-x")} className="misty-sheets-modal-x" id="misty-sheets-modal-x" aria-label="Close">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><use href="#fi-dismiss" /></svg>
        </button>
        <h2 ref={useElementRef("misty-sheets-modal-title")} className="misty-sheets-modal-title" id="misty-sheets-modal-title" />
        <div ref={useElementRef("misty-sheets-modal-body")} className="misty-sheets-modal-body" id="misty-sheets-modal-body" />
      </div>
    </div>
  );
}
