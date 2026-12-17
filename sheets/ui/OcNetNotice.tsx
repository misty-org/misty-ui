// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function OcNetNotice() {
  return (
    <div ref={useElementRef("oc-net-notice")} className="oc-modal oc-net-notice" id="oc-net-notice" hidden>
      <div className="oc-modal-box" role="alertdialog" aria-modal="true" aria-labelledby="oc-net-notice-title" aria-describedby="oc-net-notice-text">
        <button ref={useElementRef("oc-net-notice-x")} className="oc-modal-x" id="oc-net-notice-x" aria-label="Close">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><use href="#fi-dismiss" /></svg>
        </button>
        <h2 ref={useElementRef("oc-net-notice-title")} className="oc-modal-title" id="oc-net-notice-title">Misty Sheets Security Notice</h2>
        <div ref={useElementRef("oc-net-notice-body")} className="oc-modal-body" id="oc-net-notice-body" />
      </div>
    </div>
  );
}
