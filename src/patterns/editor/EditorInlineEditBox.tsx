import { cn } from "../../class_names";
import { Button } from "../../controls/Button";
import { Input } from "../../controls/Input";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";
import { Spinner } from "../../feedback/Spinner";
import "./editor_ai.css";

export interface EditorInlineEditBoxProps {
  /** Current instruction text typed by the person. */
  value: string;
  onChange(value: string): void;
  /** Selected range description, e.g. "Lines 12–18". */
  selectionLabel?: string;
  /** Name of the active backend/model (e.g. OpenRouter model or local agent fallback). */
  sourceLabel?: string;
  /** Error text from the last attempt, if any. */
  error?: string | null;
  /** Whether an edit proposal is currently being generated. */
  busy?: boolean;
  /** Placeholder instruction inside the prompt field. */
  placeholder?: string;
  /** Dismisses the inline edit box without applying changes. */
  onCancel(): void;
  /** Submits the prompt to generate an inline edit. */
  onSubmit(): void;
  className?: string;
}

/**
 * Inline edit prompt surface rendered inside the Editor over a code selection. Lets the person
 * describe a change, shows whether OpenRouter or the local agent will answer, and places Cancel on
 * the left and Apply on the right. Escape cancels too, also while an edit is being written.
 */
export function EditorInlineEditBox({
  value,
  onChange,
  selectionLabel,
  sourceLabel,
  error,
  busy = false,
  placeholder = "Describe how to change this code…",
  onCancel,
  onSubmit,
  className,
}: EditorInlineEditBoxProps) {
  return (
    <Surface
      tone="card"
      edge="hairline"
      radius="xl"
      data-slot="editor-inline-edit-box"
      className={cn("flex flex-col gap-2 p-2.5", className)}
    >
      <div className="flex items-center justify-between gap-2">
        <Text size="meta" weight="medium" tone="bright">
          {selectionLabel ? `Inline edit, ${selectionLabel}` : "Inline edit"}
        </Text>
        {sourceLabel ? (
          <Text size="caption" tone="muted">
            {sourceLabel}
          </Text>
        ) : null}
      </div>
      <Input
        value={value}
        autoFocus
        // Not disabled: Escape still has to stop the request.
        readOnly={busy}
        placeholder={placeholder}
        aria-label="Inline edit instruction"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
          } else if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            if (value.trim() && !busy) onSubmit();
          }
        }}
      />
      {error ? (
        <Text size="meta" tone="danger" wrap>
          {error}
        </Text>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">{busy ? <Spinner /> : null}</div>
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="quiet" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" disabled={busy || !value.trim()} onClick={onSubmit}>
            Apply edit
          </Button>
        </div>
      </div>
    </Surface>
  );
}
