import { useState } from "react";
import { Text, WorkbenchMentionActions } from "../../../src";
export const meta = {
  name: "WorkbenchMentionActions",
  file: "patterns/channel/PrivateRequestPane.tsx",
  about: "A deliberate request to a local agent while composing a message.",
  wide: true,
  order: 22,
};
export default function Example() {
  const [chosen, setChosen] = useState("");
  return (
    <>
      <WorkbenchMentionActions
        agents={[{ id: "scout", name: "Scout" }]}
        onOpen={setChosen}
      />
      {chosen && (
        <Text size="meta" tone="muted">
          Opened Scout in Workbench
        </Text>
      )}
    </>
  );
}
