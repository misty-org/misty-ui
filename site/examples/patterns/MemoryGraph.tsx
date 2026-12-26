import { useState } from "react";
import { MemoryGraph, type MemoryGraphLink, type MemoryGraphNode, type MemoryPart } from "../../../src";

export const meta = {
  name: "MemoryGraph",
  file: "patterns/MemoryGraph.tsx",
  about: "Memory as a growing brain: every dot is one memory, in one of four parts. Click a part's name to zoom in.",
  wide: true,
  order: 75,
};

const day = 86_400_000;
const FACTS: Record<string, string[]> = {
  Acme: ["Acme launches on 12 January", "Acme wants invoices in euros", "Lena is the contact at Acme"],
  Ana: ["Ana leads the Acme launch", "Ana approves the final copy"],
  Website: ["The website is built with Astro", "Page copy stays under 60 words", "Staging updates on every merge"],
};

const nodes: MemoryGraphNode[] = [];
const links: MemoryGraphLink[] = [];
for (const [name, facts] of Object.entries(FACTS)) {
  nodes.push({ id: name, part: "facts", label: name, subject: true, at: 0 });
  facts.forEach((label, at) => {
    nodes.push({ id: label, part: "facts", label, own: at === 2, at: at * day });
    links.push({ from: name, to: label, kind: "about" });
  });
}
["Set up the website", "First call with Acme", "Moved the launch date"].forEach((label, at) =>
  nodes.push({ id: label, part: "past", label, at: at * day }),
);
["Run tests before committing", "Write release notes"].forEach((label, at) =>
  nodes.push({ id: label, part: "how_tos", label, own: at === 0, at }),
);
nodes.push({ id: "now", part: "now", label: "Fix the price table", at: 3 * day });
links.push(
  { from: "Moved the launch date", to: "Acme launches on 12 January", kind: "source" },
  { from: "now", to: "Page copy stays under 60 words", kind: "use" },
);

export default function Example() {
  const [part, setPart] = useState<MemoryPart | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <MemoryGraph
      nodes={nodes}
      links={links}
      part={part}
      onPartChange={setPart}
      selectedId={selected}
      onSelect={setSelected}
      className="h-96 w-full"
    />
  );
}
