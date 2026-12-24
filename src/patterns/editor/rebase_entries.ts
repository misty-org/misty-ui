export type EditorRebaseAction = "pick" | "reword" | "edit" | "squash" | "fixup" | "drop";

export interface EditorRebaseEntry {
  sha: string;
  shortSha: string;
  subject: string;
  author?: string;
  action: EditorRebaseAction;
  /** The commit's whole message. A reword starts from it. */
  message?: string;
  /** Optional replacement commit message when `action === "reword"`. */
  newMessage?: string;
}

export const rebaseActions: ReadonlyArray<{ value: EditorRebaseAction; label: string }> = [
  { value: "pick", label: "Pick" },
  { value: "reword", label: "Reword" },
  { value: "edit", label: "Edit" },
  { value: "squash", label: "Squash" },
  { value: "fixup", label: "Fixup" },
  { value: "drop", label: "Drop" },
];

