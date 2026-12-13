import { Hand, Lock, MousePointer2, Pencil, Square, StickyNote } from "lucide-react";
import { CanvasBar, CanvasBarGap, IconButton } from "../../../src";

export const meta = {
  name: "CanvasBar",
  file: "patterns/CanvasBar.tsx",
  about: "",
  wide: false,
  order: 21,
};

export default function Example() {
  return (
    <CanvasBar label="Board tools">
      <IconButton label="Select" aria-pressed>
        <MousePointer2 />
      </IconButton>
      <IconButton label="Sticky note">
        <StickyNote />
      </IconButton>
      <IconButton label="Pen">
        <Pencil />
      </IconButton>
      <CanvasBarGap />
      <IconButton label="Rectangle">
        <Square />
      </IconButton>
      <IconButton label="Pan">
        <Hand />
      </IconButton>
      <CanvasBarGap />
      <IconButton label="Keep tool active">
        <Lock />
      </IconButton>
    </CanvasBar>
  );
}
