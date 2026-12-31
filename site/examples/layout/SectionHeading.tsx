import React from "react";
import { Plus } from "lucide-react";
import { SectionHeading, TaskStatusMark, Text } from "../../../desktop/src";

export const meta = {
  name: "SectionHeading",
  file: "layout/SectionHeading.tsx",
  about: "",
  wide: false,
  order: 6,
};

function SectionHeadingDemo() {
  const [open, setOpen] = React.useState(true);
  return (
    <div className="grid">
      <SectionHeading
        title="Pinned"
        count={3}
        open={open}
        onOpenChange={setOpen}
        action={{ label: "Add", icon: Plus, onSelect: () => undefined }}
      />
      {open ? (
        <Text size="control" tone="muted" className="px-2">
          Rows go here
        </Text>
      ) : null}
      <SectionHeading title="In review" count={2} mark={<TaskStatusMark status="in_review" bare />} />
    </div>
  );
}

export default function Example() {
  return <SectionHeadingDemo />;
}
