import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FormFactorProvider } from "../lib/FormFactor";
import { PullToRefresh } from "./PullToRefresh";

const played: string[] = [];

beforeEach(() => {
  played.length = 0;
  window.__mistyHaptics = (kind) => played.push(kind);
});

afterEach(() => {
  cleanup();
  delete window.__mistyHaptics;
});

function pointer(kind: string, target: EventTarget, y: number) {
  const event = new MouseEvent(kind, {
    bubbles: true,
    cancelable: true,
    clientX: 100,
    clientY: y,
    button: 0,
  });
  Object.defineProperty(event, "pointerId", { value: 1 });
  Object.defineProperty(event, "pointerType", { value: "touch" });
  Object.defineProperty(event, "isPrimary", { value: true });
  act(() => {
    target.dispatchEvent(event);
  });
}

describe("PullToRefresh", () => {
  it("renders children untouched on desktop", () => {
    const { container } = render(
      <PullToRefresh onRefresh={() => {}}>
        <span>List</span>
      </PullToRefresh>,
    );
    expect(container.querySelector("[data-slot=pull-to-refresh]")).toBeNull();
    expect(container.textContent).toBe("List");
  });

  it("triggers onRefresh and threshold haptic when pulled past the threshold on touch", () => {
    const onRefresh = vi.fn();
    const { container } = render(
      <FormFactorProvider value="touch" platform="ios" scope="local">
        <PullToRefresh onRefresh={onRefresh}>
          <span>List</span>
        </PullToRefresh>
      </FormFactorProvider>,
    );
    const root = container.querySelector("[data-slot=pull-to-refresh]")!;
    pointer("pointerdown", root, 0);
    pointer("pointermove", root, 20);
    pointer("pointermove", root, 220);
    pointer("pointerup", root, 220);
    expect(played).toContain("threshold");
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
