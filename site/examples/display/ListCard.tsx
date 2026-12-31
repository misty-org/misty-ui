import { AgentLogo, ListCard, ListRow } from "../../../desktop/src";

export const meta = { name: "ListCard", file: "display/ListCard.tsx", about: "", wide: false, order: 4 };

const agents = [
  { id: "claude", name: "Claude Code" },
  { id: "codex", name: "Codex" },
  { id: "agy", name: "Antigravity" },
];

export default function Example() {
  return (
    <ListCard>
      {agents.map(({ id, name }) => (
        <li key={id}>
          <ListRow leading={<AgentLogo agent={id} />} label={name} onOpen={() => {}} />
        </li>
      ))}
    </ListCard>
  );
}
