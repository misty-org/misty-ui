import { useEffect, useRef } from "react";

/** Clockwise from the top left, in the order a two by two grid lays them out. */
const turnOf = [0, 1, 3, 2];
/** How the dots stand while nothing may move. */
const atRest = [1, 0.7, 0.25, 0.45];

/**
 * An agent working: four small dots in a square with a light running round them, in the text's own
 * grey. Every one in the window runs on the document's clock, so a list of them turns together, and
 * only opacity moves. `StateMark kind="working"` draws it; nothing else does.
 */
export function WorkingDots() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof element.getAnimations !== "function") return;
    for (const animation of element.getAnimations({ subtree: true })) animation.startTime = 0;
  }, []);
  return (
    <span ref={ref} aria-hidden="true" data-slot="working-dots" className="grid grid-cols-2 gap-0.5">
      {turnOf.map((turn) => (
        <span
          key={turn}
          style={{ opacity: atRest[turn], animationDelay: `${turn * 0.3 - 1.2}s` }}
          className="size-1 rounded-full bg-cream-bright animate-[misty-dots-turn_1.2s_linear_infinite] motion-reduce:animate-none"
        />
      ))}
    </span>
  );
}
