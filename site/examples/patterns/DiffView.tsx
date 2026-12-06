import { useState } from "react";
import { Avatar, AvatarFallback, DiffFileList, DiffView, type DiffComment } from "../../../src";

export const meta = { name: "DiffView", file: "patterns/DiffView.tsx", about: "A file's changes with hunk actions, a comment and a coming conflict.", wide: true, order: 48 };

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
  const [comments, setComments] = useState<DiffComment[]>([
    {
      id: "1",
      at: { side: "new", line: 2 },
      name: "Ana",
      face: (
        <Avatar size="lg">
          <AvatarFallback>A</AvatarFallback>
        </Avatar>
      ),
      time: "Today at 3:45 PM",
      dateTime: "2026-12-06T15:45:00Z",
      text: "Nice, much shorter.",
    },
  ]);
  return (
    <div className="grid gap-4">
      <DiffFileList
        files={[
          { path: "src/math.ts", added: 5, removed: 3, conflict: true },
          { path: "assets/cover.png", added: 1, removed: 1 },
        ]}
        selected={open}
        onSelect={setOpen}
      />
      <DiffView
        input={{ path: "src/math.ts", before, after }}
        hunkActions={[
          { label: "Revert", variant: "quiet", onSelect: () => {} },
          { label: "Accept", onSelect: () => {} },
        ]}
        comments={comments}
        onComment={(at, text) =>
          setComments((list) => [
            ...list,
            { id: String(list.length + 1), at, name: "You", time: "Now", dateTime: new Date().toISOString(), text },
          ])
        }
        conflicts={[{ at: { side: "new", line: 6 }, label: "ana/b1 changes this line too" }]}
      />
    </div>
  );
}
