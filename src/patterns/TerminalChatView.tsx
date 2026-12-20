// Adapted from Orca's terminal-pane native chat view. Copyright (c) 2026 Lovecast Inc. MIT, see NOTICE.
import { MessagesSquare, SquareTerminal, WandSparkles } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { Button } from "../controls/Button";
import { ChoiceGroup } from "../controls/ChoiceGroup";
import { Text } from "../display/Text";

export type TerminalPresentation = "auto" | "terminal" | "chat";

export type TerminalViewSwitchProps = {
  value: TerminalPresentation;
  onChange: (value: TerminalPresentation) => void;
  /** A missing session or a prompt requiring input keeps Chat unavailable. */
  unavailable?: string;
};

/** Select the presentation of a single terminal pane without replacing its session. */
export function TerminalViewSwitch({
  value,
  onChange,
  unavailable,
}: TerminalViewSwitchProps) {
  return (
    <ChoiceGroup<TerminalPresentation>
      label="Terminal view"
      value={value}
      onChange={onChange}
      track="well"
      options={[
        { value: "auto", label: "Auto", icon: WandSparkles, iconOnly: true },
        {
          value: "terminal",
          label: "Terminal",
          icon: SquareTerminal,
          iconOnly: true,
        },
        {
          value: "chat",
          label: "Chat",
          icon: MessagesSquare,
          iconOnly: true,
          disabled: Boolean(unavailable),
          reason: unavailable,
        },
      ]}
    />
  );
}

export type TerminalChatViewProps = {
  /** The workspace header already provides the title and terminal switch. */
  embedded?: boolean;
  title: string;
  agent: string;
  messages: readonly { role: "user" | "assistant"; text: string }[];
  /** Return to the same live PTY for all input, including approvals. */
  onTerminal: () => void;
};

/** A local, read-only transcript. Terminal output is never interpreted as HTML or as commands. */
export function TerminalChatView({
  embedded,
  title,
  agent,
  messages,
  onTerminal,
}: TerminalChatViewProps) {
  const list = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, []);
  return (
    <section
      data-slot="terminal-chat"
      aria-label="Saved agent chat"
      className="flex h-full min-h-0 min-w-0 flex-col"
    >
      {embedded ? (
        <span className="sr-only">
          {title}. Saved in Misty. Select Terminal for live output.
        </span>
      ) : (
        <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2 px-3 py-2">
          {/* Wrap the resume button onto its own row before it squeezes the transcript heading. */}
          <div className="min-w-0 grow basis-40">
            <Text size="control" weight="semibold" tone="bright" full={title}>
              {title}
            </Text>
            <Text size="meta" tone="muted" wrap>
              Saved in Misty. Continue in the terminal for live output.
            </Text>
          </div>
          <Button
            variant="secondary"
            icon={SquareTerminal}
            onClick={onTerminal}
          >
            Back to terminal
          </Button>
        </div>
      )}
      <div
        ref={list}
        className="misty-scrollbar-stable min-h-0 min-w-0 flex-1 select-text overflow-y-auto px-3 py-2"
      >
        <ol className="mx-auto flex max-w-3xl flex-col gap-4">
          {messages.map(({ role, text }, index) => (
            <li
              key={index}
              className={
                role === "user"
                  ? "flex min-w-0 max-w-full flex-col gap-1 self-end"
                  : "flex min-w-0 flex-col gap-1"
              }
            >
              <Text
                size="meta"
                weight="semibold"
                className={role === "user" ? "self-end" : undefined}
                tone={role === "user" ? "muted" : "bright"}
              >
                {role === "user" ? "You" : agent}
              </Text>
              <Text size="body" className="whitespace-pre-wrap" wrap>
                {text}
              </Text>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
