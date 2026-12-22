// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function SheetsNetNotice() {
  return (
    <div ref={useElementRef("misty-sheets-net-notice")} className="misty-sheets-modal misty-sheets-net-notice" id="misty-sheets-net-notice" hidden>
      <div className="misty-sheets-modal-box" role="alertdialog" aria-modal="true" aria-labelledby="misty-sheets-net-notice-title" aria-describedby="misty-sheets-net-notice-text">
        <button ref={useElementRef("misty-sheets-net-notice-x")} className="misty-sheets-modal-x" id="misty-sheets-net-notice-x" aria-label="Close">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><use href="#fi-dismiss" /></svg>
        </button>
        <h2 ref={useElementRef("misty-sheets-net-notice-title")} className="misty-sheets-modal-title" id="misty-sheets-net-notice-title">Misty Sheets Security Notice</h2>
        <div ref={useElementRef("misty-sheets-net-notice-body")} className="misty-sheets-modal-body" id="misty-sheets-net-notice-body" />
      </div>
    </div>
  );
}
