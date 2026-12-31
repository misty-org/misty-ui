import { useState } from "react";
import { Button, PullRequestActionDialog } from "../../../desktop/src";

export const meta = {
  name: "PullRequestActionDialog",
  file: "patterns/review/PullRequestActionDialog.tsx",
  about: "Review the commit and permitted merge methods before merging.",
  wide: false,
  order: 56,
};

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Review merge</Button>
      {open && (
        <PullRequestActionDialog
          number={13}
          title="Improve workspace navigation"
          head="navigation"
          base="main"
          headSha="3c3aa8ee"
          action="merge"
          allowAuto
          readOptions={async () => ({
            viewerDefaultMergeMethod: "SQUASH",
            mergeCommitAllowed: true,
            rebaseMergeAllowed: false,
            squashMergeAllowed: true,
          })}
          onSubmit={async () => {}}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
