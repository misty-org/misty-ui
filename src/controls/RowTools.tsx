import type { ReactNode } from "react";
import { cn } from "../class_names";
import { RowControls } from "./RowContext";
import { SwipeTray } from "./SwipeRow";
import { useTouch } from "../lib/FormFactor";

/**
 * When a row's tools show:
 * - `always`: in place, at the row's end.
 * - `hover`: only while the pointer is over the row or focus is in it (or one's menu is open);
 *   they take room from the name while shown.
 * - `hold`: as `hover`, but their room is kept at rest, so nothing beside them moves. For a row
 *   with a control right after its name, such as a `NavRowFold`.
 * - `cover`: a trailing slot beside a full-width navigation button. The button gives back
 *   only the space needed for the actions while they are visible.
 */
export type RowToolsReveal = "always" | "hover" | "hold" | "cover";

/**
 * The row's host surface. Controls stay transparent on either ground.
 */
export type RowToolsGround = "frame" | "chrome";

const revealClass: Record<Exclude<RowToolsReveal, "cover">, string> = {
  always: "flex",
  // Keep the trailing button measurable while portaled menus and tooltips close.
  // Its right edge stays in place even when the name takes back the whole width.
  hover: cn(
    "invisible flex w-0 justify-end",
    "group-hover/row:visible group-hover/row:w-auto",
    "group-focus-within/row:visible group-focus-within/row:w-auto",
    "has-[[aria-expanded=true]]:visible has-[[aria-expanded=true]]:w-auto",
    "has-[[data-state=open]]:visible has-[[data-state=open]]:w-auto",
  ),
  hold: cn(
    "invisible flex justify-end",
    "group-hover/row:visible group-focus-within/row:visible",
    "has-[[aria-expanded=true]]:visible has-[[data-state=open]]:visible",
  ),
};

/**
 * A row's buttons share a compact frame and a control gap.
 * The row is a `group/row`. A `cover`
 * group shares one wash with its navigation button, including while an action menu is open.
 *
 * ```tsx
 * <RowTools reveal="hover">
 *   <IconButton label="Refresh" onClick={refresh}><RotateCw /></IconButton>
 *   <IconButton label="Add to chat" onClick={mention}><Plus /></IconButton>
 * </RowTools>
 * ```
 *
 * On a touch screen, where nothing hovers, `hover` and `cover` tools go to the trailing side of
 * the `SwipeRow` that holds the row, or stay in view at its end when none does.
 */
export function RowTools({
  reveal = "always",
  ground = "frame",
  children,
}: {
  reveal?: RowToolsReveal;
  ground?: RowToolsGround;
  children: ReactNode;
}) {
  const touch = useTouch();
  if (touch && reveal !== "always")
    return (
      <SwipeTray>
        <span data-slot="row-tools" data-reorder-ignore="" className="flex flex-none items-center gap-(--ui-control-gap)">
          <RowControls>{children}</RowControls>
        </span>
      </SwipeTray>
    );
  if (reveal === "cover")
    return (
      <span
        data-slot="row-tools"
        data-reveal="cover"
        data-reorder-ignore=""
        data-ground={ground}
        className="flex flex-none items-center justify-end gap-(--ui-control-gap)"
      >
        <RowControls>{children}</RowControls>
      </span>
    );
  return (
    <span
      data-slot="row-tools"
      data-reorder-ignore=""
      className={cn("flex-none items-center gap-(--ui-control-gap)", revealClass[reveal])}
    >
      <RowControls>{children}</RowControls>
    </span>
  );
}
