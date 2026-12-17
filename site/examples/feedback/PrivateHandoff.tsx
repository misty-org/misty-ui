import { useState } from "react";
import { PrivateHandoff, WorkbenchMentionActions } from "../../../src";
export const meta = {
  name: "PrivateHandoff",
  file: "patterns/channel/PrivateHandoff.tsx",
  about: "A local Workbench request and a reply for a person to review.",
  wide: true,
  order: 21,
};
export default function Example() {
  const [show, setShow] = useState(true);
  const [review, setReview] = useState(false);
  const [prompt, setPrompt] = useState("Summarize the launch notes.");
  const [reply, setReply] = useState("The new version is ready for review.");
  return show ? (
    <PrivateHandoff
      agent="Scout"
      destination="#launch"
      prompt={prompt}
      result={reply}
      status={review ? "review" : "draft"}
      onRun={() => setReview(true)}
      onBack={() => setShow(false)}
      onReturn={() => setShow(false)}
      onChange={(field, text) =>
        field === "result" ? setReply(text) : setPrompt(text)
      }
    />
  ) : (
    <WorkbenchMentionActions
      agents={[{ id: "scout", name: "Scout" }]}
      onOpen={() => {
        setReview(false);
        setShow(true);
      }}
    />
  );
}
