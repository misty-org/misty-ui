import { useState } from "react";
import { Button, ListCard, LogoRow } from "../../../src";

export const meta = { name: "LogoRow · ListCard", file: "display/LogoRow.tsx", about: "Logo-led rows, choosable as a radio group, one with an action at its end.", wide: false, order: 5 };

const engines = [
  { id: "claude", label: "Claude Code", line: "With a Claude plan" },
  { id: "codex", label: "Codex", line: "With a ChatGPT account" },
  { id: "agy", label: "Antigravity", line: "Free with a Google account" },
];

export default function Example() {
  const [chosen, setChosen] = useState("claude");
  return (
    <ListCard aria-label="Default engine" role="radiogroup">
      {engines.map((engine) => (
        <li key={engine.id}>
          <LogoRow
            mark={`engine:${engine.id}`}
            label={engine.label}
            description={engine.line}
            selected={chosen === engine.id}
            onSelect={() => setChosen(engine.id)}
          />
        </li>
      ))}
      <li>
        <LogoRow mark="engine:grok" label="Grok" description="Not installed" end={<Button size="sm">Install</Button>} />
      </li>
    </ListCard>
  );
}
