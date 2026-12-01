import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AnnotationCanvas,
  annotationColors,
  renderAnnotatedPicture,
  type AnnotationMark,
  type AnnotationTool,
} from "./AnnotationCanvas";

let svgRect = new DOMRect(0, 0, 500, 250);

beforeEach(() => {
  svgRect = new DOMRect(0, 0, 500, 250);
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get(this: HTMLElement) {
      return this.dataset.slot === "annotation-canvas" ? 500 : 0;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get(this: HTMLElement) {
      return this.dataset.slot === "annotation-canvas" ? 500 : 0;
    },
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return this instanceof SVGSVGElement ? svgRect : new DOMRect();
  });
  Element.prototype.setPointerCapture = vi.fn();
});

afterEach(() => {
  cleanup();
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientWidth;
  delete (HTMLElement.prototype as unknown as Record<string, unknown>).clientHeight;
});

function canvas(tool: AnnotationTool, marks: AnnotationMark[] = []) {
  const onMarksChange = vi.fn();
  render(
    <AnnotationCanvas
      picture="/page.png"
      width={1000}
      height={500}
      tool={tool}
      color="blue"
      marks={marks}
      onMarksChange={onMarksChange}
      label="Mark up the page"
    />,
  );
  return { onMarksChange, surface: screen.getByRole("img", { name: "Mark up the page" }) };
}

const press = (surface: Element, points: [number, number][]) => {
  const [first, ...rest] = points;
  fireEvent.pointerDown(surface, { pointerId: 1, clientX: first![0], clientY: first![1] });
  for (const [x, y] of rest) fireEvent.pointerMove(surface, { pointerId: 1, clientX: x, clientY: y });
  fireEvent.pointerUp(surface, { pointerId: 1 });
};

describe("AnnotationCanvas", () => {
  it("fits the picture inside its box", () => {
    const { surface } = canvas("pen");
    const holder = surface.parentElement!;
    expect(holder.style.width).toBe("500px");
    expect(holder.style.height).toBe("250px");
    expect(surface.getAttribute("viewBox")).toBe("0 0 1000 500");
  });

  it("draws a pen's free line in the picture's own pixels", () => {
    const { surface, onMarksChange } = canvas("pen");
    press(surface, [
      [50, 25],
      [60, 30],
      [70, 35],
    ]);
    expect(onMarksChange).toHaveBeenCalledWith([
      {
        tool: "pen",
        color: "blue",
        points: [
          { x: 100, y: 50 },
          { x: 100, y: 50 },
          { x: 120, y: 60 },
          { x: 140, y: 70 },
        ],
      },
    ]);
  });

  it("shows the mark being drawn and adds it to the ones there", () => {
    const existing: AnnotationMark = { tool: "line", color: "red", points: [{ x: 0, y: 0 }, { x: 10, y: 10 }] };
    const { surface, onMarksChange } = canvas("line", [existing]);
    expect(surface.querySelectorAll("path")).toHaveLength(1);
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 100, clientY: 10 });
    expect(surface.querySelectorAll("path")).toHaveLength(2);
    expect(surface.querySelectorAll("path")[1]!.getAttribute("d")).toBe("M20 20L200 20");
    fireEvent.pointerUp(surface, { pointerId: 1 });
    expect(onMarksChange.mock.calls[0]![0]).toEqual([
      existing,
      { tool: "line", color: "blue", points: [{ x: 20, y: 20 }, { x: 200, y: 20 }] },
    ]);
  });

  it("drops a press that barely moved, and a cancelled drag", () => {
    const { surface, onMarksChange } = canvas("rectangle");
    press(surface, [
      [10, 10],
      [11, 10],
    ]);
    fireEvent.pointerDown(surface, { pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 200, clientY: 200 });
    fireEvent.pointerCancel(surface, { pointerId: 1 });
    expect(surface.querySelectorAll("path")).toHaveLength(0);
    fireEvent.pointerMove(surface, { pointerId: 1, clientX: 300, clientY: 200 });
    fireEvent.pointerUp(surface, { pointerId: 1 });
    expect(onMarksChange).not.toHaveBeenCalled();
  });

  it("draws rectangles and ellipses from corner to corner", () => {
    const marks: AnnotationMark[] = [
      { tool: "rectangle", color: "green", points: [{ x: 10, y: 20 }, { x: 30, y: 40 }] },
      { tool: "ellipse", color: "white", points: [{ x: 0, y: 0 }, { x: 20, y: 10 }] },
      { tool: "pen", color: "ink", points: [] },
    ];
    const { surface } = canvas("ellipse", marks);
    const paths = [...surface.querySelectorAll("path")].map((path) => path.getAttribute("d"));
    expect(paths).toEqual(["M10 20H30V40H10Z", "M0 5A10 5 0 1 0 20 5A10 5 0 1 0 0 5Z", ""]);
    expect(surface.querySelector("path")!.getAttribute("stroke")).toBe("var(--color-art-green)");
    expect(surface.querySelector("path")!.getAttribute("stroke-width")).toBe("4");
  });

  it("puts a press at the picture's corner while the surface has no size", () => {
    svgRect = new DOMRect(0, 0, 0, 0);
    const { surface, onMarksChange } = canvas("pen");
    press(surface, [
      [50, 25],
      [60, 30],
      [70, 35],
    ]);
    expect(onMarksChange.mock.calls[0]![0][0].points[0]).toEqual({ x: 0, y: 0 });
  });

  it("offers six pens' colors", () => {
    expect(annotationColors.map((color) => color.label)).toEqual(["Red", "Amber", "Blue", "Green", "Black", "White"]);
  });
});

