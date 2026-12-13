// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 CasualOffice

import { useCallback, type ButtonHTMLAttributes, type InputHTMLAttributes } from "react";
import { controlProps, ribbonFace, useControl, type ControlState } from "../../src/control_state";
import { useScope } from "../../src/scope";

/** The ref a ribbon control spreads: it makes the element a converted control under `key` (so `reflectControl`
 *  writes `controlSlice`) and, when it has an id, hands it to module code as `elementOf(scope, id)`. */
function useRibbonRef<T extends HTMLElement>(key: string, id: string | undefined) {
  const scope = useScope();
  const { ref: controlRef, state } = useControl<T>(key);
  const ref = useCallback(
    (element: T | null) => {
      controlRef(element);
      if (id === undefined) return;
      if (element) scope.elements.set(id, element);
      else scope.elements.delete(id);
    },
    [scope, id, controlRef],
  );
  return { ref, state };
}

interface Authored {
  title?: string;
  disabled?: boolean;
  hidden?: boolean;
  "aria-pressed"?: ButtonHTMLAttributes<HTMLButtonElement>["aria-pressed"];
  "aria-checked"?: ButtonHTMLAttributes<HTMLButtonElement>["aria-checked"];
  "aria-expanded"?: ButtonHTMLAttributes<HTMLButtonElement>["aria-expanded"];
}

/** What the reflect path wrote, over what the markup authored: a part it has never written keeps the markup's
 *  own value (a band's controls start disabled, its toggles unpressed). */
function stateOver(state: ControlState, authored: Authored) {
  const rendered = controlProps(state, { title: authored.title });
  return {
    title: rendered.title,
    disabled: rendered.disabled ?? authored.disabled,
    hidden: rendered.hidden ?? authored.hidden,
    "aria-pressed": rendered["aria-pressed"] ?? authored["aria-pressed"],
    "aria-checked": rendered["aria-checked"] ?? authored["aria-checked"],
    "aria-expanded": rendered["aria-expanded"] ?? authored["aria-expanded"],
  };
}

type RibbonButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** The control's key in `controlSlice`, for a button with no id (the Table band's `data-table-*` buttons). */
  control?: string;
  /** The selector `RIBBON_FACES` names it by, when that isn't `#id`. */
  face?: string;
};

/** A ribbon band's button, rendered from `controlSlice` under its id (or `control`), with its face from
 *  `RIBBON_FACES`. It adds no handler: the module that owns the command still wires it. */
export function RibbonButton({ id, control, face, title, disabled, hidden, children, ...rest }: RibbonButtonProps) {
  const { ref, state } = useRibbonRef<HTMLButtonElement>(control ?? id ?? "", id);
  const over = stateOver(state, { title, disabled, hidden, "aria-pressed": rest["aria-pressed"], "aria-checked": rest["aria-checked"], "aria-expanded": rest["aria-expanded"] });
  return (
    <button {...ribbonFace(face ?? `#${id}`)} {...rest} id={id} ref={ref} {...over}>
      {children}
    </button>
  );
}

type RibbonInputProps = InputHTMLAttributes<HTMLInputElement> & { id: string };

/** A ribbon band's field. Its text stays the field's own (written by `reflectControl`'s mirror and by typing), so
 *  a render never takes back what is being typed; its enablement, tooltip and visibility come from the slice. */
export function RibbonInput({ id, title, disabled, hidden, ...rest }: RibbonInputProps) {
  const { ref, state } = useRibbonRef<HTMLInputElement>(id, id);
  const over = stateOver(state, { title, disabled, hidden });
  return <input {...rest} id={id} ref={ref} title={over.title} disabled={over.disabled} hidden={over.hidden} />;
}
