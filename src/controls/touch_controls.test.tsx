import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FormFactorProvider, type TouchPlatform } from "../lib/FormFactor";
import { ChoiceGroup } from "./ChoiceGroup";
import { IconButton } from "./IconButton";
import { Switch } from "./Switch";

const played: string[] = [];

beforeEach(() => {
  played.length = 0;
  window.__mistyHaptics = (kind) => played.push(kind);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete window.__mistyHaptics;
});

function pointer(kind: string, target: EventTarget, x: number, y = 10) {
  const event = new MouseEvent(kind, {
    bubbles: true,
    cancelable: true,
    clientX: x,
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

function drag(target: Element, xs: number[]) {
  const [first, ...rest] = xs;
  pointer("pointerdown", target, first);
  for (const x of rest) pointer("pointermove", target, x);
  pointer("pointerup", target, xs[xs.length - 1]);
  fireEvent.click(target);
}

function touch(node: ReactNode, platform: TouchPlatform = "ios") {
  return render(
    <FormFactorProvider value="touch" platform={platform} scope="local">
      {node}
    </FormFactorProvider>,
  );
}

function box(element: Element, left: number, right: number) {
  (element as HTMLElement).getBoundingClientRect = () =>
    ({ left, right, top: 0, bottom: 36, width: right - left, height: 36, x: left, y: 0 }) as DOMRect;
}

describe("Switch on touch", () => {
  it("draws its thumb with no shadow", () => {
    render(<Switch aria-label="On" />);
    const thumb = document.querySelector("[data-slot=switch-thumb]")!;
    expect(thumb.className).not.toMatch(/shadow/);
  });

  it("flips once its thumb is dragged past the middle, with the toggle haptic", () => {
    const onChange = vi.fn();
    touch(<Switch aria-label="On" onCheckedChange={onChange} />);
    const track = screen.getByRole("switch", { name: "On" });
    const thumb = track.querySelector("[data-slot=switch-thumb]")!;
    Object.defineProperty(track, "clientWidth", { value: 38 });
    Object.defineProperty(thumb, "offsetWidth", { value: 18 });
    drag(track, [5, 15, 40]);
    expect(onChange).toHaveBeenCalledWith(true);
    expect(played).toEqual(["toggle-on"]);
    expect(track.getAttribute("aria-checked")).toBe("true");
    expect((thumb as HTMLElement).style.translate).toBe("");
  });

  it("stays put when let go before the middle", () => {
    const onChange = vi.fn();
    touch(<Switch aria-label="On" defaultChecked onCheckedChange={onChange} />);
    const track = screen.getByRole("switch", { name: "On" });
    const thumb = track.querySelector("[data-slot=switch-thumb]")!;
    Object.defineProperty(track, "clientWidth", { value: 38 });
    Object.defineProperty(thumb, "offsetWidth", { value: 18 });
    drag(track, [30, 20, 15]);
    expect(onChange).not.toHaveBeenCalled();
    expect(track.getAttribute("aria-checked")).toBe("true");
  });

  it("plays the toggle haptic on a tap on touch, and none on a computer", () => {
    touch(<Switch aria-label="On" defaultChecked />);
    fireEvent.click(screen.getByRole("switch", { name: "On" }));
    expect(played).toEqual(["toggle-off"]);
    cleanup();
    played.length = 0;
    render(<Switch aria-label="Off" />);
    fireEvent.click(screen.getByRole("switch", { name: "Off" }));
    expect(screen.getByRole("switch", { name: "Off" }).getAttribute("aria-checked")).toBe("true");
    expect(played).toEqual([]);
  });
});

const views = [
  { value: "list", label: "List" },
  { value: "board", label: "Board" },
  { value: "calendar", label: "Calendar" },
] as const;

describe("ChoiceGroup on touch", () => {
  it("slides one thumb on touch and keeps the desktop's own fill", () => {
    touch(<ChoiceGroup label="View" value="list" onChange={() => {}} options={views} />);
    expect(document.querySelectorAll("[data-slot=choice-group-thumb]").length).toBe(1);
    expect(screen.getByRole("radio", { name: "List" }).className).not.toContain(
      "aria-checked:bg-control-active",
    );
    cleanup();
    render(<ChoiceGroup label="View" value="list" onChange={() => {}} options={views} />);
    expect(document.querySelector("[data-slot=choice-group-thumb]")).toBeNull();
    expect(screen.getByRole("radio", { name: "List" }).className).toContain(
      "aria-checked:bg-control-active",
    );
  });

  it("carries the choice under a dragged finger, a detent for each option crossed", () => {
    const onChange = vi.fn();
    touch(<ChoiceGroup label="View" value="list" onChange={onChange} options={views} />);
    const group = screen.getByRole("radiogroup", { name: "View" });
    box(screen.getByRole("radio", { name: "List" }), 0, 50);
    box(screen.getByRole("radio", { name: "Board" }), 50, 100);
    box(screen.getByRole("radio", { name: "Calendar" }), 100, 150);
    pointer("pointerdown", group, 10);
    pointer("pointermove", group, 30);
    pointer("pointermove", group, 70);
    expect(screen.getByRole("radio", { name: "Board" }).getAttribute("aria-checked")).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
    pointer("pointermove", group, 120);
    pointer("pointerup", group, 120);
    expect(played).toEqual(["detent", "detent"]);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("calendar");
  });
});

describe("IconButton tooltip on Android", () => {
  it("shows its label for a moment after a long press", () => {
    vi.useFakeTimers();
    touch(
      <IconButton label="Add">
        <Plus />
      </IconButton>,
      "android",
    );
    pointer("pointerdown", screen.getByRole("button", { name: "Add" }), 10);
    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(document.querySelector("[data-slot=tooltip-content]")?.textContent).toBe("Add");
    expect(played).toEqual(["lift"]);
    pointer("pointerup", window, 10);
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();
  });

  it("shows nothing on iOS or for a button that opens a menu", () => {
    vi.useFakeTimers();
    touch(
      <>
        <IconButton label="Add">
          <Plus />
        </IconButton>
        <IconButton label="More" aria-haspopup="menu">
          <Plus />
        </IconButton>
      </>,
      "ios",
    );
    pointer("pointerdown", screen.getByRole("button", { name: "Add" }), 10);
    act(() => {
      vi.advanceTimersByTime(450);
    });
    pointer("pointerup", window, 10);
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();
    cleanup();
    touch(
      <IconButton label="More" aria-haspopup="menu">
        <Plus />
      </IconButton>,
      "android",
    );
    pointer("pointerdown", screen.getByRole("button", { name: "More" }), 10);
    act(() => {
      vi.advanceTimersByTime(450);
    });
    pointer("pointerup", window, 10);
    expect(document.querySelector("[data-slot=tooltip-content]")).toBeNull();
  });
});
