// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useElementRef } from "../src/scope";

export function FileInput() {
  return (
    <input ref={useElementRef<HTMLInputElement>("file-input")} type="file" id="file-input" className="sr-only" tabIndex={-1} aria-hidden="true" accept=".pptx,.pptm,.ppsx,.ppsm,.potx,.potm,application/vnd.openxmlformats-officedocument.presentationml.presentation" />
  );
}
