import React from "react";
import { DisclosureButton, Text } from "../../../desktop/src";

export const meta = {
  name: "DisclosureButton",
  file: "controls/DisclosureButton.tsx",
  about: "",
  wide: false,
  order: 5,
};

const column = "grid gap-3";

function DisclosureDemo() {
  const [open, setOpen] = React.useState(false);
  return (
    <div className={column}>
      <DisclosureButton open={open} onClick={() => setOpen(!open)}>
        More settings
      </DisclosureButton>
      {open ? (
        <Text size="meta" tone="muted">
          Dictation language
        </Text>
      ) : null}
    </div>
  );
}

export default function Example() {
  return <DisclosureDemo />;
}
