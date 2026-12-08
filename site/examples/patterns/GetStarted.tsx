import { Bot, Box, ListTodo, MessageSquare } from "lucide-react";
import { GetStarted } from "../../../src";

export const meta = {
  name: "GetStarted",
  file: "patterns/GetStarted.tsx",
  about: "",
  wide: true,
  order: 12,
};

export default function Example() {
  return (
    <GetStarted
      onHide={() => undefined}
      steps={[
        { id: "agent", label: "Make an agent", icon: Bot, status: "done", onSelect: () => undefined },
        { id: "chat", label: "Chat with your agent", icon: MessageSquare, status: "in_progress", onSelect: () => undefined },
        { id: "artifact", label: "Add to artifacts", icon: Box, status: "in_review", onSelect: () => undefined },
        { id: "task", label: "Give a task to an agent", icon: ListTodo, status: "todo", onSelect: () => undefined },
      ]}
    />
  );
}
