import { createRef } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { TimelineMinimap } from "../src/patterns/timeline/TimelineMinimap";
import {
  resolveTimelineMinimapMarkCount,
  resolveTimelineMinimapMarkIndex,
  resolveTimelineMinimapIndexFromPointer,
} from "../src/patterns/timeline/timeline_minimap";
import { forwardWheelToTimeline } from "../src/patterns/timeline/timeline_wheel";

afterEach(cleanup);

const rect = (top: number, width: number, height: number): DOMRect => ({
  top,
  width,
  height,
  x: 0,
  left: 0,
  right: width,
  y: top,
  bottom: top + height,
  toJSON: () => ({}),
});

function pane(width = 700, count = 6) {
  const root = createRef<HTMLElement>();
  const items = Array.from({ length: count }, (_, i) => ({
    id: "item" + i,
    prompt: "Prompt number " + i,
    answer: "Answer number " + i,
  }));
  const { container } = render(
    <section ref={root}>
      <TimelineMinimap root={root} items={items} />
      <main className="misty-scrollbar-composer">
        {items.map((item) => (
          <article key={item.id} data-message-id={item.id}>
            {item.prompt}
          </article>
        ))}
      </main>
      <div data-slot="composer-dock" />
    </section>,
  );
  const viewport = container.querySelector("main")!;
  Object.defineProperties(viewport, {
    clientWidth: { value: width },
    clientHeight: { value: 540 },
    scrollHeight: { value: count * 420 },
  });
  viewport.getBoundingClientRect = () => rect(42, width, 540);
  viewport.nextElementSibling!.getBoundingClientRect = () => rect(460, width, 122);
  Array.from(viewport.children).forEach((node, i) => {
    node.getBoundingClientRect = () => rect(42 + i * 420 - viewport.scrollTop, width, 420);
  });
  const committed = vi.fn();
  viewport.addEventListener("misty:scroll-position", committed);
  fireEvent.scroll(viewport);
  return { viewport, committed, panel: within(container) };
}

it("previews and navigates by keyboard only inside the focused split pane", async () => {
  const other = pane();
  const { viewport, committed, panel } = pane();
  const rail = await panel.findByRole("button", { name: "Jump to prompt" });
  fireEvent.focus(rail);
  fireEvent.keyDown(rail, { key: "End" });
  expect(panel.getByText("Answer number 5")).toBeTruthy();
  fireEvent.keyDown(rail, { key: "Escape" });
  expect(panel.queryByText("Answer number 5")).toBeNull();
  fireEvent.keyDown(rail, { key: "ArrowDown" });
  fireEvent.keyDown(rail, { key: "Enter" });
  expect(viewport.scrollTop).toBe(420 - 24);
  expect(other.viewport.scrollTop).toBe(0);
  expect(committed).toHaveBeenCalledTimes(1);
  expect(other.committed).not.toHaveBeenCalled();
  fireEvent.scroll(viewport);
  await waitFor(() =>
    expect(panel.getByRole("button", { name: "Previous prompt" }).hasAttribute("disabled")).toBe(
      false,
    ),
  );
  fireEvent.click(panel.getByRole("button", { name: "Next prompt" }));
  expect(viewport.scrollTop).toBe(840 - 24);
});

it("keeps prompt previews and navigation in compact panes without covering the composer", async () => {
  const { panel } = pane(300, 60);
  const nav = await panel.findByRole("navigation");
  expect(nav.style.top).toBe("42px");
  expect(nav.style.height).toBe("418px");
  expect(panel.queryByRole("button", { name: "Previous prompt" })).toBeNull();
  const button = panel.getByRole("button", { name: "Jump to prompt" });
  fireEvent.focus(button);
  fireEvent.keyDown(button, { key: "End" });
  expect(panel.getByText("Answer number 59")).toBeTruthy();
  fireEvent.keyDown(button, { key: "Home" });
  expect(panel.getByText("Answer number 0")).toBeTruthy();
});

it("does not add extra controls to a single message", () => {
  pane(650, 1);
  expect(screen.queryByRole("navigation")).toBeNull();
});

it("groups marks while letting the pointer reach distinct prompts and both ends", () => {
  const count = 1000;
  const marks = resolveTimelineMinimapMarkCount(count, 50);
  expect(marks).toBe(11);
  expect(resolveTimelineMinimapMarkIndex(999, count, marks)).toBe(marks - 1);
  const at = (pointerY: number) =>
    resolveTimelineMinimapIndexFromPointer({
      itemCount: count,
      railTop: 30,
      railHeight: 50,
      pointerY,
    });
  expect(at(5)).toBe(0);
  expect(at(100)).toBe(999);
  expect(at(41)).not.toBe(at(42));
});

it("forwards vertical intent and leaves horizontal swipes and zoom alone", () => {
  const viewport = document.createElement("main");
  viewport.scrollBy = vi.fn();
  const forward = (extra: WheelEventInit = {}) => {
    const event = new WheelEvent("wheel", { cancelable: true, deltaY: -35, ...extra });
    forwardWheelToTimeline(event, viewport);
    return event.defaultPrevented;
  };
  expect(forward({ deltaX: 100 })).toBe(false);
  expect(forward({ ctrlKey: true })).toBe(false);
  expect(forward()).toBe(true);
  expect(viewport.scrollBy).toHaveBeenCalledExactlyOnceWith({ top: -35 });
});
