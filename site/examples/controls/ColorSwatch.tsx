import React from "react";
import { ColorSwatch, CustomColorSwatch } from "../../../desktop/src";

export const meta = {
  name: "ColorSwatch · CustomColorSwatch",
  file: "controls/ColorSwatch.tsx",
  about: "",
  wide: false,
  order: 26,
};

const row = "flex flex-wrap items-center gap-3";

function SwatchDemo() {
  const [color, setColor] = React.useState("#4f86e8");
  return (
    <div className={row}>
      {["#4f86e8", "#e5533d", "#3fa463", "#d9a21b", "#8b5cf6"].map((value) => (
        <ColorSwatch
          key={value}
          color={value}
          label={value}
          selected={color === value}
          onClick={() => setColor(value)}
        />
      ))}
      <CustomColorSwatch value={color} onChange={setColor} label="Custom color" />
    </div>
  );
}

export default function Example() {
  return <SwatchDemo />;
}
