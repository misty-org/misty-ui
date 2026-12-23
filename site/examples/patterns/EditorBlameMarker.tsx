import React from "react";
import { EditorBlameMarker } from "../../../src";

export const meta = {
  name: "EditorBlameMarker",
  file: "patterns/editor/EditorBlameMarker.tsx",
  about: "Compact Git blame marker showing author, date, and commit tooltip.",
  wide: false,
  order: 75,
};

export default function Example() {
  return (
    <EditorBlameMarker
      author="Alex Rivera"
      date="2d ago"
      shortSha="8f3a1c2"
      summary="feat(editor): add shared project access crate"
      onSelect={() => undefined}
    />
  );
}
