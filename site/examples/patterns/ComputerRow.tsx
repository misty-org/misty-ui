import { AgentFace, ComputerRow, ListRow, MemberAgentRow } from "../../../src";

export const meta = {
  name: "ComputerRow",
  file: "patterns/home/ComputerRow.tsx",
  about: "A member's computers on a home, with what runs on each under it.",
  wide: false,
  order: 127,
};

export default function Example() {
  return (
    <div className="grid max-w-md gap-0.5">
      <ComputerRow platform="mac" name="MacBook Pro" line="Main computer">
        <MemberAgentRow
          face={<AgentFace size="xs" mark="engine:claude" />}
          name="Pricing audit"
          state="working"
          doing="Reading the price sheets"
          onOpen={() => {}}
        />
        <ListRow label="fix-home" description="misty" />
      </ComputerRow>
      <ComputerRow platform="windows" name="Studio PC" line="1 run" />
      <ComputerRow platform="phone" name="iPhone" line="Asleep" asleep />
    </div>
  );
}
