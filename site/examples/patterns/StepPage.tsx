import { Cpu } from "lucide-react";
import { Button, StepPage, Text } from "../../../src";

export const meta = { name: "StepPage", file: "patterns/StepPage.tsx", about: "", wide: true, order: 22 };

export default function Example() {
  return (
    <div className="h-120 overflow-hidden rounded-lg border border-charcoal-border">
      <StepPage
        label="Setup"
        steps={3}
        current={1}
        onBack={() => undefined}
        icon={<Cpu />}
        title="Pick your default engine"
        actions={
          <Button variant="primary" size="lg">
            Continue
          </Button>
        }
      >
        <Text wrap size="page" tone="muted" className="text-center">
          It does Misty's own work, such as reading pages.
        </Text>
      </StepPage>
    </div>
  );
}
