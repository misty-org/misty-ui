import React from "react";
import { Button, FormFactorProvider, Surface, Text, WorkspaceOverlay } from "../../../desktop/src";

export const meta = {
  name: "WorkspaceOverlay",
  file: "overlays/WorkspaceOverlay.tsx",
  about: "",
  wide: false,
  order: 13,
};

function WorkspaceOverlayDemo({ label }: { label: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>{label}</Button>
      <WorkspaceOverlay
        open={open}
        ariaLabel="Settings"
        size="compact"
        onClose={() => setOpen(false)}
      >
        <Surface tone="page" radius="xl" edge="hairline" className="grid w-96 gap-3 p-6">
          <Text size="title" weight="semibold">
            Settings
          </Text>
          <Text size="meta" tone="muted">
            Press Escape or click outside to close.
          </Text>
        </Surface>
      </WorkspaceOverlay>
    </>
  );
}

export default function Example() {
  return (
    <div className="flex gap-2">
      <WorkspaceOverlayDemo label="Open workspace overlay" />
      <FormFactorProvider value="touch" scope="local">
        <WorkspaceOverlayDemo label="Open on a phone" />
      </FormFactorProvider>
    </div>
  );
}
