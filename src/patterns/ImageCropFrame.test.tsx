import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dragCrop, ImageCropFrame, type CropRect } from "./ImageCropFrame";

const frame = { width: 400, height: 200 };
const start: CropRect = { x: 0.25, y: 0.25, width: 0.5, height: 0.5 };

const close = (rect: CropRect, expected: CropRect) => {
  for (const key of ["x", "y", "width", "height"] as const) expect(rect[key]).toBeCloseTo(expected[key], 6);
};

describe("dragCrop", () => {
  it("moves the crop, keeping it inside the image", () => {
    close(dragCrop(start, "move", 0.1, -0.1, frame, null), { x: 0.35, y: 0.15, width: 0.5, height: 0.5 });
    close(dragCrop(start, "move", 1, 1, frame, null), { x: 0.5, y: 0.5, width: 0.5, height: 0.5 });
    close(dragCrop(start, "move", -1, -1, frame, null), { x: 0, y: 0, width: 0.5, height: 0.5 });
  });

  it("sizes the crop from an edge or a corner, never smaller than its least size", () => {
    close(dragCrop(start, "e", 0.1, 0, frame, null), { x: 0.25, y: 0.25, width: 0.6, height: 0.5 });
    close(dragCrop(start, "nw", -0.1, -0.1, frame, null), { x: 0.15, y: 0.15, width: 0.6, height: 0.6 });
    close(dragCrop(start, "w", 0.9, 0, frame, null), { x: 0.75 - 48 / 400, y: 0.25, width: 48 / 400, height: 0.5 });
    close(dragCrop(start, "s", 0, -0.9, frame, null), { x: 0.25, y: 0.25, width: 0.5, height: 48 / 200 });
    close(dragCrop(start, "se", 1, 1, { width: 0, height: 0 }, null), { x: 0.25, y: 0.25, width: 0.75, height: 0.75 });
  });

  it("holds the crop to a ratio, fitting it in the room there is", () => {
    const square = dragCrop(start, "e", 0.1, 0, frame, 1);
    expect(square.width * frame.width).toBeCloseTo(square.height * frame.height, 6);
    const tall = dragCrop(start, "n", 0, -0.1, frame, 1);
    expect(tall.width * frame.width).toBeCloseTo(tall.height * frame.height, 6);
    const wide = dragCrop(start, "se", 0.2, 0, frame, 1);
    expect(wide.width * frame.width).toBeCloseTo(wide.height * frame.height, 6);
    expect(wide.x + wide.width).toBeLessThanOrEqual(1);
    expect(wide.y + wide.height).toBeLessThanOrEqual(1);
    const high = dragCrop(start, "nw", 0, -0.2, frame, 1);
    expect(high.width * frame.width).toBeCloseTo(high.height * frame.height, 6);
    expect(high.x + high.width).toBeCloseTo(0.75, 6);
    expect(high.y + high.height).toBeCloseTo(0.75, 6);
    const west = dragCrop(start, "sw", -0.1, 0.05, frame, 2);
    expect(west.width * frame.width).toBeCloseTo(2 * west.height * frame.height, 6);
    const south = dragCrop(start, "s", 0, 0.5, frame, 1);
    expect(south.y).toBeCloseTo(0.25, 6);
    expect(south.y + south.height).toBeLessThanOrEqual(1 + 1e-9);
  });
});

function pointer(target: Element, type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel", x: number, y: number, button = 0) {
  const event = new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button, pointerId: 3 });
  fireEvent(target, event);
}

describe("ImageCropFrame", () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return this.dataset.slot === "image-crop-frame" ? new DOMRect(0, 0, 400, 200) : new DOMRect();
    });
    HTMLElement.prototype.setPointerCapture = vi.fn();
  });
  afterEach(cleanup);

  const view = (more: { ratio?: number | null; onCommit?: (rect: CropRect) => void } = {}) => {
    const onChange = vi.fn();
    render(<ImageCropFrame rect={start} label="Crop the banner" onChange={onChange} {...more} />);
    return { onChange, crop: screen.getByRole("group", { name: "Crop the banner" }) };
  };

  it("sits over the image where the crop is", () => {
    const { crop } = view();
    expect(crop.style.left).toBe("25%");
    expect(crop.style.width).toBe("50%");
  });

  it("moves with a drag of its middle and tells once let go", () => {
    const onCommit = vi.fn();
    const { crop, onChange } = view({ onCommit });
    pointer(crop, "pointerdown", 100, 50);
    expect(crop.hasAttribute("data-dragging")).toBe(true);
    expect(HTMLElement.prototype.setPointerCapture).toHaveBeenCalledWith(3);
    pointer(crop, "pointermove", 140, 70);
    close(onChange.mock.calls.at(-1)![0], { x: 0.35, y: 0.35, width: 0.5, height: 0.5 });
    pointer(crop, "pointerup", 140, 70);
    expect(crop.hasAttribute("data-dragging")).toBe(false);
    close(onCommit.mock.calls[0]![0], { x: 0.35, y: 0.35, width: 0.5, height: 0.5 });
    pointer(crop, "pointermove", 200, 70);
    pointer(crop, "pointerup", 200, 70);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledTimes(1);
  });

  it("sizes from a handle and holds its ratio", () => {
    const { crop, onChange } = view({ ratio: 1 });
    const corner = crop.querySelectorAll('[aria-hidden="true"]')[1]!;
    pointer(corner, "pointerdown", 100, 50);
    pointer(crop, "pointermove", 60, 30);
    const next = onChange.mock.calls.at(-1)![0] as CropRect;
    expect(next.width * 400).toBeCloseTo(next.height * 200, 6);
    pointer(crop, "pointercancel", 60, 30);
    expect(crop.hasAttribute("data-dragging")).toBe(false);
  });

  it("ignores presses that aren't the primary button", () => {
    const { crop, onChange } = view();
    pointer(crop, "pointerdown", 100, 50, 2);
    pointer(crop, "pointermove", 140, 70);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("moves with the arrow keys, sizes with Option and tells once the key is let go", () => {
    const onCommit = vi.fn();
    const { crop, onChange } = view({ onCommit });
    fireEvent.keyDown(crop, { key: "ArrowRight" });
    close(onChange.mock.calls.at(-1)![0], { x: 0.255, y: 0.25, width: 0.5, height: 0.5 });
    fireEvent.keyDown(crop, { key: "ArrowDown", shiftKey: true });
    close(onChange.mock.calls.at(-1)![0], { x: 0.25, y: 0.35, width: 0.5, height: 0.5 });
    fireEvent.keyDown(crop, { key: "ArrowLeft", altKey: true });
    close(onChange.mock.calls.at(-1)![0], { x: 0.25, y: 0.25, width: 0.495, height: 0.5 });
    fireEvent.keyUp(crop, { key: "ArrowLeft" });
    expect(onCommit).toHaveBeenCalledOnce();
    fireEvent.keyDown(crop, { key: "ArrowUp" });
    fireEvent.keyDown(crop, { key: "a" });
    expect(onChange).toHaveBeenCalledTimes(4);
    fireEvent.keyUp(crop, { key: "ArrowUp" });
    fireEvent.keyUp(crop, { key: "a" });
    expect(onCommit).toHaveBeenCalledTimes(2);
  });

  it("works without onCommit", () => {
    const { crop } = view();
    pointer(crop, "pointerdown", 10, 10);
    pointer(crop, "pointerup", 10, 10);
    fireEvent.keyDown(crop, { key: "ArrowUp" });
    fireEvent.keyUp(crop, { key: "ArrowUp" });
  });
});
