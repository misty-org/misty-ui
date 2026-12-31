import { CalendarBlock } from "../../../desktop/src";

export const meta = {
  name: "CalendarBlock",
  file: "patterns/CalendarBlock.tsx",
  about: "One item on a calendar: a soft tint of its color with a solid bar, dimmed once it is over and filled while it is open.",
  wide: false,
  order: 78,
};

export default function Example() {
  return (
    <div className="grid w-48 gap-2">
      <CalendarBlock tone="blue">
        <span className="px-1.5 py-1">Design sync</span>
      </CalendarBlock>
      <CalendarBlock tone="green" selected>
        <span className="px-1.5 py-1 text-charcoal-bg">Draft release memo</span>
      </CalendarBlock>
      <CalendarBlock tone="orange" past>
        <span className="px-1.5 py-1">Release sign-off</span>
      </CalendarBlock>
    </div>
  );
}
