import React from "react";
import { OptionSelect, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../desktop/src";

export const meta = {
  name: "OptionSelect · Select",
  file: "controls/OptionSelect.tsx · Select.tsx",
  about: "",
  wide: false,
  order: 17,
};

const column = "grid gap-3";

function SelectDemo() {
  const [value, setValue] = React.useState("week");
  return (
    <div className={column}>
      <OptionSelect
        aria-label="Start of week"
        value={value}
        onValueChange={setValue}
        options={[
          { value: "week", label: "Monday" },
          { value: "sunday", label: "Sunday" },
          { value: "saturday", label: "Saturday" },
        ]}
      />
      <Select value={value} onValueChange={setValue}>
        <SelectTrigger aria-label="Start of week (parts)">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="week" label="Monday" />
          <SelectItem value="sunday" label="Sunday" />
          <SelectItem value="saturday" label="Saturday" />
        </SelectContent>
      </Select>
    </div>
  );
}

export default function Example() {
  return <SelectDemo />;
}
