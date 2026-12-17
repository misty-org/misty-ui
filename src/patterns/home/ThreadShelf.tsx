// T3 Code SidebarThreadGroup and Working shelf, adapted to Misty's row metrics.
// MIT © 2026 T3 Tools Inc., 3230a8a3.
import { Folder } from "lucide-react";
import { Children, useId, useState, type ReactNode } from "react";
import { Button } from "../../controls/Button";
import { SectionHeading } from "../../layout/SectionHeading";
import { StateMark, type StateMarkKind } from "../../display/StateMark";
import { Surface } from "../../display/Surface";
import { Text } from "../../display/Text";

export type ThreadShelfProps = {
  title: string;
  count: number;
  kind: "working" | "group" | "project";
  /** Keep all rows discoverable in a long open project folder. */
  previewCount?: number;
  open: boolean;
  onOpenChange(next: boolean): void;
  state?: StateMarkKind;
  stateLabel?: string;
  wakeHint?: string;
  children: ReactNode;
};

/** Folding hides only the rows. A closed group keeps its highest-priority
 * status in the header, and a common wake time is shown just once. */
export function ThreadShelf({
  title,
  count,
  kind,
  previewCount,
  open,
  onOpenChange,
  state,
  stateLabel,
  wakeHint,
  children,
}: ThreadShelfProps) {
  const content = useId();
  const group = kind !== "working";
  const [all, setAll] = useState(false);
  const limit = kind === "project" && previewCount ? previewCount : count;
  const extra = Math.max(0, count - limit);
  return (
    <Surface
      as={group ? "div" : "section"}
      role={group ? "group" : undefined}
      aria-label={title}
      data-thread-shelf={kind}
      tone="none"
      edge="none"
      radius="none"
      className="flex min-w-0 flex-col"
    >
      <SectionHeading
        as={group ? "h3" : "h2"}
        title={title}
        count={count}
        strong={!group}
        open={open}
        controls={content}
        onOpenChange={onOpenChange}
        mark={
          !open && state ? (
            <span aria-hidden={!group || undefined}>
              <StateMark kind={state} label={stateLabel} />
            </span>
          ) : kind === "project" ? (
            <Folder aria-hidden />
          ) : undefined
        }
      />
      {wakeHint && (
        <Text tone="muted" size="meta" className="px-2 pb-1">
          {wakeHint}
        </Text>
      )}
      <div
        id={content}
        hidden={!open}
        className={group ? "min-w-0 pl-3" : "min-w-0"}
      >
        {open ? (
          <div className="flex min-w-0 flex-col gap-0.5">
            {extra && !all
              ? Children.toArray(children).slice(0, limit)
              : children}
            {extra > 0 && (
              <Button
                variant="quiet"
                className="self-start"
                aria-expanded={all}
                onClick={() => setAll(!all)}
              >
                {all ? "Show fewer" : "Show " + extra + " more"}
              </Button>
            )}
          </div>
        ) : null}
      </div>
    </Surface>
  );
}
