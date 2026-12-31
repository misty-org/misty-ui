// SPDX-License-Identifier: Apache-2.0

import { OfficeStatusBar } from "../../office-chrome";
import { docsUiSlice, setDocsUi } from "../src/docsUiStore";
import { useEd, useScope, useSlice } from "../src/scope";
import { wordCountSlice } from "../src/wordCount";

export function DocsStatusBar() {
  const ed = useEd();
  const scope = useScope();
  const ui = useSlice(docsUiSlice, (s) => s);
  const wc = useSlice(wordCountSlice, (s) => s);

  const wordText = wc.shown && wc.words ? wc.words : ui.wordCountText;

  return (
    <OfficeStatusBar
      left={
        <div className="flex items-center gap-3">
          {ui.pageLabel ? <span>{ui.pageLabel}</span> : null}
          {wordText ? (
            <button
              type="button"
              title={wc.title ?? "Word count"}
              onClick={() => setDocsUi({ modal: { kind: "wordCount" } }, scope)}
              className="rounded px-1.5 py-0.5 text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
            >
              {wordText}
            </button>
          ) : null}
          {ui.langLabel ? (
            <button
              type="button"
              title="Set text language"
              onClick={() => setDocsUi({ modal: { kind: "textLanguage" } }, scope)}
              className="rounded px-1.5 py-0.5 text-[var(--misty-theme-text-muted)] hover:bg-[var(--misty-theme-hover)] hover:text-[var(--misty-theme-text)]"
            >
              {ui.langLabel}
            </button>
          ) : null}
          {ui.compatChip ? (
            <button
              type="button"
              title={ui.compatChip.title}
              onClick={() => setDocsUi({ modal: { kind: "compatFindings" } }, scope)}
              className="rounded border border-[var(--misty-theme-border)] px-1.5 py-0.5 text-[11px] text-[var(--misty-theme-text)] hover:bg-[var(--misty-theme-hover)]"
            >
              {ui.compatChip.text}
            </button>
          ) : null}
        </div>
      }
      center={
        ui.statusText ? (
          <span
            className={
              ui.statusKind === "error"
                ? "text-[var(--misty-theme-danger)]"
                : "text-[var(--misty-theme-text-muted)]"
            }
          >
            {ui.statusText}
          </span>
        ) : null
      }
      zoom={{
        percent: Math.round(ui.zoomPct || 100),
        min: 25,
        max: 400,
        onChange: (pct) => ed?.setZoom?.(pct / 100),
        onReset: () => ed?.setZoom?.(1),
      }}
    />
  );
}
