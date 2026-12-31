import { WordGrid } from "../../../desktop/src";

export const meta = {
  name: "WordGrid",
  file: "display/WordGrid.tsx",
  about: "",
  wide: false,
  order: 16,
};

const words =
  "river canvas orbit maple lantern quiet harbor velvet ember pilot meadow cobalt tundra violin anchor saddle ripple marble falcon prism willow cedar lunar thistle".split(
    " ",
  );

export default function Example() {
  return <WordGrid words={words} />;
}
