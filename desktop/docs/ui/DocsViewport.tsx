// SPDX-License-Identifier: Apache-2.0

import { useCallback, useState } from "react";
import {
  FileStack,
  GitCompareArrows,
  History,
  ListTree,
  MessageSquare,
  Search,
  Settings,
} from "lucide-react";
import { Button } from "../../src";
import { docsUiSlice, toggleDocsPanel, type DocsPanelId } from "../src/docsUiStore";
import { engineBootHooks, engineBootSlice } from "../src/engineBoot";
import { useEd, useScope, useSlice } from "../src/scope";
import { DocsSidePanels } from "./DocsSidePanels";

const RAIL_ITEMS: ReadonlyArray<{ id: DocsPanelId; label: string; Icon: typeof ListTree }> = [
  { id: "outline", label: "Outline", Icon: ListTree },
  { id: "pages", label: "Pages", Icon: FileStack },
  { id: "review", label: "Comments & Revisions", Icon: MessageSquare },
  { id: "versions", label: "Version History", Icon: History },
  { id: "compare", label: "Compare", Icon: GitCompareArrows },
  { id: "find", label: "Find & Replace", Icon: Search },
  { id: "settings", label: "Settings", Icon: Settings },
];

export function DocsViewport() {
  const ed = useEd();
  const scope = useScope();
  const activePanel = useSlice(docsUiSlice, (s) => s.activePanel);
  const boot = useSlice(engineBootSlice, (s) => s);
  const [dragOver, setDragOver] = useState(false);

  const workareaRef = useCallback(
    (el: HTMLDivElement | null) => {
      scope.surface.workarea = el;
    },
    [scope],
  );
  const viewportRef = useCallback(
    (el: HTMLElement | null) => {
      scope.surface.viewport = el;
    },
    [scope],
  );
  const pagesRef = useCallback(
    (el: HTMLDivElement | null) => {
      scope.surface.pages = el;
    },
    [scope],
  );
  const rulerRef = useCallback(
    (el: HTMLDivElement | null) => {
      scope.surface.ruler = el;
    },
    [scope],
  );
  const rulerTrackRef = useCallback(
    (el: HTMLDivElement | null) => {
      scope.surface.rulerTrack = el;
    },
    [scope],
  );
  const runningMarkerRef = useCallback(
    (el: HTMLDivElement | null) => {
      scope.surface.runningMarker = el;
    },
    [scope],
  );
  const a11yRef = useCallback(
    (el: HTMLDivElement | null) => {
      scope.surface.a11yDocument = el;
    },
    [scope],
  );

  return (
    <div ref={workareaRef} className="workarea relative flex min-h-0 flex-1 overflow-hidden">
      {/* Compact navigation rail */}
      <aside
        aria-label="Document panels"
        className="flex w-10 shrink-0 flex-col items-center gap-1 border-r border-[var(--misty-theme-border)] bg-[var(--misty-theme-sidebar)] py-2"
      >
        {RAIL_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activePanel === id;
          return (
            <button
              key={id}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={isActive}
              onClick={() => toggleDocsPanel(id, scope)}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors ${
                isActive
                  ? "bg-[var(--misty-theme-active)] text-[var(--misty-theme-text-bright)]"
                  : "text-[var(--misty-theme-text-muted)] hover:bg-[var(--misty-theme-hover)] hover:text-[var(--misty-theme-text)]"
              }`}
            >
              <Icon size={15} strokeWidth={1.75} />
            </button>
          );
        })}
      </aside>

      {/* Main paged document viewport */}
      <main
        ref={viewportRef}
        className="viewport relative flex min-w-0 flex-1 flex-col overflow-auto bg-[var(--misty-theme-bg)]"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer?.files?.[0];
          if (file && ed?.openFileObject) {
            void ed.openFileObject(file);
          } else if (file && ed?.openBytes) {
            void file.arrayBuffer().then((buf) => ed.openBytes(new Uint8Array(buf), file.name));
          }
        }}
      >
        {/* Horizontal ruler (imperative canvas/tick track) */}
        <div
          ref={rulerRef}
          className="ruler sticky top-0 z-10 hidden h-6 shrink-0 border-b border-[var(--misty-theme-border)] bg-[var(--misty-theme-sidebar)]"
          aria-hidden="true"
        >
          <div ref={rulerTrackRef} className="ruler-track relative mx-auto h-full" />
        </div>

        {/* Running header/footer marker */}
        <div
          ref={runningMarkerRef}
          className="running-marker pointer-events-none hidden text-[11px] font-medium text-[var(--misty-theme-text-muted)]"
        />

        {/* Boot splash while WASM engine loads */}
        {!boot.live && !boot.splashHidden && !boot.failureShown ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-[var(--misty-theme-text-muted)]">
            <div className="text-[13px] font-medium text-[var(--misty-theme-text)]">
              Loading document engine…
            </div>
            <div className="h-1.5 w-48 overflow-hidden rounded-full bg-[var(--misty-theme-hover)]">
              <div
                className="h-full bg-[var(--misty-theme-text-muted)] transition-all"
                style={{
                  width:
                    boot.progress === "determinate" && boot.fraction != null
                      ? `${Math.round(boot.fraction * 100)}%`
                      : "40%",
                }}
              />
            </div>
            {boot.percent ? <div className="text-[11px]">{boot.percent}</div> : null}
          </div>
        ) : null}

        {/* Boot failure card */}
        {boot.failureShown ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8">
            <div className="max-w-sm rounded-[8px] border border-[var(--misty-theme-border-strong)] bg-[var(--misty-theme-card)] p-4 text-[12px] text-[var(--misty-theme-text)] shadow-sm">
              <div className="mb-1.5 text-[13px] font-semibold text-[var(--misty-theme-text-bright)]">
                Could not load document engine
              </div>
              {boot.failureDetail ? (
                <pre className="mb-3 max-h-24 overflow-auto rounded bg-[var(--misty-theme-bg)] p-2 text-[11px] text-[var(--misty-theme-text-muted)]">
                  {boot.failureDetail}
                </pre>
              ) : null}
              <Button size="sm" variant="primary" onClick={() => engineBootHooks(scope).retry?.()}>
                Try again
              </Button>
            </div>
          </div>
        ) : null}

        {/* Document pages surface (imperative WASM canvas pages) */}
        <div
          ref={pagesRef}
          className="pages relative mx-auto flex flex-col items-center gap-6 px-6 py-6 outline-none"
          tabIndex={0}
          role="textbox"
          aria-multiline="true"
          aria-label="Document surface"
        />

        {/* Visually hidden accessibility mirror */}
        <div ref={a11yRef} className="sr-only" aria-live="polite" />

        {/* File drop overlay */}
        {dragOver ? (
          <div className="pointer-events-none absolute inset-3 z-30 flex items-center justify-center rounded-[10px] border-2 border-dashed border-[var(--misty-theme-border-strong)] bg-[var(--misty-theme-bg)]/90 text-[13px] font-medium text-[var(--misty-theme-text-bright)]">
            Drop document to open
          </div>
        ) : null}
      </main>

      {/* Right inspector / utility side panel */}
      <DocsSidePanels />
    </div>
  );
}
