import { useState } from "react";
import { WorkbenchSetupGuide, Surface, Button } from "../../../desktop/src";

export const meta = {
  name: "WorkbenchSetupGuide",
  file: "navigation/onboarding/WorkbenchOnboarding.tsx",
  about: "Open the first incomplete step or dismiss this sidebar entry.",
  wide: false,
  order: 19,
};

export default function Example() {
  const [dismissed, setDismissed] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <Surface tone="sidebar" className="w-72 p-2">
      {dismissed || done ? (
        <Button
          onClick={() => {
            setDismissed(false);
            setDone(false);
          }}
        >
          Reset checklist
        </Button>
      ) : (
        <WorkbenchSetupGuide
          ready
          dismissed={false}
          onHide={() => setDismissed(true)}
          steps={[
            {
              id: "engine",
              name: "Choose your default agent",
              description: "Pick the CLI to use for new sessions.",
              action: "Use local CLI",
              done: true,
              onSelect: () => {},
            },
            {
              id: "project",
              name: "Explore Projects",
              description: "Open the project directory.",
              action: "Mark reviewed",
              done,
              onSelect: () => setDone(true),
            },
          ]}
        />
      )}
    </Surface>
  );
}
