// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function SlidesModal() {
  return (
    <div ref={useElementRef<HTMLDivElement>("misty-slides-modal")} className="misty-slides-modal" id="misty-slides-modal" hidden>
      <div className="misty-slides-modal-box" role="dialog" aria-modal="true" aria-labelledby="misty-slides-modal-title">
        <button ref={useElementRef<HTMLButtonElement>("misty-slides-modal-x")} className="misty-slides-modal-x" id="misty-slides-modal-x" type="button" aria-label="Close" />
        <h2 ref={useElementRef<HTMLHeadingElement>("misty-slides-modal-title")} className="misty-slides-modal-title" id="misty-slides-modal-title" />
        <div ref={useElementRef<HTMLDivElement>("misty-slides-modal-body")} className="misty-slides-modal-body" id="misty-slides-modal-body" />
      </div>
    </div>
  );
}
