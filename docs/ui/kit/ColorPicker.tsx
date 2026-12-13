// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useRef, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { fontColorHooks, fontColorSlice, type ColorMenuKey, type SwatchView } from "../../src/editor_font_color";
import { radioIndex } from "../../src/radio_group";
import { useElementRef, useScope, useSlice } from "../../src/scope";

/** One swatch cell, as `picker_chrome.ts`'s `makeSwatchCell` built it. White on white is invisible, so a white cell
 *  carries its own border (`is-light`). */
function SwatchCell({ kind, swatch, onPick }: { kind: "text" | "highlight"; swatch: SwatchView; onPick: () => void }) {
  const data = kind === "text" ? { "data-color": swatch.value } : { "data-highlight": swatch.value };
  return (
    <button
      type="button"
      className={`swatch-cell${swatch.active ? " is-active" : ""}${swatch.color.toLowerCase() === "#ffffff" ? " is-light" : ""}`}
      style={{ "--sw": swatch.color } as CSSProperties}
      title={swatch.label}
      aria-label={swatch.label}
      {...data}
      onClick={onPick}
    />
  );
}

/** A grid of swatch cells, grouped so a screen reader announces them as one set. */
function SwatchGrid({ kind, swatches, onPick }: { kind: "text" | "highlight"; swatches: readonly SwatchView[]; onPick: (value: string) => void }) {
  return (
    <div className="swatch-grid" role="group">
      {swatches.map((swatch) => (
        <SwatchCell key={swatch.value} kind={kind} swatch={swatch} onPick={() => onPick(swatch.value)} />
      ))}
    </div>
  );
}

/** A colour picker menu's rows (`picker_chrome.ts`'s `renderColorMenu`), from `fontColorSlice.menus[menu]`: the reset
 *  row, the standard swatches, the recently used row and, for text, More colors. The menu element is the caller's. */
export function ColorMenuRows({ menu }: { menu: ColorMenuKey }) {
  const scope = useScope();
  const view = useSlice(fontColorSlice, (state) => state.menus[menu]);
  if (!view) return null;
  const hooks = fontColorHooks(scope);
  const isText = view.kind === "text";
  const pick = (value: string) => (isText ? hooks.pickText(menu, value, false) : hooks.pickHighlight(menu, value));
  return (
    <>
      {isText ? (
        <button type="button" className="color-row-action" data-auto="1" onClick={() => hooks.pickText(menu, null, false)}>
          <span className="color-chip" style={{ "--sw": "#000000" } as CSSProperties} />
          <span>{view.labels.reset}</span>
        </button>
      ) : (
        <button type="button" className="color-row-action" data-highlight="none" onClick={() => hooks.pickHighlight(menu, "none")}>
          <span className="color-chip color-chip-none" />
          <span>{view.labels.reset}</span>
        </button>
      )}
      <div className="menu-heading">{view.labels.heading}</div>
      <SwatchGrid kind={view.kind} swatches={view.swatches} onPick={pick} />
      {view.recents.length ? (
        <>
          <div className="menu-heading">{view.labels.recent}</div>
          <SwatchGrid kind={view.kind} swatches={view.recents} onPick={pick} />
        </>
      ) : null}
      {isText ? (
        <button type="button" className="color-row-action color-more" data-more="1" onClick={() => hooks.pickText(menu, null, true)}>
          <span className="ms" aria-hidden="true">
            colorize
          </span>
          <span>{view.labels.more}</span>
        </button>
      ) : null}
    </>
  );
}

/** The underline menu's rows, from `fontColorSlice.underline`: the style radio group (each row drawn in the style it
 *  applies), Automatic, the colour swatches, the recent row and More colors. The menu element is the caller's. */
export function UnderlineMenuRows() {
  const scope = useScope();
  const view = useSlice(fontColorSlice, (state) => state.underline);
  const options = useRef(new Map<string, HTMLButtonElement>());
  if (!view) return null;
  const hooks = fontColorHooks(scope);
  const tabStop = view.styles.some((option) => option.style === view.current) ? view.current : (view.styles[0]?.style ?? null);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const at = view.styles.findIndex((option) => options.current.get(option.style) === event.target);
    const next = radioIndex(event.key, at, view.styles.length);
    if (next === null) return;
    // In a radio group the arrows both move focus and change the selection, so
    // arrowing to an option chooses it — no second keypress, which is what
    // makes the group operable at all.
    event.preventDefault();
    const style = view.styles[next].style;
    options.current.get(style)?.focus();
    hooks.underlineStyle(style, false);
  };
  const onPress = (event: MouseEvent<HTMLButtonElement>, style: string) => {
    // Matching `onButton`: a segmented control must not take the caret's
    // selection away from the document the way a plain button press would.
    event.preventDefault();
    hooks.underlineStyle(style, true);
  };
  return (
    <>
      <div className="menu-heading">{view.labels.style}</div>
      <div role="radiogroup" aria-label={view.labels.style} onKeyDown={onKeyDown}>
        {view.styles.map((option) => (
          <button
            key={option.style}
            ref={(element) => {
              if (element) options.current.set(option.style, element);
              else options.current.delete(option.style);
            }}
            type="button"
            className="color-row-action underline-style-option"
            data-underline-style={option.style}
            role="radio"
            aria-checked={option.style === view.current}
            tabIndex={option.style === tabStop ? 0 : -1}
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => onPress(event, option.style)}
          >
            <span className={`underline-style-preview underline-style-${option.style}`}>{option.preview}</span>
            {option.label}
          </button>
        ))}
      </div>
      <div className="menu-heading">{view.labels.color}</div>
      <button type="button" className={`color-row-action${view.automatic ? " is-active" : ""}`} data-underline-auto="1" onClick={() => hooks.underlineColor("")}>
        <span className="color-chip" style={{ "--sw": "#000000" } as CSSProperties} />
        <span>{view.labels.automatic}</span>
      </button>
      <SwatchGrid kind="text" swatches={view.swatches} onPick={(value) => hooks.underlineColor(value)} />
      {view.recents.length ? (
        <>
          <div className="menu-heading">{view.labels.recent}</div>
          <SwatchGrid kind="text" swatches={view.recents} onPick={(value) => hooks.underlineColor(value)} />
        </>
      ) : null}
      <button type="button" className="color-row-action color-more" data-underline-more="1" onClick={() => hooks.underlineMore()}>
        <span className="ms" aria-hidden="true">
          colorize
        </span>
        <span>{view.labels.more}</span>
      </button>
    </>
  );
}

/** The colour bar under a split colour button's apply half (the ribbon's and the selection toolbar's "A" and
 *  highlighter), from `fontColorSlice`: the last text colour, or the highlight's colour, transparent and `is-none`
 *  for none. */
export function ColorApplyBar({ id, kind }: { id: string; kind: "text" | "highlight" }) {
  const ref = useElementRef<HTMLSpanElement>(id);
  const textBar = useSlice(fontColorSlice, (state) => state.textBar);
  const highlightBar = useSlice(fontColorSlice, (state) => state.highlightBar);
  if (kind === "text") {
    return <span ref={ref} id={id} className="color-apply-bar" aria-hidden="true" style={textBar === null ? undefined : { background: textBar }} />;
  }
  return (
    <span
      ref={ref}
      id={id}
      className={`color-apply-bar${highlightBar === null ? " is-none" : ""}`}
      aria-hidden="true"
      style={highlightBar === undefined ? undefined : { background: highlightBar || "transparent" }}
    />
  );
}
