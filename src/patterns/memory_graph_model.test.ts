import { describe, expect, it } from "vitest";
import {
  memoriesNear,
  memoryAt,
  memoryKnownAt,
  memoryView,
  placeMemories,
  type MemoryGraphLink,
  type MemoryGraphNode,
} from "./memory_graph_model";

const nodes: MemoryGraphNode[] = [
  { id: "about:acme", part: "facts", label: "Acme", subject: true, at: 1 },
  { id: "about:ana", part: "facts", label: "Ana", subject: true, at: 2 },
  { id: "f1", part: "facts", label: "Acme launches on 5 January", at: 1, until: 5 },
  { id: "f2", part: "facts", label: "Acme launches on 12 January", at: 5 },
  { id: "e1", part: "past", label: "Moved the launch", at: 5 },
  { id: "h1", part: "how_tos", label: "Run tests first", own: true, at: 3 },
];
const links: MemoryGraphLink[] = [
  { from: "about:acme", to: "f1", kind: "about" },
  { from: "about:acme", to: "f2", kind: "about" },
  { from: "e1", to: "f2", kind: "source" },
];

describe("the memory graph", () => {
  it("leaves everything in its place when something new is learned", () => {
    const before = placeMemories(nodes, links);
    const after = placeMemories(
      [...nodes, { id: "f3", part: "facts", label: "Acme pays in euros", at: 9 }],
      [...links, { from: "about:acme", to: "f3", kind: "about" }],
    );
    expect(after.size).toBe(before.size + 1);
    for (const [id, place] of before) expect(after.get(id)).toEqual(place);
  });

  it("shows a replaced fact only until the newer one", () => {
    const shown = (at: number) => nodes.filter((node) => memoryKnownAt(node, at)).map((node) => node.id);
    expect(shown(4)).toContain("f1");
    expect(shown(5)).not.toContain("f1");
    expect(shown(5)).toContain("f2");
  });

  it("finds the memory under the pointer at any zoom", () => {
    const places = placeMemories(nodes, links);
    const place = places.get("h1")!;
    for (const part of [null, "how_tos"] as const) {
      const view = memoryView(part, 800, 600);
      const point = { x: place.x * view.scale + view.x, y: place.y * view.scale + view.y };
      expect(memoryAt(point, view, nodes, places, 10)?.id).toBe("h1");
      expect(memoryAt({ x: 0, y: 0 }, view, nodes, places, 10)).toBeNull();
    }
    expect([...memoriesNear("f2", links)].sort()).toEqual(["about:acme", "e1", "f2"]);
  });
});
