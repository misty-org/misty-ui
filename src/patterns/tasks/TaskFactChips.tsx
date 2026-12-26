import { CalendarDays } from "lucide-react";
import * as React from "react";
import { cn } from "../../class_names";
import { TagDots, type FinderTagMark } from "../../display/TagDot";
import { OverflowFadeText } from "../../layout/OverflowFadeText";
import { TaskDue, type TaskControls, type TaskFacts } from "./TaskRow";

/**
 * One fact at a card's foot or a row's end, in a hairline frame, holding its mark and words in the
 * caption role. A chip that is a control (`controlled`, a picker's `TaskChip`, a hover list) takes
 * the pointer; the rest let a press through to the task.
 */
export function CardChip({
  controlled = false,
  shrink = false,
  className,
  children,
}: {
  controlled?: boolean;
  shrink?: boolean;
  /** Layout only. */
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      data-slot="task-card-chip"
      className={cn(
        "inline-flex h-6 items-center rounded-sm px-1 text-caption hairline-outline outline-charcoal-border",
        "[&_[data-slot=task-due]]:text-caption [&_[data-slot=task-subtasks]]:text-caption",
        shrink ? "min-w-0 shrink" : "shrink-0",
        controlled && "pointer-events-auto",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** A task's labels in one chip: the dots and names of the first two, then "+N". */
export function LabelsFact({
  labels,
  control,
  className,
}: {
  labels: ReadonlyArray<FinderTagMark>;
  control?: TaskControls["labels"];
  /** Layout only. */
  className?: string;
}) {
  const shown = labels.slice(0, 2);
  const marks = (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <TagDots tags={shown} ring="card" />
      <OverflowFadeText className="min-w-0 max-w-36">{shown.map((label) => label.name).join(", ")}</OverflowFadeText>
      {labels.length > 2 ? <span className="shrink-0">{`+${labels.length - 2}`}</span> : null}
    </span>
  );
  return (
    <CardChip controlled={Boolean(control)} shrink className={className}>
      {control ? control(marks) : marks}
    </CardChip>
  );
}

/** Something a task belongs to, such as its team or its project: the icon and the name. */
export function PlaceFact({ place, mark, className }: { place: string; mark?: React.ReactNode; className?: string }) {
  return (
    <CardChip shrink className={className}>
      <span className="inline-flex min-w-0 items-center gap-1">
        {mark ? <span className="flex shrink-0">{mark}</span> : null}
        <OverflowFadeText className="min-w-0 max-w-36">{place}</OverflowFadeText>
      </span>
    </CardChip>
  );
}

/** A task's due date with its calendar, both in the tone of how near it is. */
export function DueFact({
  due,
  tone,
  label,
  control,
  className,
}: {
  due: string;
  tone?: TaskFacts["dueTone"];
  label?: string;
  control?: TaskControls["due"];
  className?: string;
}) {
  const mark = (
    <span
      className={cn(
        "inline-flex items-center gap-1",
        tone === "overdue" ? "text-state-failed" : tone === "soon" && "text-state-waiting",
      )}
    >
      <CalendarDays aria-hidden="true" />
      <TaskDue due={due} tone={tone} label={label} />
    </span>
  );
  return (
    <CardChip controlled={Boolean(control)} className={className}>
      {control ? control(mark) : mark}
    </CardChip>
  );
}
