import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { Plus, X } from "lucide-react";
import { afterEach, expect, it, vi } from "vitest";

import { IconButton } from "../controls/IconButton";
import { TooltipProvider } from "./Tooltip";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function controls() {
  render(
    <TooltipProvider>
      <IconButton label="New thread">
        <Plus />
      </IconButton>
      <IconButton label="Close">
        <X />
      </IconButton>
    </TooltipProvider>,
  );
  return [
    screen.getByRole("button", { name: "New thread" }),
    screen.getByRole("button", { name: "Close" }),
  ] as const;
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

it("requires a deliberate hover on every control and cancels a pending label on exit", () => {
  vi.useFakeTimers();
  const [first, second] = controls();
  const pointer = { pointerType: "mouse" };
  fireEvent.pointerMove(first, pointer);
  advance(550);
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.pointerLeave(first, pointer);
  advance(250);
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.pointerMove(first, pointer);
  advance(700);
  expect(screen.getByRole("tooltip").textContent).toBe("New thread");
  fireEvent.pointerLeave(first, pointer);
  fireEvent.pointerMove(second, pointer);
  advance(600);
  expect(screen.queryByRole("tooltip")).toBeNull();
  advance(100);
  expect(screen.getByRole("tooltip").textContent).toBe("Close");
  fireEvent.pointerLeave(second, pointer);
  expect(screen.queryByRole("tooltip")).toBeNull();
});

it("shows keyboard hints immediately and dismisses them on blur", () => {
  vi.useFakeTimers();
  const [first] = controls();
  act(() => first.focus());
  expect(screen.getByRole("tooltip").textContent).toBe("New thread");
  act(() => first.blur());
  expect(screen.queryByRole("tooltip")).toBeNull();
});
