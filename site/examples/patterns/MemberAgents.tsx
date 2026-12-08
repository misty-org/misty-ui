import {
  AgentFace,
  Avatar,
  AvatarFallback,
  MemberAgentRow,
  MemberAgents,
  MemberGroupHeading,
  MemberList,
  MemberRow,
} from "../../../src";

export const meta = {
  name: "MemberAgents · MemberAgentRow",
  file: "patterns/channel/MemberList.tsx",
  about: "A member's agents at work in this Space, set in under their row in the member list.",
  order: 14,
};

export default function Example() {
  return (
    <div className="h-96 w-64 overflow-hidden rounded-lg border border-charcoal-border">
      <MemberList label="Members">
        <MemberGroupHeading title="Online" count={2} />
        <MemberRow
          avatar={
            <Avatar tone="blue">
              <AvatarFallback>A</AvatarFallback>
            </Avatar>
          }
          name="Ada"
          presence="online"
          line="Reviewing the gallery"
        />
        <MemberAgents>
          <MemberAgentRow
            face={<AgentFace size="xs" mark="engine:claude" />}
            name="Scout"
            state="working"
            doing="Writing the launch plan"
            onOpen={() => {}}
          />
          <MemberAgentRow
            face={<AgentFace size="xs" tone="violet">Pa</AgentFace>}
            name="Pager"
            state="waiting"
            doing="Needs Ada"
            onOpen={() => {}}
          />
        </MemberAgents>
        <MemberRow
          avatar={
            <Avatar tone="green">
              <AvatarFallback>G</AvatarFallback>
            </Avatar>
          }
          name="Grace"
          presence="idle"
        />
        <MemberAgents>
          <MemberAgentRow
            face={<AgentFace size="xs" mark="engine:codex" />}
            name="Builder"
            state="results"
            doing="Finished the gallery fixes"
          />
        </MemberAgents>
      </MemberList>
    </div>
  );
}
