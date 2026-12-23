import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "../overlays/Tooltip";
import { TabStrip } from "./TabStrip";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The test page has no animations, so React listens for the older name of the event. */
const animationEnd = (element: Element) =>
  fireEvent(element, createEvent("webkitAnimationEnd", element, { bubbles: true }));

it("scrolls to a new tab again once it has its width", () => {
  const scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  const strip = (names: string[]) => (
    <TooltipProvider>
      <TabStrip
        label="Files"
        tabs={names.map((name) => ({ id: name, label: name }))}
        active={names.at(-1)!}
        onSelect={() => {}}
      />
    </TooltipProvider>
  );
  const { rerender } = render(strip(["a.ts"]));
  rerender(strip(["a.ts", "b.ts"]));
  scroll.mockClear();
  const item = (name: string) =>
    screen.getByRole("tab", { name }).closest("[data-slot=strip-tab]")!;
  animationEnd(item("a.ts"));
  animationEnd(screen.getByRole("tab", { name: "b.ts" }));
  expect(scroll).not.toHaveBeenCalled();
  animationEnd(item("b.ts"));
  expect(scroll).toHaveBeenCalledOnce();
});
