import { ArrowUp, Copy, MessageSquarePlus, Pencil, Reply } from "lucide-react";
import { AgentTurn, ApprovalActions, ApprovalCard, approvalChoices, Input, MessageTools, Text, ToolList, ToolRow, TurnFold } from "../../../desktop/src";

export const meta = {
  name: "AgentTurn",
  file: "patterns/AgentTurn.tsx",
  about: "What a person asked, and the agent's work. The time and the tools show while a message is hovered, as on the second one here.",
  wide: true,
  order: 1,
};

const edit = { id: "edit", icon: Pencil, label: "Edit and send again", quick: true, onSelect: () => undefined };
const copy = { id: "copy", icon: Copy, label: "Copy text", quick: true, onSelect: () => undefined };

const reply = { id: "reply", icon: Reply, label: "Reply", quick: true, onSelect: () => undefined };
const thread = { id: "thread", icon: MessageSquarePlus, label: "New thread from this", quick: true, onSelect: () => undefined };
const start = { id: "start", icon: ArrowUp, label: "Scroll to its start", quick: true, onSelect: () => undefined };

export default function Example() {
  const choices = approvalChoices([
    { kind: "allow_once", label: "Allow once" },
    { kind: "reject_once", label: "Deny" },
  ]);
  return (
    <div className="grid gap-2">
      <AgentTurn
        variant="prompt"
        outgoing
        name="You"
        time="2:31 PM"
        dateTime="2026-12-28T14:31:00Z"
        tools={<MessageTools tools={[edit, copy]} />}
      >
        <Text size="body">Move the scratch files to Trash, keeping .git intact.</Text>
      </AgentTurn>
      <AgentTurn
        name="Claude Code"
        time="2:32 PM"
        dateTime="2026-12-28T14:32:00Z"
        active
        tools={<MessageTools tools={[reply, thread, copy, start]} />}
      >
        <Text size="body">
          I&apos;ll check what&apos;s in the directory before removing anything, leaving .git untouched.
        </Text>
        <TurnFold summary="Ran a command, checked git status" open={false} onToggle={() => undefined} />
        <ToolList label="Failed step" plain>
          <li>
            <ToolRow
              kind="delete"
              name="Failed trashing"
              target=".gitignore"
              meta="Tried 2×"
              state="failed"
              under="This run's Misty tool token is no longer valid."
            />
          </li>
        </ToolList>
        <ApprovalCard
          kind="command"
          title="Run a command"
          prompt="Bash: /usr/bin/trash -v content data src tests package.json README.md"
          actions={<ApprovalActions choices={choices} disabled={false} onChoose={() => undefined} />}
        >
          <Input wide aria-label="Why not" placeholder="Say why, then deny" />
        </ApprovalCard>
      </AgentTurn>
    </div>
  );
}
