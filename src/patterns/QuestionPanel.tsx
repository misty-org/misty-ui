import type { KeyboardEvent, ReactNode, Ref } from "react";
import { FieldError } from "../controls/Field";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";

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
  /**
   * The card floats over a picture or a scene (a game's board, a canvas) rather than sitting in a
   * chat on the page's own color: it takes the card fill, so what is under it never shows through.
   */
  floating?: boolean;
  panelRef?: Ref<HTMLDivElement>;
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
};

/**
 * A question or approval waiting on the person, as one card with a hairline edge: what is asked
 * with a close or hide button at its end (`end`), the details and choices under it (a ChoiceList,
 * on its group's fill), then the buttons along its foot from the start, the primary action first.
 * Questions from Misty, from an outside engine and from an action that needs an OK all use it,
 * in the chat where they were asked or above the composer. Over a board or a picture it is
 * `floating`, on the card fill.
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
      tone={props.floating ? "card" : "none"}
      edge="hairline"
      radius="xl"
      className="mb-2 grid gap-3 p-4"
      onKeyDown={props.onKeyDown}
    >
      <div className="flex min-h-6 items-center gap-2">
        <div className="min-w-0 flex-1 px-0.5 text-control font-medium text-cream-bright">
          {props.title}
        </div>
        {props.aside ? (
          <Text size="meta" tone="muted" className="shrink-0" aria-live="polite">
            {props.aside}
          </Text>
        ) : null}
        {props.end}
      </div>
      {props.children}
      <FieldError message={props.error} />
      {props.actions ? <div className="flex h-8 items-center gap-2">{props.actions}</div> : null}
    </Surface>
  );
}
