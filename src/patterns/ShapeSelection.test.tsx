import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShapeSelection, type SelectionHandle } from "./ShapeSelection";

afterEach(cleanup);

const outline = [
  { x: 10, y: 10 },
  { x: 110, y: 10 },
  { x: 110, y: 60 },
  { x: 10, y: 60 },
];
const handles: SelectionHandle[] = [
  { id: "nw", x: 10, y: 10, cursor: "nwse-resize" },
  { id: "se", x: 110, y: 60, cursor: "nwse-resize" },
];

describe("ShapeSelection", () => {
  it("outlines the selection and hands a pressed handle to its caller", () => {
    const onHandlePointerDown = vi.fn();
    const { container } = render(
      <ShapeSelection outline={outline} handles={handles} onHandlePointerDown={onHandlePointerDown} />,
    );
    expect(container.querySelector("polygon")!.getAttribute("points")).toBe("10,10 110,10 110,60 10,60");
    const rects = container.querySelectorAll("rect");
    expect(rects).toHaveLength(2);
    expect(rects[1]!.getAttribute("x")).toBe("106");
    fireEvent.pointerDown(rects[1]!);
    expect(onHandlePointerDown).toHaveBeenCalledWith("se", expect.anything());
  });

  it("draws someone else's selection without handles, and a dashed box being dragged out", () => {
    const { container, rerender } = render(<ShapeSelection outline={outline} handles={handles} tone="blue" />);
    expect(container.querySelectorAll("rect")).toHaveLength(0);
    expect(container.querySelector("polygon")!.getAttribute("stroke-width")).toBe("2");
    rerender(<ShapeSelection outline={outline} dashed />);
    expect(container.querySelector("polygon")!.getAttribute("stroke-dasharray")).toBe("4 3");
  });

  it("draws no edge for a single point and tolerates a handle with no listener", () => {
    const { container } = render(<ShapeSelection outline={[{ x: 1, y: 1 }]} handles={handles} />);
    expect(container.querySelector("polygon")).toBeNull();
    fireEvent.pointerDown(container.querySelector("rect")!);
  });
});
