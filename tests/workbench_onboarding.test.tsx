import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  WorkbenchFirstBot,
  WorkbenchSetupGuide,
} from "../src/navigation/onboarding/WorkbenchOnboarding";
afterEach(cleanup);
const button = (name: string) => screen.getByRole("button", { name });
it("only appears with ready, incomplete, undismissed progress and holds progress on refresh", () => {
  const setup = (ready: boolean, done = false, dismissed = false) => (
    <WorkbenchSetupGuide
      ready={ready}
      dismissed={dismissed}
      onHide={vi.fn()}
      steps={[
        { id: "one", name: "One", description: "1", action: "Open first", done, onSelect: vi.fn() },
      ]}
    />
  );
  const { rerender } = render(setup(false));
  expect(screen.queryByText("Onboarding checklist")).toBeNull();
  rerender(setup(true));
  expect(screen.getByLabelText("0 of 1 setup steps complete")).toBeTruthy();
  rerender(setup(false));
  expect(button("Onboarding checklist")).toBeTruthy();
  rerender(setup(true, true));
  expect(screen.queryByText("Onboarding checklist")).toBeNull();
  rerender(setup(true, false, true));
  expect(screen.queryByText("Onboarding checklist")).toBeNull();
});
it("opens the first unfinished step and invokes only the selected action", async () => {
  const done = vi.fn(),
    next = vi.fn();
  render(
    <WorkbenchSetupGuide
      ready
      dismissed={false}
      onHide={vi.fn()}
      steps={[
        {
          id: "one",
          name: "Setup",
          description: "1",
          action: "First step",
          done: true,
          onSelect: done,
        },
        {
          id: "two",
          name: "Next",
          description: "2",
          action: "Second step",
          done: false,
          onSelect: next,
        },
      ]}
    />,
  );
  fireEvent.click(button("Onboarding checklist"));
  expect(await screen.findByRole("dialog", { name: "Onboarding checklist" })).toBeTruthy();
  expect(screen.queryByText("First step")).toBeNull();
  fireEvent.click(button("Second step"));
  expect(done).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledTimes(1);
});
it("moves focus out before hiding and offers a context-menu dismissal", async () => {
  const hide = vi.fn();
  render(
    <div>
      <WorkbenchSetupGuide
        ready
        dismissed={false}
        onHide={hide}
        steps={[
          {
            id: "one",
            name: "Setup",
            description: "1",
            action: "First",
            done: false,
            onSelect: vi.fn(),
          },
        ]}
      />
      <button>Next</button>
    </div>,
  );
  button("Hide from sidebar").focus();
  fireEvent.click(button("Hide from sidebar"));
  expect(hide).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(button("Next"));
  fireEvent.contextMenu(button("Onboarding checklist"));
  fireEvent.click(await screen.findByRole("menuitem", { name: "Hide from sidebar" }));
  expect(hide).toHaveBeenCalledTimes(2);
});
it("offers the three-face card, no Skip without a handler, and a quiet later action", () => {
  const newBot = vi.fn(),
    skip = vi.fn();
  const { rerender, container } = render(
    <WorkbenchFirstBot pitch onNewBot={newBot} onSkip={skip} />,
  );
  expect(container.querySelectorAll("img")).toHaveLength(3);
  expect(screen.getByText("Your AI teammate")).toBeTruthy();
  fireEvent.click(button("Skip"));
  expect(skip).toHaveBeenCalledOnce();
  rerender(<WorkbenchFirstBot pitch onNewBot={newBot} />);
  expect(screen.queryByText("Skip")).toBeNull();
  rerender(<WorkbenchFirstBot pitch={false} onNewBot={newBot} />);
  expect(screen.queryByText("Your AI teammate")).toBeNull();
  fireEvent.click(button("New bot"));
  expect(newBot).toHaveBeenCalledOnce();
});
