import * as React from "react";
import { Pressable } from "../../controls/Pressable";
import { Text } from "../../display/Text";
import { Popover, PopoverAnchor, PopoverContent } from "../../overlays/Popover";

/** One thing a task mark stands for, listed when the mark is hovered: a subtask, a pull request. */
export type TaskHoverItem = {
  id: string;
  /** What it is at a glance, drawn bare at the glyph size: a `TaskStatusMark`, a `PullRequestMark`. */
  mark?: React.ReactNode;
  label: string;
  /** Opens it. Left out, the row only reads. */
  onSelect?: () => void;
};

const openAfterMs = 350;
const closeAfterMs = 150;

/**
 * What a task's mark counts, listed while the mark is hovered, as Kaneo's cards show a task's
 * subtasks and pull requests: a small list popup beside the mark, each row its own mark and name,
 * pressing one opening it. It never takes focus, so hovering past a card leaves the board as it
 * was, and it closes as the pointer leaves both the mark and the list. The mark also takes focus,
 * opening the list from the keyboard, and a press on it runs `onPress`. With no `items` it draws
 * the mark alone. Only for marks on a `TaskRow` or `TaskCard`; a menu of actions is a DropdownMenu.
 */
export function TaskHoverList({
  items,
  label,
  onPress,
  children,
}: {
  items?: ReadonlyArray<TaskHoverItem>;
  /** What the mark says, as the anchor's accessible name ("2 of 4 subtasks done"). */
  label?: string;
  /** A press on the mark itself, such as opening the task it sits on. */
  onPress?: () => void;
  children: React.ReactElement;
}) {
  const [open, setOpen] = React.useState(false);
  const timer = React.useRef<number | undefined>(undefined);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);
  if (!items?.length) return children;
  const later = (next: boolean) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), next ? openAfterMs : closeAfterMs);
  };
  const stay = () => window.clearTimeout(timer.current);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <span
          role="button"
          tabIndex={0}
          aria-label={label}
          aria-haspopup="true"
          aria-expanded={open}
          data-reorder-ignore=""
          className="pointer-events-auto inline-flex cursor-pointer rounded-sm outline-none focus-visible:bg-control-hover"
          onPointerEnter={() => later(true)}
          onPointerLeave={() => later(false)}
          onFocus={() => later(true)}
          onBlur={() => later(false)}
          onClick={(event) => {
            event.stopPropagation();
            onPress?.();
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            event.stopPropagation();
            setOpen(true);
          }}
        >
          {children}
        </span>
      </PopoverAnchor>
      <PopoverContent
        kind="list"
        size="sm"
        side="bottom"
        align="end"
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onPointerEnter={stay}
        onPointerLeave={() => later(false)}
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
        onContextMenu={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        {items.map((item) => {
          const inner = (
            <>
              {item.mark ? <span className="flex shrink-0">{item.mark}</span> : null}
              <Text size="control" className="min-w-0 flex-1">
                {item.label}
              </Text>
            </>
          );
          return item.onSelect ? (
            <Pressable
              key={item.id}
              wash="control"
              onClick={() => {
                setOpen(false);
                item.onSelect?.();
              }}
              className="flex h-8 min-w-0 items-center gap-2 rounded-md px-2"
            >
              {inner}
            </Pressable>
          ) : (
            <div key={item.id} className="flex h-8 min-w-0 items-center gap-2 px-2">
              {inner}
            </div>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}
