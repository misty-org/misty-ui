import type { KeyboardEvent, ReactNode, Ref } from "react";
import { Paperclip, X } from "lucide-react";
import { Button } from "../controls/Button";
import { FieldError } from "../controls/Field";
import { IconButton } from "../controls/IconButton";
import { Surface, type SurfaceState } from "../display/Surface";
import { Text } from "../display/Text";

/** Review the exact text included with a question answer before sending it to the CLI. */
export function QuestionFiles(props: {
  question: string;
  files: readonly { name: string; text: string }[];
  preparing: boolean;
  disabled: boolean;
  full: boolean;
  onAttach(): void;
  onRemove(index: number): void;
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button
          variant="quiet"
          icon={Paperclip}
          aria-label={`Attach document to ${props.question}`}
          disabled={props.disabled || props.full}
          onClick={props.onAttach}
        >
          Attach document
        </Button>
        {props.preparing || props.full ? (
          <Text role="status" size="meta" tone="muted">
            {props.preparing ? "Reading document…" : "File limit reached"}
          </Text>
        ) : null}
      </div>
      {props.files.length > 0 && (
        <Text wrap size="meta" tone="muted">
          Answer sends the text below to the CLI, which may share it with its
          provider.
        </Text>
      )}
      {props.files.map(({ name, text }, index) => (
        <Surface key={name} edge="hairline" className="grid min-w-0 gap-1 p-2">
          <div className="flex min-w-0 items-center gap-2">
            <Text
              full
              weight="medium"
              size="control"
              className="min-w-0 flex-1"
            >
              {name}
            </Text>
            <IconButton
              size="sm"
              label={`Remove ${name}`}
              disabled={props.disabled}
              onClick={() => props.onRemove(index)}
            >
              <X />
            </IconButton>
          </div>
          <Text
            as="code"
            bare
            size="meta"
            tabIndex={0}
            className="misty-scrollbar-stable max-h-32 overflow-y-auto whitespace-pre-wrap [overflow-wrap:anywhere]"
          >
            {text}
          </Text>
        </Surface>
      ))}
    </div>
  );
}

export type QuestionPanelProps = {
  /** The panel's accessible name, such as "Misty is asking". */
  label: string;
  /** What is asked, in the person's words. */
  title: ReactNode;
  /** Quiet words at the right of the title row, such as "2 of 3". */
  aside?: ReactNode;
  /** A control at the end of the title row, such as a 27px hide IconButton. */
  end?: ReactNode;
  /** The answers: a ChoiceList, an Input for one's own words, or both. */
  children?: ReactNode;
  /**
   * The buttons in one 36px row along the card's foot, from its start: a BackButton first where
   * there is one, then the one primary action, then the rest (Always allow, Skip, Deny).
   */
  actions?: ReactNode;
  /** Why answering failed, shown under the answers. */
  error?: string;
  /** Optional surface state, such as `waiting` for an approval waiting on the person. */
  state?: SurfaceState;
  /**
   * The card floats over a picture or a scene (a game's board, a canvas) rather than sitting in a
   * chat on the page's own color: it takes the card fill and a soft lift.
   */
  floating?: boolean;
  panelRef?: Ref<HTMLDivElement>;
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
};

/**
 * A question or approval waiting on the person, as one card with a hairline edge: what is asked
 * with a close or hide button at its end (`end`), the details and choices under it (a ChoiceList,
 * on its group's fill), then the buttons along its foot. Questions from Misty, from an outside
 * engine and from an action that needs an OK all use it, in the chat where they were asked or
 * above the composer. Over a board or a picture it is `floating`.
 *
 * ```tsx
 * <QuestionPanel label="Misty is asking" title={question.text} aside="1 of 3"
 *   actions={<Button variant="primary" onClick={next}>Next</Button>}>
 *   <ChoiceList label={question.text} options={question.options} selected={picked} onSelect={pick} />
 * </QuestionPanel>
 * ```
 */
export function QuestionPanel(props: QuestionPanelProps) {
  return (
    <Surface
      ref={props.panelRef as Ref<HTMLElement> | undefined}
      role="group"
      aria-label={props.label}
      data-slot="question-panel"
      tone="card"
      edge="hairline"
      state={props.state}
      raised={props.floating}
      radius="xl"
      className="grid gap-3 p-4"
      onKeyDown={props.onKeyDown}
    >
      <div className="flex min-h-6 items-start justify-between gap-3">
        <div className="min-w-0 flex-1 text-control font-medium text-cream-bright">
          {props.title}
        </div>
        {props.aside ? (
          <Text
            size="meta"
            tone="muted"
            className="shrink-0 pt-0.5"
            aria-live="polite"
          >
            {props.aside}
          </Text>
        ) : null}
        {props.end}
      </div>
      {props.children}
      <FieldError message={props.error} />
      {props.actions ? (
        <div className="flex min-h-8 flex-wrap items-center gap-2">
          {props.actions}
        </div>
      ) : null}
    </Surface>
  );
}
