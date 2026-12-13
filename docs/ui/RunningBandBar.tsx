// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { headerFooterHooks, runningBandSlice } from "../src/editor_header_footer";
import { useT } from "../src/localize";
import { usePopoverTrigger } from "../src/popover_manager";
import { useElementRef, useScope, useSlice } from "../src/scope";

// The bar sits inside the sheet, whose pointer handlers would otherwise read
// a press on a control as a click in the page and move the caret or leave
// the band.
function holdPagePresses(element: HTMLDivElement | null): (() => void) | undefined {
  if (!element) return undefined;
  const stop = (event: Event) => {
    event.stopPropagation();
    if (event.type === "mousedown" && (event.target as Element | null)?.closest?.("button")) event.preventDefault();
  };
  for (const type of ["pointerdown", "mousedown", "dblclick"]) element.addEventListener(type, stop);
  return () => {
    for (const type of ["pointerdown", "mousedown", "dblclick"]) element.removeEventListener(type, stop);
  };
}

/** A toolbar is one Tab stop; the arrows move inside it (WAI-ARIA toolbar). */
function moveInBar(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const items = [...event.currentTarget.querySelectorAll<HTMLInputElement | HTMLButtonElement>("input, button")].filter((item) => !item.disabled);
  const at = items.indexOf(document.activeElement as HTMLInputElement | HTMLButtonElement);
  if (at < 0) return;
  event.preventDefault();
  const step = event.key === "ArrowRight" ? 1 : -1;
  items[(at + step + items.length) % items.length].focus();
}

/** The marker over a margin band, on the page the pointer is over (`editor_header_footer.ts`). */
function RunningMarker() {
  const scope = useScope();
  const marker = useSlice(runningBandSlice, (state) => state.marker);
  const shown = useSlice(runningBandSlice, (state) => state.markerShown);
  const ref = useElementRef<HTMLButtonElement>("runningMarker");
  if (!marker) return null;
  return createPortal(
    <button
      ref={ref}
      type="button"
      className="running-marker"
      title={marker.name}
      aria-label={marker.name}
      // Page-local, inside the sheet: positioned against the page's own wrap (which
      // the overlays already use as their containing block) rather than against the
      // scroller, where the offsets put it above the paper entirely.
      style={{ left: "10px", top: marker.band === "header" ? "10px" : "auto", bottom: marker.band === "footer" ? "10px" : "auto" }}
      hidden={!shown}
      onClick={(event) => {
        event.preventDefault();
        headerFooterHooks(scope).marker();
      }}
    >
      {marker.text}
    </button>,
    marker.host,
  );
}

/** The open band's boundary, label and veil on every materialised page. */
function RunningBandPaints() {
  const bands = useSlice(runningBandSlice, (state) => state.bands);
  return (
    <>
      {bands.map((paint, at) =>
        createPortal(
          <>
            <div
              className={`running-band${paint.footer ? " is-footer" : ""}`}
              style={paint.footer ? { bottom: "0px", height: `${paint.height}px` } : { top: "0px", height: `${paint.height}px` }}
            >
              <span className="running-band-label">{paint.label}</span>
            </div>
            <div className="running-veil" style={{ top: `${paint.veilTop}px`, bottom: `${paint.veilBottom}px` }} />
          </>,
          paint.host,
          `band-${at}`,
        ),
      )}
    </>
  );
}

/** `editor.html` line 2728: the open header's or footer's own bar, drawn on the open page's sheet, with the marker
 *  and the bands' paint (`runningBandSlice`, `editor_header_footer.ts`). */
export function RunningBandBar() {
  const { t } = useT();
  const scope = useScope();
  const bar = useSlice(runningBandSlice, (state) => state.bar);
  const options = usePopoverTrigger("runningBand");
  const hold = useCallback((element: HTMLDivElement | null) => holdPagePresses(element), []);
  const link = bar.link;
  const content = (
    <div
      ref={hold}
      id="runningBandBar"
      className={`running-band-bar${bar.footer ? " is-footer" : ""}`}
      role="toolbar"
      aria-label={t("runningBand.toolbar.label")}
      style={bar.host ? { top: bar.top, bottom: bar.bottom } : undefined}
      hidden={!bar.shown}
      onKeyDown={moveInBar}
    >
      <label id="runningBandLinkWrap" className="running-band-check" title={link ? link.title : t("runningBand.linkHeaderTitle")}>
        <input
          id="runningBandLink"
          type="checkbox"
          checked={link?.checked ?? false}
          disabled={link?.disabled ?? false}
          onChange={(event) => headerFooterHooks(scope).link(event.currentTarget.checked)}
        />
        <span>{t("runningBand.linkToPrevious")}</span>
      </label>
      <label className="running-band-check">
        <input id="runningBandFirstPage" type="checkbox" checked={bar.firstPage} onChange={() => headerFooterHooks(scope).firstPage()} />
        <span>{t("runningBand.differentFirstPage")}</span>
      </label>
      <button id="runningBandOptionsBtn" type="button" className="running-band-button" aria-haspopup="menu" aria-controls="runningBandMenu" {...options}>
        {t("runningBand.options")}
      </button>
      <button
        id="runningBandCloseBtn"
        type="button"
        className="running-band-button running-band-close"
        title={t("runningBand.close.title")}
        aria-label={t("runningBand.close.label")}
        onClick={(event) => {
          event.preventDefault();
          headerFooterHooks(scope).close();
        }}
      >
        <span className="ms" aria-hidden="true">
          close
        </span>
      </button>
    </div>
  );
  return (
    <>
      {bar.host ? createPortal(content, bar.host) : content}
      <RunningMarker />
      <RunningBandPaints />
    </>
  );
}
