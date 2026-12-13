import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { X } from "lucide-react";
import { Button } from "../controls/Button";
import { IconButton } from "../controls/IconButton";
import { Pressable } from "../controls/Pressable";
import { TaskStatusMark, type TaskStatus } from "../display/TaskMarks";
import { Text } from "../display/Text";
import { Meter } from "../feedback/Progress";

export type GetStartedStep = {
  id: string;
  /** What to do, starting with a verb: "Make an agent". */
  label: string;
  /** The glyph of what the step is about. */
  icon: LucideIcon;
  /** Where the step's task stands; a done step goes quiet and counts toward the progress. */
  status: TaskStatus;
  onSelect(): void;
};

/**
 * A few first steps across the top of a page someone has just started using, as Linear's and
 * Notion's getting-started rows are: a muted heading with how many are done and a thin progress
 * meter, a button that hides the row, then one card per step (its glyph, its status mark and what
 * to do), four to a row on a wide pane and two on a narrow one. A step ticks off as its task does;
 * pressing a card opens it. Only for a page's first steps; a page with nothing in it yet is an
 * `EmptyState` with `starters`.
 *
 * ```tsx
 * <GetStarted steps={steps} onHide={() => setHidden(true)} />
 * ```
 */
export function GetStarted({
  title = "Get started",
  steps,
  compact = false,
  onHide,
}: {
  title?: string;
  steps: readonly GetStartedStep[];
  /** Collapse the step cards into a single progress strip (e.g. while a side panel is open). */
  compact?: boolean;
  /** Hides the row; the caller remembers it. */
  onHide?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const done = steps.filter((step) => step.status === "done").length;
  const showCards = !compact || expanded;
  return (
    <section aria-label={title} data-slot="get-started" className="@container/started min-w-0">
      <div className="flex h-8 min-w-0 items-center gap-2">
        <Text size="meta" tone="muted" weight="medium">
          {title}
        </Text>
        <Text size="meta" tone="muted">
          {`${done} of ${steps.length}`}
        </Text>
        <Meter
          label={`${done} of ${steps.length} done`}
          share={steps.length ? done / steps.length : 0}
          progress
          className="w-16"
        />
        <span className="ml-auto flex items-center gap-1">
          {compact ? (
            <Button variant="quiet" size="sm" onClick={() => setExpanded((open) => !open)}>
              {expanded ? "Collapse" : "Expand"}
            </Button>
          ) : null}
          {onHide ? (
            <IconButton label="Hide" size="sm" onClick={onHide}>
              <X />
            </IconButton>
          ) : null}
        </span>
      </div>
      {showCards ? (
        <ul className="m-0 mt-1.5 grid min-w-0 list-none grid-cols-2 gap-2 p-0 @3xl/started:grid-cols-4">
          {steps.map((step) => {
            const Glyph = step.icon;
            const finished = step.status === "done";
            return (
              <li key={step.id} className="min-w-0">
                <Pressable
                  wash="card"
                  onClick={step.onSelect}
                  className="flex min-h-21 w-full flex-col gap-3 rounded-xl border border-charcoal-border p-3 text-left"
                >
                  <span className="flex items-center justify-between text-cream-muted">
                    <Glyph aria-hidden="true" />
                    <TaskStatusMark status={step.status} />
                  </span>
                  <Text size="control" weight="medium" tone={finished ? "muted" : "bright"} lines={2}>
                    {step.label}
                  </Text>
                </Pressable>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
