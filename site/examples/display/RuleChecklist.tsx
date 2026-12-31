import { RuleChecklist } from "../../../desktop/src";

export const meta = { name: "RuleChecklist", file: "display/RuleChecklist.tsx", about: "", wide: false, order: 40 };

export default function Example() {
  return (
    <RuleChecklist
      label="Password rules"
      rules={[
        { label: "At least 8 characters", met: true },
        { label: "A lowercase letter", met: true },
        { label: "A special character", met: false },
      ]}
    />
  );
}
