import * as React from "react";
import { cn } from "../class_names";
import { usePressFeedback, usePressRef, type PressKind } from "../touch/press";
import "./pressable.css";

/**
 * What a Pressable shows under the pointer and on keyboard focus (pressable.css). Its text
 * brightens to cream in each; the open item (`aria-current`) keeps its own fill instead.
 * - `row`: the light wash of sidebar rows and tabs.
 * - `control`: the wash of list and tree rows (ListRow, TreeRow) and quiet buttons.
 * - `text`: no fill, only the text brightens, for small rows of facts.
 * - `card`: a bordered card lifts, as collection cards do.
 * - `strong`: the pressed fill and bright text, for a control that must answer clearly.
 * - `tint`: a tinted surface (Surface's `tint`) takes more of its color.
 * A `data-hover` attribute shows the wash without the pointer, for a hover the page can't see.
 */
export type PressableWash = "row" | "control" | "text" | "card" | "strong" | "tint";

export type PressableProps = React.ComponentPropsWithoutRef<"button"> & {
  /** The shared hover look. Without it the content draws its own. */
  wash?: PressableWash;
  /**
   * The item shown now in a list of them (the step whose picture is on screen): it keeps its
   * wash's pressed fill, hovered or not. For `row`, `control` and `panel` washes.
   */
  selected?: boolean;
  /**
   * How it answers a finger on a touch screen: a row's pressed wash (`row`), a control's
   * (`control`), or nothing (`none`, where what holds it answers instead). Left out, it follows
   * `wash`: `row` for the row wash, `control` for the others, nothing without one.
   */
  press?: PressKind | "none";
};

function pressKindOf(wash: PressableWash | undefined): PressKind | "none" {
  if (!wash) return "none";
  return wash === "row" ? "row" : "control";
}

/**
 * A clickable surface whose content is its look: a card, a calendar event, a tab, a canvas
 * item. It adds button semantics and disabled handling, and with `wash` one of the shared hover
 * looks; otherwise the content draws its own hover and focus states, since focus rings are off
 * app-wide. Anything that looks like a button uses Button or IconButton instead.
 */
const Pressable = React.forwardRef<HTMLButtonElement, PressableProps>(
  ({ className, type = "button", wash, selected, press, ...props }, ref) => {
    const { own, ref: merged } = usePressRef(ref);
    const kind = press ?? pressKindOf(wash);
    usePressFeedback(own, { kind: kind === "none" ? "control" : kind, enabled: kind !== "none" });
    return (
    <button
      ref={merged}
      type={type}
      data-slot="pressable"
      data-wash={wash}
      data-selected={selected || undefined}
      className={cn(
        "cursor-pointer text-left outline-none",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
    );
  },
);
Pressable.displayName = "Pressable";

export { Pressable };
