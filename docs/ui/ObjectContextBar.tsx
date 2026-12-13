// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { useElementRef, useScope, useSlice } from "../src/scope";
import { objectBarSlice, objectBarSlot, pickObjectBarWrap, pressObjectBarAction, type ObjectBarSlotName } from "../src/object_bar";

/** A press on a bar control must not deselect the object: the canvas pointerdown deselect is what every control
 *  on this bar has to dodge. */
const keepSelection = (event: ReactPointerEvent<HTMLButtonElement>) => event.preventDefault();

/** Where one of the caller's own buttons (Position, Arrange, Rotate, Fill, Outline) sits in the bar's actions:
 *  those buttons keep their popovers registered across the bar's re-renders, so the bar places them rather than
 *  drawing its own. */
function ObjectBarSlot({ name }: { name: ObjectBarSlotName }) {
  const scope = useScope();
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const button = objectBarSlot(scope, name);
    if (button && ref.current && button.parentNode !== ref.current) ref.current.append(button);
  });
  return <span ref={ref} style={{ display: "contents" }} />;
}

/** The toolbar beside a selected image, shape, text box or chart (`object_bar.ts`), from `objectBarSlice`. Its
 *  `hidden`, place and roving tab stop are the module's placement, written to the element it measures. */
export function ObjectContextBar() {
  const scope = useScope();
  const ref = useElementRef<HTMLDivElement>("objectBar");
  const label = useSlice(objectBarSlice, (state) => state.label);
  const kind = useSlice(objectBarSlice, (state) => state.kind);
  const hint = useSlice(objectBarSlice, (state) => state.hint);
  const wrapLabel = useSlice(objectBarSlice, (state) => state.wrapLabel);
  const wrap = useSlice(objectBarSlice, (state) => state.wrap);
  const actions = useSlice(objectBarSlice, (state) => state.actions);
  const lead = hint !== null || wrap !== null;
  return (
    <div ref={ref} className="object-context-bar" hidden aria-label={label ?? undefined} data-object-kind={kind ?? undefined}>
      {hint !== null ? (
        <small>{hint}</small>
      ) : wrap ? (
        <div className="object-wrap-menu" role="group" aria-label={wrapLabel}>
          {wrap.map((choice) => (
            <button
              key={choice.value}
              type="button"
              className="object-wrap-btn"
              data-wrap={choice.value}
              title={choice.name}
              aria-label={choice.name}
              aria-pressed={choice.pressed}
              aria-disabled={choice.disabled ? "true" : undefined}
              onPointerDown={keepSelection}
              onClick={() => pickObjectBarWrap(scope, choice)}
            >
              <span className="ms" aria-hidden="true">{choice.icon}</span>
            </button>
          ))}
        </div>
      ) : null}
      {actions.length > 0 && lead ? <span className="object-bar-divider" aria-hidden="true" /> : null}
      {actions.length > 0 ? (
        <div className="object-bar-actions">
          {actions.map((action) =>
            action.kind === "slot" ? (
              <ObjectBarSlot key={action.slot} name={action.slot} />
            ) : (
              <button
                key={action.id}
                type="button"
                className={`object-bar-btn${action.danger ? " danger" : ""} object-bar-icon${action.active ? " is-active" : ""}`}
                title={action.name}
                aria-label={action.name}
                onPointerDown={keepSelection}
                onClick={(event) => pressObjectBarAction(scope, action.id, event.nativeEvent)}
              >
                <span className="ms" aria-hidden="true">{action.icon}</span>
              </button>
            ),
          )}
        </div>
      ) : null}
    </div>
  );
}
