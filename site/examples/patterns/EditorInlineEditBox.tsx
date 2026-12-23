import React from "react";
import { EditorInlineEditBox } from "../../../src";

export const meta = {
  name: "EditorInlineEditBox",
  file: "patterns/editor/EditorInlineEditBox.tsx",
  about: "Inline prompt box rendered over a code selection to apply an AI edit.",
  wide: true,
  order: 71,
};

export default function Example() {
  const [value, setValue] = React.useState("Handle missing user accounts cleanly");
  return (
    <div className="max-w-lg">
      <EditorInlineEditBox
        value={value}
        onChange={setValue}
        selectionLabel="Lines 10–15"
        sourceLabel="OpenRouter"
        onCancel={() => setValue("")}
        onSubmit={() => undefined}
      />
    </div>
  );
}
