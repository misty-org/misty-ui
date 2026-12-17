import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useState } from "react";
import { ComposerImageGallery } from "./ComposerImageGallery";
import { arrowPath, flattenAnnotatedImage } from "./annotation_marks";
import {
  startStroke,
  addStrokePoint,
  openStrokePath,
  strokeBounds,
} from "./annotation_stroke";

afterEach(cleanup);

it("pans before changing pictures and wraps gallery navigation without editing sent images", () => {
  const close = vi.fn();
  function Gallery() {
    const [id, select] = useState("a");
    return (
      <ComposerImageGallery
        selectedId={id}
        images={["a", "b"].map((name) => ({
          id: name,
          name,
          src: "blob:" + name,
          details: "3 KB",
        }))}
        onClose={close}
        onSelect={select}
      />
    );
  }
  render(<Gallery />);
  const target = screen.getByRole("region");
  const dialog = screen.getByRole("dialog");
  Object.defineProperty(target, "scrollWidth", { value: 400 });
  Object.defineProperty(target, "offsetWidth", { value: 200 });
  fireEvent.load(target.querySelector("img")!);
  fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
  expect(dialog.textContent).toContain("150% zoom");
  fireEvent.keyDown(dialog, { key: "ArrowRight" });
  expect(target.scrollLeft).toBe(40);
  expect(screen.getByRole("dialog", { name: "a" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Fit image" }));
  fireEvent.keyDown(dialog, { key: "ArrowLeft" });
  expect(screen.getByRole("dialog", { name: "b" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Next image" }));
  expect(screen.getByRole("dialog", { name: "a" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Annotate image" })).toBeNull();
  expect(close).not.toHaveBeenCalled();
});

it("keeps a long pen stroke continuous and includes every point in its eraser bounds", () => {
  const g = startStroke({ x: 0, y: 0 });
  const closed = [];
  for (let i = 1; i <= 255; i++) {
    const path = addStrokePoint(g, { x: i, y: 5 });
    if (path) closed.push(path);
  }
  expect(closed).toHaveLength(2);
  expect(closed[0].endsWith("100.5 5")).toBe(true);
  expect(closed[1].startsWith("M 100.5 5")).toBe(true);
  expect(openStrokePath(g)).toMatch(/L 255 5$/);
  expect(strokeBounds(g, 4)).toEqual({ x: -7, y: -7, width: 269, height: 19 });
});

it("clips arrow tips to the image and ignores accidental clicks", () => {
  const size = { width: 100, height: 60 };
  const from = { x: 20, y: 30 };
  expect(arrowPath(from, { x: 21, y: 30 }, 4, size)).toBeNull();
  expect(arrowPath(from, { x: 180, y: 30 }, 4, size)).toContain("L 100 30");
  expect(arrowPath(from, { x: 20, y: -30 }, 4, size)).toContain("L 20 0");
});

it("never loads a remote source to annotate", async () => {
  const target = {
    name: "file.png",
    src: "https://example.invalid/image",
    mimeType: "image/png",
    save: vi.fn(),
  };
  await expect(
    flattenAnnotatedImage(target, [], { width: 5, height: 5 }),
  ).rejects.toThrow("Reattach");
  expect(target.save).not.toHaveBeenCalled();
});
