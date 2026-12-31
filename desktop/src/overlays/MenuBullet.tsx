import type { ElementType } from "react";

/** Radix mounts the center for selected items. Other pickers pass their own checked state. */
export function MenuBullet({
  checked = true,
  indicator: Indicator = "span",
}: {
  checked?: boolean;
  indicator?: ElementType;
}) {
  return (
    <span
      aria-hidden="true"
      data-slot="menu-bullet"
      className="grid size-3.5 shrink-0 place-items-center rounded-full border border-current empty:opacity-40"
    >
      {checked ? (
        <Indicator data-slot="menu-bullet-dot" className="block size-1.5 rounded-full bg-current" />
      ) : null}
    </span>
  );
}
