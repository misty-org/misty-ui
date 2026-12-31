import React from "react";
import { LevelName, LevelSlider } from "../../../desktop/src";

export const meta = {
  name: "LevelSlider · LevelName",
  file: "controls/LevelSlider.tsx",
  about: "A few named levels, such as how hard a model thinks. Its fill comes alive as the level rises.",
  wide: false,
  order: 26,
};

const names = ["Low", "Medium", "High", "Extra high", "Max"];

export default function Example() {
  const [level, setLevel] = React.useState(2);
  return (
    <div className="grid w-72 gap-2">
      <LevelName level={level} levels={names.length}>
        {names[level]!}
      </LevelName>
      <LevelSlider
        aria-label="Effort"
        aria-valuetext={names[level]}
        levels={names.length}
        value={level}
        onValueChange={setLevel}
      />
    </div>
  );
}
