import React from "react";
import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetFooter,
  BottomSheetHeader,
  BottomSheetTitle,
  Button,
  FormFactorProvider,
  Text,
} from "../../../src";

export const meta = {
  name: "BottomSheet",
  file: "overlays/BottomSheet.tsx",
  about:
    "A phone's sheet: it rises over the scrim, rests at half the screen or all of it, and closes when dragged down past its lowest rest.",
  order: 130,
};

function BottomSheetDemo() {
  const [open, setOpen] = React.useState(false);
  return (
    <FormFactorProvider value="touch" scope="local">
      <Button onClick={() => setOpen(true)}>Open sheet</Button>
      <BottomSheet open={open} onOpenChange={setOpen} detents={[0.5, 1]}>
        <BottomSheetHeader>
          <BottomSheetTitle>Harbor</BottomSheetTitle>
        </BottomSheetHeader>
        <BottomSheetBody>
          <Text size="body" tone="muted" wrap>
            Drag the bar up to see all of it, or down to close it.
          </Text>
        </BottomSheetBody>
        <BottomSheetFooter>
          <Button variant="quiet" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => setOpen(false)}>
            Join
          </Button>
        </BottomSheetFooter>
      </BottomSheet>
    </FormFactorProvider>
  );
}

export default function Example() {
  return <BottomSheetDemo />;
}
