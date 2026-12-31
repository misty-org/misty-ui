import React from "react";
import {
  AtSign,
  FileText,
  Mic,
  Paperclip,
  RefreshCw,
} from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  Button,
  ComposerAttachment,
  ComposerStatusRow,
  IconButton,
  MessageComposer,
  MessageComposerSend,
} from "../../../desktop/src";

export const meta = {
  name: "MessageComposer · MessageComposerSend · ComposerStatusRow · ComposerAttachment",
  file: "patterns/MessageComposer.tsx",
  about: "",
  wide: true,
  order: 8,
};

function ComposerDemo() {
  const [text, setText] = React.useState("");
  return (
    <div className="grid gap-4">
      <MessageComposer
        inputProps={{
          value: text,
          onChange: (event) => setText(event.target.value),
          placeholder: "Ask anything",
          "aria-label": "Message",
        }}
        items={[
          { id: "attach", icon: Paperclip, label: "Attach", priority: 2 },
          { id: "mention", icon: AtSign, label: "Mention", priority: 1 },
        ]}
        end={
          <>
            <IconButton label="Voice input">
              <Mic />
            </IconButton>
            <MessageComposerSend label="Send" disabled={!text} />
          </>
        }
      />
      <MessageComposer
        variant="card"
        inputProps={{
          placeholder: "While a reply runs",
          "aria-label": "Message (card)",
        }}
        context={
          <ComposerAttachment
            icon={FileText}
            name="Quarterly plan.pdf"
            onRemove={() => undefined}
          />
        }
        status={
          <>
          <ComposerStatusRow
            icon={RefreshCw}
            label="Agent status"
            actions={<Button size="sm">Answer</Button>}
          >
            Waiting for your answer
          </ComposerStatusRow>
          <ComposerStatusRow
            face={
              <Avatar size="glyph">
                <AvatarFallback>AN</AvatarFallback>
              </Avatar>
            }
            label="Queued"
            actions={<Button size="sm">Run it here</Button>}
          >
            Then draft the launch email from those notes
          </ComposerStatusRow>
          </>
        }
      />
    </div>
  );
}

export default function Example() {
  return <ComposerDemo />;
}
