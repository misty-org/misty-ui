import { IssueStateIcon } from "../../../desktop/src";
export const meta = {
  name: "IssueStateIcon",
  file: "patterns/review/ForgeStatus.tsx",
  about: "Show the current review state beside its title.",
  order: 31,
};
export default function Example() {
  return (
    <div className="flex items-center gap-2">
      <IssueStateIcon state="open" />
      <IssueStateIcon state="closed" />
    </div>
  );
}
