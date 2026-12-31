import { Walkers } from "../../../desktop/src";

export const meta = { name: "Walkers", file: "layout/Walkers.tsx", about: "", wide: true, order: 18 };

export default function Example() {
  return (
    <Walkers
      ids={["engine:claude", "engine:codex", "engine:gemini", "bot:triage"]}
      className="border-b border-charcoal-border"
    />
  );
}
