import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LevelName, LevelSlider } from "./LevelSlider";

afterEach(cleanup);

it("is one slider that says its level in words and moves a level at a time", () => {
  const onValueCommit = vi.fn();
  render(
    <LevelSlider
      aria-label="Effort"
      aria-valuetext="High"
      levels={4}
      value={2}
      onValueCommit={onValueCommit}
    />,
  );
  const slider = screen.getByRole("slider", { name: "Effort" });
  expect(slider.getAttribute("aria-valuetext")).toBe("High");
  expect(slider.getAttribute("aria-valuemax")).toBe("3");
  fireEvent.keyDown(slider, { key: "ArrowRight" });
  expect(onValueCommit).toHaveBeenCalledWith(3);
});

it("rolls the name in from the way the level moved", () => {
  const { container, rerender } = render(
    <LevelName level={1} levels={3}>
      Medium
    </LevelName>,
  );
  const from = () =>
    container.querySelector<HTMLElement>("[data-slot=level-name]")!.style.getPropertyValue("--level-from");
  rerender(
    <LevelName level={0} levels={3}>
      Low
    </LevelName>,
  );
  expect(from()).toBe("-1");
  rerender(
    <LevelName level={2} levels={3}>
      High
    </LevelName>,
  );
  expect(from()).toBe("1");
});
