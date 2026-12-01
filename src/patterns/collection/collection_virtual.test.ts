import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { autoFillCount, childStride, spacingPixels, useRevealItem, useVirtualItems } from "./collection_virtual";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const frame = () => act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

it("reads the spacing step in pixels, from rem or px, with a default", () => {
  const element = document.createElement("div");
  document.body.append(element);
  expect(spacingPixels(element)).toBe(4.5);
  document.documentElement.style.fontSize = "16px";
  element.style.setProperty("--spacing", "0.25rem");
  expect(spacingPixels(element)).toBe(4);
  document.documentElement.style.fontSize = "";
  element.style.setProperty("--spacing", "5px");
  expect(spacingPixels(element)).toBe(5);
  element.style.columnGap = "10px";
  expect(autoFillCount(600, element, 20)).toBe(5);
  expect(autoFillCount(10, element, 20)).toBe(1);
  element.remove();
});

it("measures the stride between drawn rows, or one row and its gap", () => {
  const list = document.createElement("div");
  expect(childStride(list, 1)).toBeNull();
  const first = document.createElement("div");
  const second = document.createElement("div");
  vi.spyOn(first, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 10, 100, 30));
  vi.spyOn(second, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 46, 100, 30));
  list.append(first);
  list.style.rowGap = "4px";
  document.body.append(list);
  expect(childStride(list, 1)).toBe(34);
  list.append(second);
  expect(childStride(list, 1)).toBe(36);
  expect(childStride(list, 1, ":scope > div")).toBe(36);
  list.remove();
});

it("draws every item of a short list and a window of a long one in a scrolling element", async () => {
  const element = document.createElement("div");
  Object.defineProperty(element, "clientHeight", { value: 360 });
  document.body.append(element);
  const { result, rerender } = renderHook((props: { count: number; estimate: number }) =>
    useVirtualItems({ ...props, self: true, overscan: 0 }),
  { initialProps: { count: 50, estimate: 36 } });
  expect(result.current.end).toBe(50);
  act(() => result.current.ref(element));
  expect(result.current.ready).toBe(true);
  expect(result.current.perRow).toBe(1);
  rerender({ count: 1000, estimate: 36 });
  expect(result.current.start).toBe(0);
  expect(result.current.end).toBe(10);
  expect(result.current.after).toBe(990 * 36);
  rerender({ count: 1000, estimate: 72 });
  expect(result.current.end).toBe(5);
  element.scrollTop = 720;
  act(() => {
    element.dispatchEvent(new Event("scroll"));
  });
  await frame();
  expect(result.current.start).toBe(10);
  expect(result.current.before).toBe(720);
  let revealed = false;
  act(() => {
    revealed = result.current.reveal(100);
  });
  expect(revealed).toBe(true);
  expect(element.scrollTop).toBe(720 + 100 * 72 + 72 - 1080);
  act(() => {
    revealed = result.current.reveal(-1);
  });
  expect(revealed).toBe(false);
  element.remove();
});

it("reveals an item only once per new id, and again after it is cleared", () => {
  const scrollTo = vi.fn(() => true);
  const items = [{ id: "a" }, { id: "b" }];
  const { rerender } = renderHook((reveal: string | undefined) => useRevealItem(reveal, items, scrollTo, true), {
    initialProps: "b" as string | undefined,
  });
  expect(scrollTo).toHaveBeenCalledWith(1);
  rerender("b");
  expect(scrollTo).toHaveBeenCalledTimes(1);
  rerender(undefined);
  rerender("b");
  expect(scrollTo).toHaveBeenCalledTimes(2);
});
