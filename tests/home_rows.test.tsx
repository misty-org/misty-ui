import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AgentFace,
  ComputerRow,
  MenuItem,
  ThreadBranch,
  ThreadRow,
  TooltipProvider,
} from "../src";

afterEach(cleanup);

const face = <AgentFace size="xs" mark="engine:claude" />;

describe("ThreadRow", () => {
  it("shows its state at its end, named by its label, and opens on a press", () => {
    const open = vi.fn();
    render(
      <TooltipProvider>
        <ThreadRow
          face={face}
          title="Pricing audit"
          line="#research, run by Ana"
          state="waiting"
          stateLabel="Needs your approval"
          at={Date.now()}
          onOpen={open}
        />
      </TooltipProvider>,
    );
    expect(
      screen.getByRole("img", { name: "Needs your approval" }),
    ).toBeTruthy();
    expect(document.querySelector("time")).toBeNull();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Pricing audit, #research, run by Ana",
      }),
    );
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("shows the time when it has no state, and a menu named for it", () => {
    render(
      <TooltipProvider>
        <ThreadRow
          face={face}
          title="Weekly report"
          at={Date.now() - 2 * 60 * 60 * 1000}
          menu={<MenuItem label="Pin" />}
        />
      </TooltipProvider>,
    );
    expect(document.querySelector("time")?.textContent).toBe("2h");
    expect(
      screen.getByRole("button", { name: "Actions for Weekly report" }),
    ).toBeTruthy();
  });

  it("draws a branch only when it holds rows", () => {
    const { container, rerender } = render(
      <ThreadBranch label="Threads in #design" />,
    );
    expect(container.querySelector('[data-slot="thread-branch"]')).toBeNull();
    rerender(
      <TooltipProvider>
        <ThreadBranch label="Threads in #design">
          <ThreadRow face={face} title="Sketches" state="working" />
        </ThreadBranch>
      </TooltipProvider>,
    );
    expect(
      screen.getByRole("group", { name: "Threads in #design" }),
    ).toBeTruthy();
  });

  it("keeps a management row's menu visible alongside its timestamp without hovering", () => {
    render(
      <TooltipProvider>
        <ThreadRow
          face={face}
          title="Build"
          at={Date.now()}
          showActions
          menu={<MenuItem label="Pin" />}
        />
      </TooltipProvider>,
    );
    expect(
      screen
        .getByRole("button", { name: "Actions for Build" })
        .closest(".opacity-0"),
    ).toBeNull();
    expect(document.querySelector("time")).toBeTruthy();
  });
});

describe("ComputerRow", () => {
  it("marks an online computer and lists what runs on it", () => {
    render(
      <TooltipProvider>
        <ComputerRow platform="mac" name="MacBook Pro" line="Main computer">
          <span>Pricing audit</span>
        </ComputerRow>
      </TooltipProvider>,
    );
    expect(screen.getByRole("img", { name: "Online" })).toBeTruthy();
    expect(
      screen.getByRole("group", { name: "On MacBook Pro" }).textContent,
    ).toBe("Pricing audit");
  });

  it("shows no mark and dims while asleep", () => {
    const { container } = render(
      <TooltipProvider>
        <ComputerRow platform="windows" name="Studio PC" line="Asleep" asleep />
      </TooltipProvider>,
    );
    expect(screen.queryByRole("img", { name: "Online" })).toBeNull();
    expect(
      container.querySelector('[data-slot="computer-row"]')?.className,
    ).toContain("opacity-55");
    expect(screen.queryByRole("group")).toBeNull();
  });
});
