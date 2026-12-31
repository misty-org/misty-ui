import React from "react";
import { EditorKeepUndoBar } from "../../../desktop/src";

export const meta = {
  name: "EditorKeepUndoBar",
  file: "patterns/editor/EditorKeepUndoBar.tsx",
  about: "Review bar above an open file for keeping or undoing agent edits in place.",
  wide: true,
  order: 70,
};

export default function Example() {
  const [index, setIndex] = React.useState(1);
  return (
    <EditorKeepUndoBar
      label="src/auth.ts"
      count={3}
      current={index}
      onPrevious={() => setIndex((n) => (n > 1 ? n - 1 : 3))}
      onNext={() => setIndex((n) => (n < 3 ? n + 1 : 1))}
      onUndoAll={() => undefined}
      onKeepAll={() => undefined}
    />
  );
}
