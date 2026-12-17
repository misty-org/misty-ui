import { useState } from "react";
import { Button, NewFileDraft } from "../../../src";

export const meta = {
  name: "NewFileDraft",
  file: "patterns/plugins/NewFileDraft.tsx",
  about: "Edit a plugin template before choosing where to save it.",
  wide: true,
  order: 22,
};
export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>New note</Button>
      {open && (
        <NewFileDraft
          source="Notes"
          extension=".md"
          initialText="# Meeting notes"
          onSave={async () => true}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
