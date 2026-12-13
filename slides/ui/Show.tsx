// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function Show() {
  return (
    <div ref={useElementRef<HTMLDivElement>("show")} className="show" id="show" hidden tabIndex={0} aria-label="Slide show">
      <img ref={useElementRef<HTMLImageElement>("show-img")} className="show-img" id="show-img" alt="" draggable="false" />
      <img ref={useElementRef<HTMLImageElement>("show-fade")} className="show-fade" id="show-fade" alt="" draggable="false" hidden />
    </div>
  );
}
