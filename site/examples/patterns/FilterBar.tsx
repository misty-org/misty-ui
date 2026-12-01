import { FilterBar, FilterChip, PriorityMark } from "../../../src";

export const meta = {
  name: "FilterBar",
  file: "patterns/FilterBar.tsx",
  about: "",
  wide: true,
  order: 23,
};

export default function Example() {
  return (
    <FilterBar onClear={() => undefined}>
      <FilterChip
        icon={<PriorityMark priority="high" bare />}
        subject="Priority"
        operator="any"
        operators={[
          { value: "any", label: "is any of" },
          { value: "none", label: "is none of" },
        ]}
        onOperator={() => undefined}
        value="Urgent, High"
        onRemove={() => undefined}
      />
    </FilterBar>
  );
}
