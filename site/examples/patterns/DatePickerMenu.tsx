import React from "react";
import { DatePickerMenu, MenuTrigger, Popover, PopoverContent, PopoverTrigger, dayLabel } from "../../../desktop/src";

export const meta = {
  name: "DatePickerMenu",
  file: "patterns/DatePicker.tsx",
  about: "",
  wide: false,
  order: 18,
};

function DatePickerDemo() {
  const [due, setDue] = React.useState("");
  const [open, setOpen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <MenuTrigger label="Due" value={due ? dayLabel(due) : "None"} />
      </PopoverTrigger>
      <PopoverContent kind="flush" size="sm" align="start">
        <DatePickerMenu
          value={due}
          label="Due date"
          placeholder="Set due date…"
          onChange={(day) => {
            setDue(day);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export default function Example() {
  return <DatePickerDemo />;
}
