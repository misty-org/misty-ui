import { useState } from "react";
import { MemoryTree, type MemoryTreeNode, type MemoryTreeSpace } from "../../../src";

export const meta = {
  name: "MemoryTree",
  file: "patterns/MemoryTree.tsx",
  about: "Zoomable hierarchical Memory tree with Space switcher, breadcrumb zoom trail, visibility markers, read-only teammate branches, and search jump.",
  wide: true,
  order: 75,
};

const SPACES: readonly MemoryTreeSpace[] = [
  { id: "product", name: "Product" },
  { id: "research", name: "Research" },
];

const TREES: Record<string, MemoryTreeNode> = {
  product: {
    id: "space-product",
    name: "Product",
    kind: "space",
    children: [
      {
        id: "you",
        name: "You",
        kind: "branch",
        children: [
          {
            id: "notes",
            name: "Architecture",
            kind: "folder",
            children: [
              {
                id: "sync-notes",
                name: "Sync protocol notes",
                kind: "file",
                visibility: "public",
                detail: "Updated 2h ago",
              },
              {
                id: "scratchpad",
                name: "Draft migration steps",
                kind: "file",
                visibility: "private",
                detail: "Updated yesterday",
              },
              {
                id: "partner-brief",
                name: "Vendor security checklist",
                kind: "file",
                visibility: "private",
                provenance: "outside",
                detail: "Needs check",
              },
            ],
          },
        ],
      },
      {
        id: "teammates",
        name: "Teammates",
        kind: "branch",
        readOnly: true,
        children: [
          {
            id: "maya-folder",
            name: "Maya",
            kind: "folder",
            readOnly: true,
            children: [
              {
                id: "maya-launch",
                name: "Launch readiness checklist",
                kind: "file",
                visibility: "public",
                readOnly: true,
                detail: "Shared by Maya",
              },
            ],
          },
        ],
      },
    ],
  },
  research: {
    id: "space-research",
    name: "Research",
    kind: "space",
    children: [
      {
        id: "res-you",
        name: "You",
        kind: "branch",
        children: [
          {
            id: "res-interviews",
            name: "Customer interviews",
            kind: "file",
            visibility: "private",
          },
        ],
      },
    ],
  },
};

export default function Example() {
  const [spaceId, setSpaceId] = useState("product");
  const [selectedId, setSelectedId] = useState<string | null>("sync-notes");

  return (
    <div className="h-96 w-full">
      <MemoryTree
        root={TREES[spaceId]}
        spaces={SPACES}
        activeSpaceId={spaceId}
        onSpaceChange={setSpaceId}
        selectedId={selectedId}
        onSelect={(node) => {
          if (node.kind === "file") setSelectedId(node.id);
        }}
        searchable
        className="h-full"
      />
    </div>
  );
}
