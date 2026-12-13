// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import type { KeyboardEvent } from "react";
import { runCommand } from "../src/control_state";
import { useT } from "../src/localize";
import { useScope, useSlice } from "../src/scope";
import { wordCountSlice } from "../src/word_count";
import { footerCountsSlice } from "../src/footer_wiring";

/** The status bar's counts (`editor.html` line 5017), whose words cell and visibility come from `wordCountSlice`,
 *  and whose characters and paragraphs cells come from `footerCountsSlice` (`footer_wiring.ts`). */
export function WordCountStatus() {
  const { t } = useT();
  const scope = useScope();
  const shown = useSlice(wordCountSlice, (state) => state.shown);
  const title = useSlice(wordCountSlice, (state) => state.title);
  const words = useSlice(wordCountSlice, (state) => state.words);
  const characters = useSlice(footerCountsSlice, (state) => state.characters);
  const charactersTitle = useSlice(footerCountsSlice, (state) => state.charactersTitle);
  const paragraphs = useSlice(footerCountsSlice, (state) => state.paragraphs);
  // The counts open the dialog, as Word's status bar does. A span made a real
  // button for the keyboard and a screen reader: role, a tab stop, Enter and
  // Space — the same reach a click has.
  const onKeyDown = (e: KeyboardEvent<HTMLSpanElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    runCommand("tools.wordCount", e.currentTarget, e.nativeEvent, scope);
  };
  return (
    <span
      className="stats"
      id="stats"
      role="button"
      tabIndex={0}
      aria-haspopup="dialog"
      hidden={!shown}
      title={title ?? undefined}
      onClick={(e) => runCommand("tools.wordCount", e.currentTarget, e.nativeEvent, scope)}
      onKeyDown={onKeyDown}
    >
      <span id="statWords" data-status-priority="1">
        {words ?? t("stats.0Words")}
      </span>
      {" "}
      <span id="statChars" data-status-priority="2" title={charactersTitle ?? undefined}>
        {characters ?? t("stats.0Characters")}
      </span>
      {" "}
      <span id="statParas" data-status-priority="3">
        {paragraphs ?? t("stats.0Paragraphs")}
      </span>
    </span>
  );
}
