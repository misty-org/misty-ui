// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { viewTextHooks } from "../src/editor_view_text";
import { useElementRef, useScope } from "../src/scope";

/** `editor.html` line 1910: the file Insert ▸ Text from file reads (`editor_view_text.ts`). */
export function InsertFromFileInput() {
  const scope = useScope();
  const ref = useElementRef<HTMLInputElement>("insertFromFileInput");
  return (
    <input ref={ref} id="insertFromFileInput" type="file" accept=".docx,.odt,.rtf,.txt,.md,.markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.oasis.opendocument.text,application/rtf,text/plain,text/markdown" hidden onChange={(event) => viewTextHooks(scope).insertFileChosen(event.currentTarget)} />
  );
}
