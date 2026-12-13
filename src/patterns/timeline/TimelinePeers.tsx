import type { CSSProperties } from "react";

/**
 * Someone else's playhead on a timeline (Video): a line down the tracks in their tone with their
 * name on a tag at its top, placed by the timeline at `left` over `height`. `color` is their tone,
 * the same as their avatar's. The timeline's own playhead is the person's, in the text color.
 */
export function TimelinePeerHead({ left, height, name, color }: { left: number; height: number; name: string; color: string }) {
  return (
    <div data-slot="timeline-peer-head" aria-hidden="true" style={{ left, height, backgroundColor: color }} className="pointer-events-none absolute top-0 w-px">
      <span style={{ backgroundColor: color }} className="absolute top-0 left-0 rounded-r-sm px-1 text-micro font-semibold whitespace-nowrap text-charcoal-bg">
        {name}
      </span>
    </div>
  );
}

/**
 * A clip someone else has picked on a timeline: an outline in their tone over the clip's own
 * `box`, with their name on a tag above its start. The picked clip of the person themself is the
 * clip's own bright edge.
 */
export function TimelinePeerClip({ box, name, color }: { box: CSSProperties; name: string; color: string }) {
  return (
    <div data-slot="timeline-peer-clip" aria-hidden="true" style={{ ...box, borderColor: color }} className="pointer-events-none absolute rounded-md border-2">
      <span style={{ backgroundColor: color }} className="absolute -top-4 left-0 rounded-t-sm px-1 text-micro font-semibold whitespace-nowrap text-charcoal-bg">
        {name}
      </span>
    </div>
  );
}
