import { useState } from "react";
import { DiffFileList, DiffView } from "../../../desktop/src";

export const meta = { name: "DiffView", file: "patterns/DiffView.tsx", about: "The files a chat changed, and one file's changes with Revert on each hunk.", wide: true, order: 48 };

const before = `export function total(items: number[]) {
  let sum = 0;
  for (const item of items) sum += item;
  return sum;
}
`;

const after = `export function total(items: number[]) {
  return items.reduce((sum, item) => sum + item, 0);
}

export function average(items: number[]) {
  return items.length ? total(items) / items.length : 0;
}
`;

export default function Example() {
  const [open, setOpen] = useState("src/math.ts");
  return (
    <div className="grid gap-4">
      <DiffFileList
        files={[
          { path: "src/math.ts", added: 5, removed: 3 },
          { path: "assets/cover.png", added: 1, removed: 1 },
        ]}
        selected={open}
        onSelect={setOpen}
      />
      <DiffView
        input={{ path: "src/math.ts", before, after }}
        hunkActions={[{ label: "Revert", variant: "quiet", onSelect: () => {} }]}
      />
    </div>
  );
}
