import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ReactElement } from "react";
import { TooltipProvider } from "../overlays/Tooltip";
import { TabStrip } from "./TabStrip";

const original = Element.prototype.animate;
const played: { element: Element; animation: { onfinish: (() => void) | null } }[] = [];

beforeEach(() => {
  played.length = 0;
  Element.prototype.animate = function animate(this: Element) {
    const animation = { cancel() {}, onfinish: null, finished: new Promise(() => {}) };
    played.push({ element: this, animation });
    return animation as unknown as Animation;
  };
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 32));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Element.prototype.animate = original;
});

const strip = (names: string[]) => (
  <TooltipProvider>
    <TabStrip
      label="Files"
      tabs={names.map((name) => ({ id: name, label: name }))}
      active={names[0]!}
      onSelect={() => {}}
    />
  </TooltipProvider>
);
const show = async (rerender: (ui: ReactElement) => void, names: string[]) =>
  act(async () => rerender(strip(names)));

it("slides a new tab in, and moves nothing at first", async () => {
  const { rerender } = render(strip(["a.ts"]));
  expect(played).toHaveLength(0);
  await show(rerender, ["a.ts", "b.ts"]);
  const tab = screen.getByRole("tab", { name: "b.ts" }).closest("[data-slot=strip-tab]");
  expect(played.map((item) => item.element)).toContain(tab);
});

it("slides a closed tab out as a likeness that only the eye finds", async () => {
  const { rerender } = render(strip(["a.ts", "b.ts"]));
  await show(rerender, ["a.ts"]);
  expect(screen.queryByRole("tab", { name: "b.ts" })).toBeNull();
  const ghost = screen.getByText("b.ts").closest("[data-slot=strip-tab]")!;
  expect(ghost.getAttribute("aria-hidden")).toBe("true");
  played.find((item) => item.element === ghost)!.animation.onfinish?.();
  expect(screen.queryByText("b.ts")).toBeNull();
});

it("leaves the row alone when its tabs only change places or names", async () => {
  const { rerender } = render(strip(["a.ts", "b.ts"]));
  await show(rerender, ["b.ts", "a.ts"]);
  expect(played).toHaveLength(0);
});
