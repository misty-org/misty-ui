import { useState } from "react";
import { WorkbenchFirstBot, Surface, Button, Text } from "../../../src";
export const meta = {
  name: "WorkbenchFirstBot",
  file: "navigation/onboarding/WorkbenchOnboarding.tsx",
  about: "The first-bot card with a quieter action for later launches.",
  wide: false,
  order: 20,
};
export default function Example() {
  const [first, setFirst] = useState(true);
  const [started, setStarted] = useState(false);
  return (
    <Surface tone="sidebar" className="flex w-72 flex-col gap-2 py-2">
      {started ? (
        <Text size="meta">Creation requested</Text>
      ) : (
        <WorkbenchFirstBot
          pitch={first}
          onNewBot={() => setStarted(true)}
          onSkip={() => setFirst(false)}
        />
      )}
      {(!first || started) && (
        <Button
          onClick={() => {
            setFirst(true);
            setStarted(false);
          }}
        >
          Show first launch
        </Button>
      )}
    </Surface>
  );
}
