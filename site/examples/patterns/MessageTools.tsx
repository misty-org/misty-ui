import { Copy, MessagesSquare, Reply, SmilePlus, ThumbsUp, Trash2, Volume2 } from "lucide-react";
import { ChannelMessage, ChannelMessageText, MessageTools } from "../../../src";

export const meta = {
  name: "MessageTools",
  file: "patterns/MessageTools.tsx",
  about: "One bar for every message, a person's or an agent's: what a tool does differs, never where it sits.",
  wide: true,
  order: 10,
};

const noop = () => undefined;

export default function Example() {
  return (
    <div className="grid gap-2 pt-6">
      <ChannelMessage
        name="Ana"
        time="9:41"
        dateTime="2026-11-30T09:41:00"
        active
        tools={
          <MessageTools
            tools={[
              { id: "react", icon: SmilePlus, label: "Add reaction", quick: true, onSelect: noop },
              { id: "reply", icon: Reply, label: "Reply", quick: true, onSelect: noop },
              { id: "thread", icon: MessagesSquare, label: "Create thread", quick: true, onSelect: noop },
              { id: "copy", icon: Copy, label: "Copy text", onSelect: noop },
              { id: "delete", icon: Trash2, label: "Delete message", danger: true, onSelect: noop },
            ]}
          />
        }
      >
        <ChannelMessageText>Can you check the pricing page?</ChannelMessageText>
      </ChannelMessage>
      <ChannelMessage
        name="Scout"
        time="9:42"
        dateTime="2026-11-30T09:42:00"
        tools={
          <MessageTools
            tools={[
              { id: "reply", icon: Reply, label: "Reply", quick: true, onSelect: noop },
              { id: "copy", icon: Copy, label: "Copy text", onSelect: noop },
              { id: "read", icon: Volume2, label: "Read aloud", onSelect: noop },
              { id: "good", icon: ThumbsUp, label: "Good response", pressed: true, onSelect: noop },
            ]}
          />
        }
      >
        <ChannelMessageText>Done: two prices were out of date, both fixed.</ChannelMessageText>
      </ChannelMessage>
    </div>
  );
}
