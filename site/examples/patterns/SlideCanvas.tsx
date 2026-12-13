import { SlideCanvas, SlideShape, SlideText, slideFrameStyle } from "../../../src";

export const meta = {
  name: "SlideCanvas",
  file: "patterns/site/SlideKit.tsx",
  about: "One slide at its own size, scaled to fit, holding text, shapes and pictures.",
  order: 121,
};

export default function Example() {
  return (
    <SlideCanvas theme="dark" scale={0.3} className="rounded-lg hairline-outline">
      <div style={slideFrameStyle({ x: 120, y: 90, w: 1360, h: 140 })}>
        <SlideText text="Where we are" style="heading" />
      </div>
      <div style={slideFrameStyle({ x: 120, y: 270, w: 900, h: 400 })}>
        <SlideText text={"• 1,840 people invited\n• 31 calls booked\n• 250 invites a week from Tuesday"} style="body" />
      </div>
      <div style={slideFrameStyle({ x: 1120, y: 300, w: 300, h: 300 })}>
        <SlideShape kind="ellipse" />
      </div>
    </SlideCanvas>
  );
}
