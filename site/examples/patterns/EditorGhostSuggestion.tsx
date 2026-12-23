import { EditorGhostSuggestion } from "../../../src";

export const meta = {
  name: "EditorGhostSuggestion",
  file: "patterns/editor/EditorGhostSuggestion.tsx",
  about: "Grey inline completion suggestion text rendered at the editor caret.",
  order: 72,
};

export default function Example() {
  return (
    <div className="font-mono text-control">
      <span>if (!user) </span>
      <EditorGhostSuggestion text='throw new Error("Unauthorized");' hint="Tab" />
    </div>
  );
}
