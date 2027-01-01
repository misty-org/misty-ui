// SPDX-License-Identifier: Apache-2.0

export type ShapePoint = [number, number];

export type ShapeOutline =
  | { kind: "line" }
  | { kind: "ellipse" }
  | { kind: "roundRect"; radius: number }
  | { kind: "polygon"; points: ShapePoint[] };

export interface ShapePreset {
  token: string;
  key: string;
  outline: ShapeOutline;
}

export interface ShapeGroup {
  id: string;
  key: string;
  shapes: ShapePreset[];
}

export interface ShapePreviewSpec {
  tag: "ellipse" | "line" | "rect" | "polygon";
  attrs: Record<string, number | string>;
}

function star(points: number, radius: number, inner: number): ShapePoint[] {
  const vertices: ShapePoint[] = [];
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? radius : inner;
    const angle = (-90 + (i * 180) / points) * (Math.PI / 180);
    vertices.push([0.5 + r * Math.cos(angle), 0.5 + r * Math.sin(angle)]);
  }
  return vertices;
}

function regular(sides: number): ShapePoint[] {
  const vertices: ShapePoint[] = [];
  for (let i = 0; i < sides; i += 1) {
    const angle = (-90 + (i * 360) / sides) * (Math.PI / 180);
    vertices.push([0.5 + 0.5 * Math.cos(angle), 0.5 + 0.5 * Math.sin(angle)]);
  }
  return vertices;
}

