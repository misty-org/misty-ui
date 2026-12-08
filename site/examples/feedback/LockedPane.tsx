import { Button, LockedPane } from "../../../src";

export const meta = { name: "LockedPane", file: "feedback/LockedPane.tsx", about: "", wide: false, order: 5 };

export default function Example() {
  return (
    <div className="relative h-56 overflow-hidden">
      <LockedPane
        title="You must sign in to Claude Code to use this channel"
        marks={["misty", "engine:claude"]}
      >
        <Button size="md">Sign in to Claude Code</Button>
      </LockedPane>
    </div>
  );
}
