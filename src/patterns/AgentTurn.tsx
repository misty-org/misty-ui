import type { ComponentProps, ReactNode } from "react";

import { cn } from "../class_names";
import { Surface } from "../display/Surface";
import { Text } from "../display/Text";
import { OverflowFadeText } from "../layout/OverflowFadeText";
import { MessageBar, MessageFrame, MessageTime } from "./MessageFrame";

/**
 * One message in a conversation with an agent. An agent's own (`variant="turn"`) is its work at
 * full width and nothing else: the chat already says which agent it is with, so no reply repeats
 * its face or name. A person's (`variant="prompt"`) is a quiet card, at the right when it is the
 * reader's own (`outgoing`), and under their face and name when it is someone else's. The time and
 * the tools share one `MessageBar` under the message, seen only while the message is in use.
 */
export function AgentTurn({
  avatar,
  name,
  badge,
  time,
  timeFull,
  dateTime,
  variant = "turn",
  outgoing = false,
  tools,
  ready = true,
  children,
  className,
  ...props
}: Omit<ComponentProps<typeof MessageFrame>, "children"> & {
  /** Another person's small face, before their name. Only for a prompt that isn't `outgoing`. */
  avatar?: ReactNode;
  /** A small mark after another person's name. */
  badge?: ReactNode;
  /** When it was said, as the bar reads it: "3:45 PM", with the day before it when it isn't today. */
  time: string;
  /** The same moment in full, for its tooltip. */
  timeFull?: string;
  /** The moment as an ISO string, for `<time>`. */
  dateTime: string;
  /** `"turn"` for an agent's work, `"prompt"` for what a person asked. */
  variant?: "turn" | "prompt";
  /** The message's `MessageTools`. */
  tools?: ReactNode;
  /** Defer the entire message, including the sender and spacing, until content is ready. */
  ready?: boolean;
  children: ReactNode;
}) {
  if (!ready) return null;
  const prompt = variant === "prompt";
  const end = prompt && outgoing;
  return (
    <MessageFrame
      name={name}
      outgoing={outgoing}
      className={cn(
        "mx-auto flex w-full max-w-209 flex-col px-4 pt-3",
        end && "items-end",
        prompt && !end && "items-start",
        className,
      )}
      {...props}
    >
      {prompt && !end ? (
        <div className="mb-2 flex min-w-0 max-w-full items-center gap-2">
          {avatar ? <span className="flex shrink-0 items-center">{avatar}</span> : null}
          <OverflowFadeText className="min-w-0 shrink">
            <Text bare size="control" weight="semibold" tone="bright">
              {name}
            </Text>
          </OverflowFadeText>
          {badge}
        </div>
      ) : null}
      {prompt ? (
        <Surface
          tone="card"
          radius="xl"
          className="min-w-0 max-w-[min(86%,68ch)] px-4 py-2.5"
        >
          {children}
        </Surface>
      ) : (
        <div className="flex min-w-0 flex-col gap-3">{children}</div>
      )}
      <MessageBar
        place="under"
        end={end}
        time={
          time ? <MessageTime time={time} timeFull={timeFull} dateTime={dateTime} /> : undefined
        }
      >
        {tools}
      </MessageBar>
    </MessageFrame>
  );
}
