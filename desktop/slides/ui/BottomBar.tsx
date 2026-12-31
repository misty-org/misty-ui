// SPDX-License-Identifier: Apache-2.0

import { BookOpen, Grid2X2, LayoutTemplate, MessageSquare, Play, StickyNote } from "lucide-react";
import { IconButton } from "../../src/controls/IconButton";
import { OfficeStatusBar } from "../../office-chrome";
import { chromeSlice } from "../src/scope";
import { slidesUiSlice } from "../src/slidesUiStore";
import { command, run } from "../src/commands";
import * as slides from "../src/editor.slides";
import { reportDialog } from "../src/editor.dialogs";
import { state } from "../src/editor.core";

export function BottomBar() {
  const slideIndicator = chromeSlice.use((s) => s.slideIndicator);
  const statusText = chromeSlice.use((s) => s.statusText);
  const zoomPct = chromeSlice.use((s) => s.zoomPct);
  const notesOpen = chromeSlice.use((s) => s.notesOpen);
  const hasDeck = chromeSlice.use((s) => s.hasDeck);
  const reportCount = slidesUiSlice.use((s) => s.reportCount);
  const syncTick = slidesUiSlice.use((s) => s.syncTick);
  void syncTick;

  const isNormal = command("view.normal")?.checked?.() ?? false;
  const isSorter = command("view.slide-sorter")?.checked?.() ?? false;
  const isReading = command("view.reading")?.checked?.() ?? false;
  const commentsOpen = command("review.show-comments")?.checked?.() ?? false;

  return (
    <OfficeStatusBar
      left={
        <>
          {slideIndicator ? <span className="font-medium text-cream">{slideIndicator}</span> : null}
          <span className="truncate max-w-[300px]">{statusText || "Loading the engine…"}</span>
          {reportCount > 0 ? (
            <button
              type="button"
              onClick={() => { void reportDialog(state.current); }}
              className="underline text-cream hover:text-cream-bright"
            >
              {reportCount === 1 ? "1 feature not drawn" : `${reportCount} features not drawn`}
            </button>
          ) : null}
        </>
      }
      right={
        <>
          <button
            type="button"
            disabled={!hasDeck}
            aria-pressed={notesOpen}
            onClick={() => run("view.notes")}
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-micro transition-colors ${
              notesOpen ? "bg-white/[0.1] text-cream font-medium" : "text-cream-muted hover:text-cream hover:bg-white/[0.06]"
            } disabled:opacity-40`}
          >
            <StickyNote size={12} strokeWidth={1.75} />
            <span>Notes</span>
          </button>
          <button
            type="button"
            disabled={!hasDeck}
            aria-pressed={commentsOpen}
            onClick={() => run("review.show-comments")}
            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-micro transition-colors ${
              commentsOpen ? "bg-white/[0.1] text-cream font-medium" : "text-cream-muted hover:text-cream hover:bg-white/[0.06]"
            } disabled:opacity-40`}
          >
            <MessageSquare size={12} strokeWidth={1.75} />
            <span>Comments</span>
          </button>
          <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-border" />
          <div role="group" aria-label="Views" className="flex items-center gap-0.5">
            <IconButton size="sm" label="Normal" variant={isNormal ? "soft" : "quiet"} aria-pressed={isNormal} disabled={!hasDeck} onClick={() => run("view.normal")}>
              <LayoutTemplate size={13} strokeWidth={1.75} />
            </IconButton>
            <IconButton size="sm" label="Slide Sorter" variant={isSorter ? "soft" : "quiet"} aria-pressed={isSorter} disabled={!hasDeck} onClick={() => run("view.slide-sorter")}>
              <Grid2X2 size={13} strokeWidth={1.75} />
            </IconButton>
            <IconButton size="sm" label="Reading View" variant={isReading ? "soft" : "quiet"} aria-pressed={isReading} disabled={!hasDeck} onClick={() => run("view.reading")}>
              <BookOpen size={13} strokeWidth={1.75} />
            </IconButton>
            <IconButton size="sm" label="Slide Show" disabled={!hasDeck} onClick={() => run("slideshow.from-current")}>
              <Play size={13} strokeWidth={1.75} />
            </IconButton>
          </div>
        </>
      }
      zoom={
        hasDeck
          ? {
              percent: zoomPct,
              min: 25,
              max: 300,
              onChange: (pct) => slides.setZoom(pct),
              onReset: () => slides.setZoom("fit"),
            }
          : undefined
      }
    />
  );
}
