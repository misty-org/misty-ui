import { useSyncExternalStore } from "react";
import { AudioLinesOff } from "lucide-react";

const bars = [
  { x: 2, low: [10, 13], high: [7, 17], dur: 0.85 },
  { x: 6, low: [6, 17], high: [10, 14], dur: 1.05 },
  { x: 10, low: [3, 21], high: [9, 15], dur: 0.78 },
  { x: 14, low: [8, 15], high: [4, 20], dur: 0.96 },
  { x: 18, low: [5, 18], high: [9, 15], dur: 1.15 },
  { x: 22, low: [10, 13], high: [7, 17], dur: 0.9 },
] as const;

const query = "(prefers-reduced-motion: reduce)";
const subscribe = (notify: () => void) => {
  const list = window.matchMedia(query);
  list.addEventListener("change", notify);
  return () => list.removeEventListener("change", notify);
};
const reduced = () => window.matchMedia(query).matches;

/**
 * The audio-lines glyph matching Lucide's `audio-lines` and `audio-lines-off` icons.
 * With `animated` the bars rise and fall out of step while sound is playing (still under
 * `prefers-reduced-motion`). With `off` it renders Lucide's `AudioLinesOff`.
 */
export function AudioLinesIcon({
  animated = false,
  off = false,
}: {
  animated?: boolean;
  off?: boolean;
}) {
  const still = useSyncExternalStore(subscribe, reduced, () => true);
  if (off) {
    return <AudioLinesOff strokeWidth={1.75} aria-hidden="true" />;
  }
  const moving = animated && !still;
  return (
    <svg
      className="lucide lucide-audio-lines"
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {bars.map((bar) => (
        <line key={bar.x} x1={bar.x} x2={bar.x} y1={bar.low[0]} y2={bar.low[1]}>
          {moving ? (
            <>
              <animate
                attributeName="y1"
                values={`${bar.low[0]};${bar.high[0]};${bar.low[0]}`}
                dur={`${bar.dur}s`}
                repeatCount="indefinite"
              />
              <animate
                attributeName="y2"
                values={`${bar.low[1]};${bar.high[1]};${bar.low[1]}`}
                dur={`${bar.dur}s`}
                repeatCount="indefinite"
              />
            </>
          ) : null}
        </line>
      ))}
    </svg>
  );
}
