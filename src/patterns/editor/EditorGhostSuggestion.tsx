import { cn } from "../../class_names";
import "./editor_ai.css";

export interface EditorGhostSuggestionProps {
  /** Suggested completion text shown in muted monospace after the caret. */
  text: string;
  /** Optional subtle key hint shown after a single-line suggestion (e.g. "Tab"). */
  hint?: string;
  className?: string;
}

/**
 * Grey inline completion ghost text rendered at the caret inside a code editor. Uses Misty's muted
 * text token and monospace code font so suggestions stay visually distinct from committed code.
 */
export function EditorGhostSuggestion({ text, hint, className }: EditorGhostSuggestionProps) {
  if (!text) return null;
  return (
    <span data-slot="editor-ghost-suggestion" className={cn("misty-editor-ghost", className)}>
      {text}
      {hint ? <span className="misty-editor-ghost-hint">{hint}</span> : null}
    </span>
  );
}
