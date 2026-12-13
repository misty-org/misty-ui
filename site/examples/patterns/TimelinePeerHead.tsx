import { Surface, TimelinePeerClip, TimelinePeerHead } from "../../../src";

export const meta = {
  name: "TimelinePeerHead",
  file: "patterns/timeline/TimelinePeers.tsx",
  about: "Someone else's playhead and picked clip on a video timeline, in their tone.",
  order: 125,
};

export default function Example() {
  return (
    <div className="relative h-36 w-full">
      <Surface tone="card" tint="video" edge="hairline" radius="md" className="absolute" style={{ left: 40, top: 36, width: 220, height: 45 }} />
      <TimelinePeerClip box={{ left: 40, top: 36, width: 220, height: 45 }} name="Ana" color="var(--color-tone-violet)" />
      <TimelinePeerHead left={180} height={144} name="Scout" color="var(--color-tone-teal)" />
    </div>
  );
}
