// SPDX-License-Identifier: Apache-2.0

export const OBJECT_LABELS: Record<string, string> = {
  image: "Image",
  textbox: "Text box",
  shape: "Shape",
  group: "Group",
  chart: "Chart",
};

export interface ObjectTraversalRef {
  root?: string;
  subject?: string;
}

export interface ObjectTraversalHit {
  kind?: string;
  root?: string;
}

export function traversalRoot(ref: ObjectTraversalRef | null | undefined): string | null | undefined {
  return ref && ref.root && ref.subject !== ref.root ? ref.root : null;
}

export function nextObjectIndex(count: number, current: number, step: number): number {
  if (count <= 0) return -1;
  if (current < 0) return step > 0 ? 0 : count - 1;
  return (current + step + count) % count;
}

export function traversalAnnouncement(kind: string, index: number, count: number, inGroup: boolean): string {
  return `${OBJECT_LABELS[kind] ?? "Object"} ${index + 1} of ${count}${inGroup ? " in group" : ""}`;
}

export function groupClickAction(
  held: ObjectTraversalRef | null | undefined,
  hit: ObjectTraversalHit | null | undefined,
  pointerOnHeldChild: boolean,
): "select" | "descend" | "keep" {
  if (!held?.root || hit?.kind !== "group" || hit.root !== held.root)
    return "select";
  if (held.subject !== held.root && pointerOnHeldChild) return "keep";
  return "descend";
}

export function escapeClimbsToGroup(ref: ObjectTraversalRef | null | undefined): boolean {
  return traversalRoot(ref) !== null;
}
