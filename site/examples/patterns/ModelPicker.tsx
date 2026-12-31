import React from "react";
import { AgentLogo, ModelPicker } from "../../../desktop/src";

export const meta = {
  name: "ModelPicker",
  file: "patterns/ModelPicker.tsx",
  about: "One button for the agent, its model, how hard it thinks and how fast it runs.",
  wide: false,
  order: 10,
};

function ModelPickerDemo() {
  const [model, setModel] = React.useState("sonnet");
  const [effort, setEffort] = React.useState("medium");
  const [fast, setFast] = React.useState(false);
  const models = [
    { value: "opus", label: "Opus 5.5", provider: "Claude Code", efforts: ["low", "medium", "high"] },
    { value: "sonnet", label: "Sonnet 5.5", provider: "Claude Code", efforts: ["low", "medium", "high"] },
    { value: "haiku", label: "Haiku 5.5", provider: "Claude Code", efforts: [] },
    { value: "codex", label: "Codex default", provider: "Codex", efforts: ["low", "medium", "high"] },
  ];
  const current = models.find((item) => item.value === model)!;
  return (
    <ModelPicker
      label="Model"
      models={models}
      value={model}
      shown={current.label}
      effort={effort}
      efforts={current.efforts}
      effortFor={() => effort}
      effortLabel={(level) => level[0].toUpperCase() + level.slice(1)}
      onPick={(value, level) => {
        setModel(value);
        setEffort(level);
      }}
      onEffort={setEffort}
      speed={{ label: "Fast", on: fast, onChange: setFast }}
      agents={[
        { value: "claude", label: "Claude Code", icon: <AgentLogo agent="claude" /> },
        { value: "codex", label: "Codex", icon: <AgentLogo agent="codex" /> },
      ]}
      onManageAgents={() => undefined}
    />
  );
}

export default function Example() {
  return <ModelPickerDemo />;
}
