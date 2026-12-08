import React from "react";
import { Bot, Plus, UserRound } from "lucide-react";
import { EmptyState, Surface } from "../../../src";

export const meta = {
  name: "EmptyState starters",
  file: "feedback/StateView.tsx",
  about: "",
  wide: false,
  order: 1,
};

export default function Example() {
  return (
    <Surface
      tone="page"
      edge="hairline"
      radius="lg"
      className="relative h-80 overflow-hidden"
    >
      <EmptyState
        title="Start your first project"
        starters={[
          {
            label: "Make an agent",
            icon: Bot,
            onClick: () => undefined,
          },
          {
            label: "Start an empty project",
            icon: Plus,
            onClick: () => undefined,
          },
          {
            label: "Give a task to an agent",
            icon: UserRound,
            onClick: () => undefined,
          },
        ]}
      />
    </Surface>
  );
}