describe("renderAnnotatedPicture", () => {
  const drawn: { strokes: { style: string; path: string }[]; drawImage: ReturnType<typeof vi.fn> } = {
    strokes: [],
    drawImage: vi.fn(),
  };
  let context: Record<string, unknown> | null;
  let blob: Blob | null;

  beforeEach(() => {
    drawn.strokes = [];
    drawn.drawImage = vi.fn();
    blob = new Blob(["png"]);
    context = {
      drawImage: drawn.drawImage,
      stroke(this: { strokeStyle: string }, path: { d: string }) {
        drawn.strokes.push({ style: this.strokeStyle, path: path.d });
      },
    };
    vi.stubGlobal(
      "Path2D",
      class {
        constructor(public d: string) {}
      },
    );
    Object.defineProperty(HTMLImageElement.prototype, "decode", { configurable: true, value: () => Promise.resolve() });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      () => context as unknown as CanvasRenderingContext2D,
    );
    Object.defineProperty(HTMLCanvasElement.prototype, "toBlob", {
      configurable: true,
      value(callback: BlobCallback) {
        callback(blob);
      },
    });
    document.documentElement.style.setProperty("--color-art-red", " #f00 ");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.style.removeProperty("--color-art-red");
  });

  it("draws the picture and each mark in its color into a PNG the picture's size", async () => {
    const result = await renderAnnotatedPicture("/page.png", 1400, 700, [
      { tool: "line", color: "red", points: [{ x: 1, y: 2 }, { x: 3, y: 4 }] },
      { tool: "pen", color: "unknown" as never, points: [{ x: 0, y: 0 }] },
    ]);
    expect(result).toBe(blob);
    expect(drawn.drawImage).toHaveBeenCalledWith(expect.any(HTMLImageElement), 0, 0, 1400, 700);
    expect((drawn.drawImage.mock.calls[0]![0] as HTMLImageElement).src).toContain("/page.png");
    expect(context!.lineWidth).toBe(5);
    expect(drawn.strokes).toEqual([
      { style: "#f00", path: "M1 2L3 4" },
      { style: "#f00", path: "M0 0" },
    ]);
  });

  it("fails when the picture can't be drawn", async () => {
    context = null;
    await expect(renderAnnotatedPicture("/page.png", 10, 10, [])).rejects.toThrow("The picture couldn't be drawn.");
    context = { drawImage: vi.fn() };
    blob = null;
    await expect(renderAnnotatedPicture("/page.png", 10, 10, [])).rejects.toThrow("The picture couldn't be drawn.");
  });
});