export const SHAPE_GROUPS: readonly ShapeGroup[] = Object.freeze<ShapeGroup[]>([
  {
    id: "lines",
    key: "shapes.group.lines",
    shapes: [{ token: "line", key: "shapes.line", outline: { kind: "line" } }],
  },
  {
    id: "rectangles",
    key: "shapes.group.rectangles",
    shapes: [
      {
        token: "rect",
        key: "shapes.rect",
        outline: { kind: "polygon", points: [[0, 0], [1, 0], [1, 1], [0, 1]] },
      },
      { token: "roundRect", key: "shapes.roundRect", outline: { kind: "roundRect", radius: 0.16667 } },
    ],
  },
  {
    id: "basic",
    key: "shapes.group.basic",
    shapes: [
      { token: "ellipse", key: "shapes.ellipse", outline: { kind: "ellipse" } },
      {
        token: "triangle",
        key: "shapes.triangle",
        outline: { kind: "polygon", points: [[0.5, 0], [1, 1], [0, 1]] },
      },
      {
        token: "rtTriangle",
        key: "shapes.rtTriangle",
        outline: { kind: "polygon", points: [[0, 0], [1, 1], [0, 1]] },
      },
      {
        token: "diamond",
        key: "shapes.diamond",
        outline: { kind: "polygon", points: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]] },
      },
      { token: "pentagon", key: "shapes.pentagon", outline: { kind: "polygon", points: regular(5) } },
      {
        token: "hexagon",
        key: "shapes.hexagon",
        outline: {
          kind: "polygon",
          points: [[0.25, 0], [0.75, 0], [1, 0.5], [0.75, 1], [0.25, 1], [0, 0.5]],
        },
      },
      {
        token: "octagon",
        key: "shapes.octagon",
        outline: {
          kind: "polygon",
          points: [
            [0.29289, 0], [0.70711, 0], [1, 0.29289], [1, 0.70711],
            [0.70711, 1], [0.29289, 1], [0, 0.70711], [0, 0.29289],
          ],
        },
      },
      {
        token: "trapezoid",
        key: "shapes.trapezoid",
        outline: { kind: "polygon", points: [[0.25, 0], [0.75, 0], [1, 1], [0, 1]] },
      },
      {
        token: "parallelogram",
        key: "shapes.parallelogram",
        outline: { kind: "polygon", points: [[0.25, 0], [1, 0], [0.75, 1], [0, 1]] },
      },
      {
        token: "plus",
        key: "shapes.plus",
        outline: {
          kind: "polygon",
          points: [
            [0.25, 0], [0.75, 0], [0.75, 0.25], [1, 0.25], [1, 0.75], [0.75, 0.75],
            [0.75, 1], [0.25, 1], [0.25, 0.75], [0, 0.75], [0, 0.25], [0.25, 0.25],
          ],
        },
      },
    ],
  },
  {
    id: "arrows",
    key: "shapes.group.arrows",
    shapes: [
      {
        token: "rightArrow",
        key: "shapes.rightArrow",
        outline: {
          kind: "polygon",
          points: [[0, 0.25], [0.5, 0.25], [0.5, 0], [1, 0.5], [0.5, 1], [0.5, 0.75], [0, 0.75]],
        },
      },
      {
        token: "leftArrow",
        key: "shapes.leftArrow",
        outline: {
          kind: "polygon",
          points: [[1, 0.25], [0.5, 0.25], [0.5, 0], [0, 0.5], [0.5, 1], [0.5, 0.75], [1, 0.75]],
        },
      },
      {
        token: "upArrow",
        key: "shapes.upArrow",
        outline: {
          kind: "polygon",
          points: [[0.25, 1], [0.25, 0.5], [0, 0.5], [0.5, 0], [1, 0.5], [0.75, 0.5], [0.75, 1]],
        },
      },
      {
        token: "downArrow",
        key: "shapes.downArrow",
        outline: {
          kind: "polygon",
          points: [[0.25, 0], [0.25, 0.5], [0, 0.5], [0.5, 1], [1, 0.5], [0.75, 0.5], [0.75, 0]],
        },
      },
      {
        token: "leftRightArrow",
        key: "shapes.leftRightArrow",
        outline: {
          kind: "polygon",
          points: [
            [0, 0.5], [0.25, 0.2], [0.25, 0.35], [0.75, 0.35], [0.75, 0.2], [1, 0.5],
            [0.75, 0.8], [0.75, 0.65], [0.25, 0.65], [0.25, 0.8],
          ],
        },
      },
      {
        token: "chevron",
        key: "shapes.chevron",
        outline: {
          kind: "polygon",
          points: [[0, 0], [0.5, 0], [1, 0.5], [0.5, 1], [0, 1], [0.5, 0.5]],
        },
      },
      {
        token: "homePlate",
        key: "shapes.homePlate",
        outline: { kind: "polygon", points: [[0, 0], [0.5, 0], [1, 0.5], [0.5, 1], [0, 1]] },
      },
    ],
  },
  {
    id: "stars",
    key: "shapes.group.stars",
    shapes: [
      { token: "star5", key: "shapes.star5", outline: { kind: "polygon", points: star(5, 0.5, 0.19098) } },
      { token: "star4", key: "shapes.star4", outline: { kind: "polygon", points: star(4, 0.5, 0.125) } },
    ],
  },
]);

export const SHAPE_PRESETS: readonly ShapePreset[] = Object.freeze(SHAPE_GROUPS.flatMap((group) => group.shapes));

export function shapeNameKey(token: string): string | null {
  return SHAPE_PRESETS.find((shape) => shape.token === token)?.key ?? null;
}

export function shapePreviewShape(outline: ShapeOutline, size = 20): ShapePreviewSpec {
  const at = (value: number): number => Math.round(value * size * 1000) / 1000;
  if (outline.kind === "ellipse") {
    return { tag: "ellipse", attrs: { cx: at(0.5), cy: at(0.5), rx: at(0.46), ry: at(0.46) } };
  }
  if (outline.kind === "line") {
    return { tag: "line", attrs: { x1: at(0.06), y1: at(0.94), x2: at(0.94), y2: at(0.06) } };
  }
  if (outline.kind === "roundRect") {
    return {
      tag: "rect",
      attrs: {
        x: at(0.04), y: at(0.04), width: at(0.92), height: at(0.92),
        rx: at(outline.radius), ry: at(outline.radius),
      },
    };
  }
  return {
    tag: "polygon",
    attrs: {
      points: outline.points
        .map(([x, y]) => `${at(0.04 + x * 0.92)},${at(0.04 + y * 0.92)}`)
        .join(" "),
    },
  };
}
