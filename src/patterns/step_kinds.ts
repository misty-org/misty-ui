/** What sort of thing a step of an agent's turn did. Each has one glyph, the same on every device. */
export type StepKind =
  | "command"
  | "read"
  | "search"
  | "edit"
  | "web"
  | "browser"
  | "tasks"
  | "agent"
  | "delete"
  | "send"
  | "question"
  | "skill"
  | "thought"
  | "finish"
  | "other";
