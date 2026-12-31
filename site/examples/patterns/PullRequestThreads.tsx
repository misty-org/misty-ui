import { useState } from "react";
import { PullRequestThreads, type PullRequestThread } from "../../../desktop/src";
export const meta = {
  name: "PullRequestThreads",
  file: "patterns/review/PullRequestThreads.tsx",
  about: "Read a discussion, reply to a reviewer or resolve a thread.",
  wide: true,
  order: 27,
};
const initial: PullRequestThread = {
  id: "example",
  resolved: false,
  path: "src/navigation.ts",
  line: 21,
  hunk: "+ return entries.filter(isVisible);",
  comments: [
    { id: "1", author: "Sam", body: "Should hidden tabs stay in the history?" },
  ],
};
export default function Example() {
  const [thread, setThread] = useState(initial);
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(true);
  return (
    <PullRequestThreads
      open={open}
      onOpenChange={setOpen}
      threads={[thread]}
      drafts={{ example: draft }}
      onDraft={(_, value) => setDraft(value)}
      onRefresh={() => setThread(initial)}
      onAction={async (_, action) => {
        if (action.kind === "reply") {
          setThread({
            ...thread,
            comments: [
              ...thread.comments,
              {
                id: String(thread.comments.length + 1),
                body: action.body,
                author: "Me",
              },
            ],
          });
          setDraft("");
        } else setThread({ ...thread, resolved: action.kind === "resolve" });
        return true;
      }}
    />
  );
}
