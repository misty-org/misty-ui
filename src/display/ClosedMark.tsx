import { Lock } from "lucide-react";
import { cn } from "../class_names";
import { Tooltip } from "../overlays/Tooltip";

export type ClosedMarkProps = {
  /** Its tooltip and accessible name. Defaults to "Closed: only its members can read it". */
  label?: string;
  /** Layout only: margins or placement. */
  className?: string;
};

/**
 * That a thread is closed, readable only by the members its maker let in, or that an agent
 * channel is Single, readable only by its maker (`label="Only you"`): a lock at the glyph
 * size in the row's own quiet text, right after the row's name, named in Misty's tooltip. It says
 * what the thing is, not its state, so it never takes the row's end: a state (`StateMark`) or a
 * count (`CountMark`) still holds that. A row with a glyph of its own (a private channel) swaps
 * its # for the lock instead, and an open thread wears nothing.
 *
 * `<NavRow nested="face"><NavRowLabel>Pricing audit</NavRowLabel><ClosedMark /><StateMark … /></NavRow>`
 */
export function ClosedMark({ label, className }: ClosedMarkProps) {
  const name = label || "Closed: only its members can read it";
  return (
    <Tooltip content={name}>
      <span
        role="img"
        aria-label={name}
        data-slot="closed-mark"
        className={cn("grid size-4 shrink-0 place-items-center", className)}
      >
        <Lock aria-hidden="true" />
      </span>
    </Tooltip>
  );
}
