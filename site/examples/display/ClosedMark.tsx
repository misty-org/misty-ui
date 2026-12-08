import { ClosedMark, NavList, NavRow, NavRowLabel, StateMark } from "../../../src";

export const meta = {
  name: "ClosedMark",
  file: "display/ClosedMark.tsx",
  about: "A closed thread's lock after its name, its state still at the row's end.",
  wide: false,
  order: 8,
};

export default function Example() {
  return (
    <NavList className="w-72">
      <NavRow hover="fill">
        <NavRowLabel className="min-w-0 flex-1">Launch plan</NavRowLabel>
      </NavRow>
      <NavRow hover="fill">
        <NavRowLabel className="min-w-0 flex-1">Pricing audit</NavRowLabel>
        <ClosedMark />
        <StateMark kind="working" />
      </NavRow>
    </NavList>
  );
}
