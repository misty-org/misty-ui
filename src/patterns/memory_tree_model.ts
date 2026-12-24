/** Shared Memory tree data model and pure traversal helpers used by desktop and phone views. */

export type MemoryVisibility = "public" | "private";
export type MemoryNodeKind = "space" | "branch" | "folder" | "file";
export type MemoryProvenance = "owner" | "teammate" | "outside";

export interface MemoryTreeSpace {
  id: string;
  name: string;
}

export interface MemoryTreeNode {
  id: string;
  name: string;
  kind: MemoryNodeKind;
  /** Whether the memory item is shared with the Space ("public") or private to the owner. */
  visibility?: MemoryVisibility;
  /** Read-only indicator for teammates' shared memory nodes. */
  readOnly?: boolean;
  /** Origin of the note; "outside" indicates external provenance that needs verification. */
  provenance?: MemoryProvenance;
  /** Explicitly marks that a memory item needs review from outside input. */
  needsCheck?: boolean;
  /** Custom label for the provenance/check badge; defaults to "From outside". */
  provenanceLabel?: string;
  /** Teammate or owner display name, shown when helpful. */
  ownerName?: string;
  /** Secondary muted detail shown on the row (e.g. updated time or item summary). */
  detail?: string;
  /** Arbitrary number of nested child nodes. */
  children?: readonly MemoryTreeNode[];
}

export interface MemorySearchHit {
  node: MemoryTreeNode;
  /** Ancestor path from root down to this node (inclusive). */
  path: readonly MemoryTreeNode[];
}

/** Finds a node by id anywhere inside the tree. */
export function findMemoryNode(root: MemoryTreeNode, targetId: string): MemoryTreeNode | null {
  if (root.id === targetId) return root;
  for (const child of root.children ?? []) {
    const match = findMemoryNode(child, targetId);
    if (match) return match;
  }
  return null;
}

/** Returns the inclusive path from root down to targetId, or [root] if targetId is not found. */
export function getMemoryNodePath(
  root: MemoryTreeNode,
  targetId: string,
): readonly MemoryTreeNode[] {
  const walk = (node: MemoryTreeNode, trail: MemoryTreeNode[]): MemoryTreeNode[] | null => {
    const next = [...trail, node];
    if (node.id === targetId) return next;
    for (const child of node.children ?? []) {
      const found = walk(child, next);
      if (found) return found;
    }
    return null;
  };
  return walk(root, []) ?? [root];
}

/** Returns true when a node can be zoomed into as a container. */
export function isMemoryContainer(node: MemoryTreeNode): boolean {
  return node.kind !== "file";
}

/** Counts total direct children of a node. */
export function countDirectChildren(node: MemoryTreeNode): number {
  return node.children?.length ?? 0;
}

/** Searches all nodes below root (excluding root itself unless it matches) by name or detail. */
export function searchMemoryNodes(
  root: MemoryTreeNode,
  query: string,
): readonly MemorySearchHit[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const hits: MemorySearchHit[] = [];
  const walk = (node: MemoryTreeNode, trail: MemoryTreeNode[]) => {
    const path = [...trail, node];
    if (node.id !== root.id) {
      const haystack = [node.name, node.detail, node.ownerName].filter(Boolean).join(" ").toLowerCase();
      if (haystack.includes(needle)) {
        hits.push({ node, path });
      }
    }
    for (const child of node.children ?? []) {
      walk(child, path);
    }
  };
  walk(root, []);
  return hits;
}

/** True when a node carries external provenance or needs verification. */
export function hasOutsideProvenance(node: MemoryTreeNode): boolean {
  return node.provenance === "outside" || Boolean(node.needsCheck);
}
