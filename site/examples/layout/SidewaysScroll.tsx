import { PlaceChip, SidewaysScroll } from "../../../src";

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
        <PlaceChip key={index} label={`Category ${index + 1}`} className="shrink-0" />
      ))}
    </SidewaysScroll>
  );
}
