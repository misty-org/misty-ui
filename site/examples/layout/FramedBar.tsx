import { ChevronLeft, Settings2 } from "lucide-react";
import { Button, FramedBar, IconButton, SearchField, Surface, Text } from "../../../desktop/src";

export const meta = {
  name: "FramedBar",
  file: "layout/FramedBar.tsx",
  about: "A FramedPage's 54px toolbar row and its 45px tools row.",
  wide: true,
  order: 7,
};

export default function Example() {
  return (
    <Surface tone="sidebar" radius="lg" className="overflow-hidden">
      <FramedBar
        aria-label="Tasks"
        start={<SearchField containerClassName="w-72" aria-label="Search tasks" placeholder="Search" />}
      >
        <Button variant="primary">
          New task
        </Button>
      </FramedBar>
      <FramedBar
        size="tools"
        start={
          <>
            <IconButton label="Back">
              <ChevronLeft />
            </IconButton>
            <Text size="control" tone="muted">
              Documents
            </Text>
          </>
        }
      >
        <IconButton label="View options">
          <Settings2 />
        </IconButton>
      </FramedBar>
    </Surface>
  );
}
