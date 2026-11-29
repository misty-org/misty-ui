import { AgentFace, AgentWorkCover } from "../../../src";

export const meta = {
  name: "AgentWorkCover",
  file: "patterns/AgentWorkCover.tsx",
  about: "A page while agents work in it: their glow, the person's input held, and the bar with Speed up, Take over and Stop on hover.",
  wide: true,
  order: 40,
};

export default function Example() {
  return (
    <div className="relative h-72 rounded-xl hairline-outline">
      <AgentWorkCover
        agents={[
          { id: "otto", name: "Otto", tone: "teal", doing: "Adding the kick", face: <AgentFace size="sm" tone="teal">OT</AgentFace> },
          { id: "ada", name: "Ada", tone: "pink", doing: "Adding hi-hats", face: <AgentFace size="sm" tone="pink">AD</AgentFace> },
        ]}
        fast={false}
        onTakeOver={() => {}}
        onStop={() => {}}
        onSpeedUp={() => {}}
      />
    </div>
  );
}
