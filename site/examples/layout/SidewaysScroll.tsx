import { SidewaysScroll } from "../../../desktop/src";

export const meta = {
  name: "SidewaysScroll",
  file: "layout/SidewaysScroll.tsx",
  about: "Scroll it sideways with the wheel, or press an edge's chevron.",
  wide: false,
  order: 12,
};

export default function Example() {
  return (
    <SidewaysScroll fade arrows className="gap-2">
      {Array.from({ length: 14 }, (_, index) => (
        <span key={index} className="shrink-0">Category {index + 1}</span>
      ))}
    </SidewaysScroll>
  );
}
