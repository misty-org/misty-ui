// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function OpModal() {
  return (
    <div ref={useElementRef<HTMLDivElement>("op-modal")} className="op-modal" id="op-modal" hidden>
      <div className="op-modal-box" role="dialog" aria-modal="true" aria-labelledby="op-modal-title">
        <button ref={useElementRef<HTMLButtonElement>("op-modal-x")} className="op-modal-x" id="op-modal-x" type="button" aria-label="Close" />
        <h2 ref={useElementRef<HTMLHeadingElement>("op-modal-title")} className="op-modal-title" id="op-modal-title" />
        <div ref={useElementRef<HTMLDivElement>("op-modal-body")} className="op-modal-body" id="op-modal-body" />
      </div>
    </div>
  );
}
