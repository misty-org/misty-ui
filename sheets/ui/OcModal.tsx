// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function OcModal() {
  return (
    <div ref={useElementRef("oc-modal")} className="oc-modal" id="oc-modal" hidden>
      <div className="oc-modal-box" role="dialog" aria-modal="true" aria-labelledby="oc-modal-title">
        <button ref={useElementRef("oc-modal-x")} className="oc-modal-x" id="oc-modal-x" aria-label="Close">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><use href="#fi-dismiss" /></svg>
        </button>
        <h2 ref={useElementRef("oc-modal-title")} className="oc-modal-title" id="oc-modal-title" />
        <div ref={useElementRef("oc-modal-body")} className="oc-modal-body" id="oc-modal-body" />
      </div>
    </div>
  );
}
