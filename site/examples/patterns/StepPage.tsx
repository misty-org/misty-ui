import { Button, Field, Input, StepPage } from "../../../desktop/src";

export const meta = { name: "StepPage", file: "patterns/StepPage.tsx", about: "", wide: true, order: 22 };

export default function Example() {
  return (
    <div className="h-120 overflow-hidden rounded-lg border border-charcoal-border">
      <StepPage
        label="Setup steps"
        steps={3}
        current={1}
        onBack={() => undefined}
        title="Create your Space"
        line="A Space holds the chats, tasks and files you share. It can be just for you."
        actions={
          <>
            <Button size="lg">Join with an invite</Button>
            <Button variant="primary" size="lg">
              Create Space
            </Button>
          </>
        }
      >
        <Field label="Name" hint="Such as your team or your project">
          <Input />
        </Field>
      </StepPage>
    </div>
  );
}
