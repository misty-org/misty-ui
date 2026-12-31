import { useState } from "react";
import { PhotoMap, Text } from "../../../desktop/src";

export const meta = {
  name: "PhotoMap",
  file: "patterns/PhotoMap.tsx",
  about: "Where pictures were taken, as pins that group as they crowd.",
  wide: true,
  order: 18,
};

const points = [
  { id: "a", latitude: 48.8584, longitude: 2.2945 },
  { id: "b", latitude: 48.8606, longitude: 2.3376 },
  { id: "c", latitude: 41.9029, longitude: 12.4534 },
  { id: "d", latitude: 35.6586, longitude: 139.7454 },
];

export default function Example() {
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <div className="grid gap-2">
      <div className="h-80">
        <PhotoMap
          label="Where these photos were taken"
          points={points}
          styles={{
            light: "https://tiles.openfreemap.org/styles/positron",
            dark: "https://tiles.openfreemap.org/styles/dark",
          }}
          onSelect={setChosen}
        />
      </div>
      <Text size="meta" tone="muted">
        {chosen.length
          ? `Chosen: ${chosen.join(", ")}`
          : "Choose a pin or a group"}
      </Text>
    </div>
  );
}
