import { ListCard, ListRow } from "../../../src";

export const meta = { name: "ListCard", file: "display/ListCard.tsx", about: "", wide: false, order: 4 };

export default function Example() {
  return (
    <ListCard>
      {["Claude Code", "Codex", "Antigravity"].map((name) => (
        <li key={name}>
          <ListRow label={name} onOpen={() => {}} />
        </li>
      ))}
    </ListCard>
  );
}
