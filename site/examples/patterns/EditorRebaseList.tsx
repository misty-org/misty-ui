import React from "react";
import { EditorRebaseList, type EditorRebaseEntry } from "../../../src";

export const meta = {
  name: "EditorRebaseList",
  file: "patterns/editor/EditorRebaseList.tsx",
  about: "Interactive Git rebase commit list with pointer drag, keyboard reorder, and action pickers.",
  wide: true,
  order: 74,
};

const INITIAL_ENTRIES: EditorRebaseEntry[] = [
  { sha: "1111111aaaa", shortSha: "1111111", subject: "feat(editor): add four-area dock", action: "pick" },
  { sha: "2222222bbbb", shortSha: "2222222", subject: "fix: tighten split handle hit box", action: "squash" },
  { sha: "3333333cccc", shortSha: "3333333", subject: "chore: remove scratch console log", action: "drop" },
];

export default function Example() {
  const [entries, setEntries] = React.useState(INITIAL_ENTRIES);
  return <EditorRebaseList entries={entries} onChange={setEntries} />;
}
