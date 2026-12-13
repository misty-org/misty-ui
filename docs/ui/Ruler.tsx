// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback } from "react";
import { rulerHooks, rulerSlice, type RulerMarkerKey } from "../src/ruler";
import { useElementRef, useScope, useSlice } from "../src/scope";

const MARKERS: ReadonlyArray<readonly [RulerMarkerKey, string]> = [
  ["firstLine", "down"],
  ["left", "up"],
  ["right", "up"],
];

function nativePointerDown(run: (event: PointerEvent) => void) {
  return (element: HTMLElement | null) => {
    if (!element) return;
    element.addEventListener("pointerdown", run);
    return () => element.removeEventListener("pointerdown", run);
  };
}

/** The horizontal ruler (`ruler.ts`), rendered from `rulerSlice`: the strip `main.ts` sets above the page band.
 *  Its presses are native listeners on the parts themselves, as they were, so a marker's or tab's
 *  `stopPropagation` keeps the press from the page beneath it. */
export function Ruler() {
  const scope = useScope();
  const ruler = useElementRef<HTMLDivElement>("ruler");
  const track = useElementRef<HTMLDivElement>("rulerTrack");
  const view = useSlice(rulerSlice, (state) => state);
  const hooks = () => rulerHooks(scope).hooks;
  const contentRef = useCallback((element: HTMLElement | null) => nativePointerDown((event) => rulerHooks(scope).hooks?.contentDown(event))(element), [scope]);
  return (
    <div ref={ruler} className="ruler" hidden={view.hidden} data-withheld={view.withheld ?? undefined} style={view.width === null ? undefined : { width: `${view.width}px` }}>
      <div ref={track} className="ruler-track">
        {view.content ? (
          <>
            <div ref={contentRef} className="ruler-content" style={{ left: `${view.content.left}px`, width: `${view.content.width}px` }} />
            <button type="button" className="tab-corner" title={view.labels?.tabCorner} onClick={() => hooks()?.cycleCorner()}>
              {view.corner}
            </button>
            {view.minor.map((left, at) => (
              <div key={`minor-${at}`} className="ruler-tick minor" style={{ left: `${left}px` }} />
            ))}
            {view.major.map((left, at) => [
              <div key={`major-${at}`} className="ruler-tick major" style={{ left: `${left}px` }} />,
              at > 0 ? (
                <div key={`num-${at}`} className="ruler-num" style={{ left: `${view.numbers[at - 1]?.left ?? left}px` }}>
                  {view.numbers[at - 1]?.text}
                </div>
              ) : null,
            ])}
            {MARKERS.map(([key, cls]) => (
              <RulerMarker key={key} marker={key} cls={cls} left={view.markers?.[key]} dragging={view.dragging === key} title={view.labels?.[key]} />
            ))}
            {view.tabs.map((tab, at) => (
              <RulerTab key={`tab-${at}`} index={at} code={tab.code} left={tab.left} letter={tab.letter} title={view.labels?.tabGlyph} />
            ))}
          </>
        ) : null}
      </div>
    </div>
  );
}

function RulerMarker({ marker, cls, left, dragging, title }: { marker: RulerMarkerKey; cls: string; left: number | undefined; dragging: boolean; title: string | undefined }) {
  const scope = useScope();
  const ref = useCallback((element: HTMLElement | null) => nativePointerDown((event) => rulerHooks(scope).hooks?.markerDown(marker, event))(element), [scope, marker]);
  return (
    <div
      ref={ref}
      className={`ruler-marker ${cls}${dragging ? " dragging" : ""}`}
      data-marker={marker}
      title={title}
      style={left === undefined ? undefined : { left: `${left}px` }}
    />
  );
}

function RulerTab({ index, code, left, letter, title }: { index: number; code: number; left: number; letter: string; title: string | undefined }) {
  const scope = useScope();
  const ref = useCallback((element: HTMLElement | null) => nativePointerDown((event) => rulerHooks(scope).hooks?.tabDown(index, event))(element), [scope, index]);
  return (
    <div ref={ref} className={`tab-glyph tab-${code}`} title={title} style={{ left: `${left}px` }}>
      {letter}
    </div>
  );
}
