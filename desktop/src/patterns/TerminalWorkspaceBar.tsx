import { SquareTerminal } from "lucide-react";
import { type ReactNode } from "react";
import { Button } from "../controls/Button";
import { Text } from "../display/Text";
import { StateMark } from "../display/StateMark";
import { FramedBar } from "../layout/FramedBar";
import { Separator } from "../layout/Separator";

export type TerminalPaneBarProps = {
  title: string;
  state?: "idle" | "working" | "blocked" | "unknown";
  focused?: boolean;
  onFocusPane?: () => void;
  children?: ReactNode;
};

/** A terminal split owns its header rule. SplitHandle draws the seam between siblings. */
export function TerminalPaneBar({
  title,
  state,
  focused,
  onFocusPane,
  children,
}: TerminalPaneBarProps) {
  const content = (
    <>
      <span
        data-slot="terminal-pane-mark"
        className="grid size-4 shrink-0 place-items-center text-cream-muted"
      >
        {state === "blocked" ? (
          <StateMark kind="waiting" />
        ) : state === "working" ? (
          <StateMark kind="working" />
        ) : (
          <SquareTerminal aria-hidden className="size-4" />
        )}
      </span>
      <Text
        as="span"
        size="meta"
        tone={focused ? "bright" : "default"}
        full={title}
        className="min-w-0"
      >
        {title}
      </Text>
    </>
  );
  return (
    <>
      <FramedBar
        data-terminal-pane-bar=""
        size="tools"
        className="gap-1 px-1"
        start={
          onFocusPane ? (
            <Button
              variant="quiet"
              justify="start"
              shrink
              aria-label={`Focus ${title}`}
              aria-pressed={focused}
              className="max-w-full gap-2 overflow-hidden px-2"
              onClick={onFocusPane}
            >
              {content}
            </Button>
          ) : (
            <span className="flex min-w-0 items-center gap-2 overflow-hidden border border-transparent px-2">
              {content}
            </span>
          )
        }
      >
        {children && (
          <div className="flex shrink-0 items-center gap-1">{children}</div>
        )}
      </FramedBar>
      <Separator />
    </>
  );
}
