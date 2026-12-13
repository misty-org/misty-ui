import { Pin } from "lucide-react";
import { AgentFace, MenuItem, ThreadBranch, ThreadRow } from "../../../src";

export const meta = {
  name: "ThreadRow · ThreadBranch",
  file: "patterns/home/ThreadRow.tsx",
  about: "Agent threads on a home, and a channel with its open threads under it.",
  wide: false,
  order: 126,
};

const hourAgo = Date.now() - 60 * 60 * 1000;

export default function Example() {
  return (
    <div className="grid max-w-md gap-0.5">
      <ThreadRow
        face={<AgentFace size="xs" mark="engine:claude" />}
        title="Pricing audit"
        line="#research, run by Ana on MacBook Pro"
        state="waiting"
        stateLabel="Needs your approval"
        onOpen={() => {}}
        menu={<MenuItem icon={Pin} label="Pin" />}
      />
      <ThreadRow
        face={<AgentFace size="xs" mark="engine:codex" />}
        title="Launch notes"
        line="#writing"
        unread
        state="results"
        onOpen={() => {}}
      />
      <ThreadRow
        face={<AgentFace size="xs" tone="violet">Pa</AgentFace>}
        title="Weekly report"
        line="#ops"
        at={hourAgo}
        onOpen={() => {}}
      />
      <ThreadRow
        face={<AgentFace size="xs" mark="engine:claude" />}
        title="#design"
        state="working"
        onOpen={() => {}}
      />
      <ThreadBranch label="Threads in #design">
        <ThreadRow
          face={<AgentFace size="xs" mark="engine:claude" />}
          title="Home page sketches"
          state="working"
          stateLabel="Working on MacBook Pro"
          onOpen={() => {}}
        />
        <ThreadRow
          face={<AgentFace size="xs" mark="engine:claude" />}
          title="Icon review"
          state="failed"
          onOpen={() => {}}
        />
      </ThreadBranch>
    </div>
  );
}
