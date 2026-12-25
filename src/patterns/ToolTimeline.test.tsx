import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ToolBody,
  ToolLines,
  ToolList,
  ToolPath,
  ToolRow,
  TurnChanges,
  TurnFold,
  TurnStatus,
  TurnTasks,
} from "./ToolTimeline";

afterEach(cleanup);

describe("TurnFold", () => {
  it("opens and closes the steps it folds away", () => {
    const onToggle = vi.fn();
    const { rerender } = render(<TurnFold summary="Explored 4 files" open={false} onToggle={onToggle} controls="steps" more={3} meta="2s" />);
    const line = screen.getByRole("button", { name: /Explored 4 files/ });
    expect(line.getAttribute("aria-expanded")).toBe("false");
    expect(line.getAttribute("aria-controls")).toBe("steps");
    expect(line.textContent).toContain("+3 more");
    fireEvent.click(line);
    expect(onToggle).toHaveBeenCalled();
    rerender(<TurnFold summary="Explored 4 files" open live onToggle={onToggle} />);
    expect(screen.getByRole("button", { name: /Explored/ }).getAttribute("aria-expanded")).toBe("true");
  });

  it("opens a picture its steps took in a viewer", async () => {
    render(
      <TurnFold
        summary="Took screenshots"
        open={false}
        onToggle={vi.fn()}
        pictures={[
          { src: "one.png", label: "Home page" },
          { src: "two.png", label: "Settings" },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open Settings" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("img", { name: "Settings" }).getAttribute("src")).toBe("two.png");
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("ToolRow", () => {
  it("is a plain line when it can't open", () => {
    render(
      <ToolList label="Steps">
        <li>
          <ToolRow name="Read" target={<ToolPath path="src/a.ts" />} meta="1s" />
        </li>
      </ToolList>,
    );
    expect(screen.getByRole("list", { name: "Steps" })).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("listitem").textContent).toContain("src/a.ts");
  });

  it("opens to its body and says when it failed or waits", () => {
    const onToggle = vi.fn();
    const { rerender } = render(<ToolRow name="Ran" target="npm test" state="failed" onToggle={onToggle} controls="body" />);
    const row = screen.getByRole("button", { name: /npm test, failed/ });
    expect(row.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(row);
    expect(onToggle).toHaveBeenCalled();
    rerender(
      <>
        <ToolRow name="Ran" target="npm test" state="waiting" open onToggle={onToggle} pictures={[{ src: "p.png", label: "Shot" }]} />
        <ToolBody>output</ToolBody>
      </>,
    );
    expect(screen.getByRole("button", { name: /waiting for you/ }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("button", { name: "Open Shot" })).toBeTruthy();
    expect(screen.getByText("output")).toBeTruthy();
  });
});

describe("ToolRow's kind and reason", () => {
  it("leads with its kind's glyph and says why it failed only while closed", () => {
    const row = (open: boolean) => (
      <ToolRow kind="command" name="Ran" target="npm test" state="failed" under="missing module" open={open} onToggle={vi.fn()} />
    );
    const { container, rerender } = render(row(false));
    expect(container.querySelector("svg.misty-step-glyph")).toBeTruthy();
    expect(screen.getByText("missing module")).toBeTruthy();
    rerender(row(true));
    expect(screen.queryByText("missing module")).toBeNull();
  });
});

describe("ToolPath and ToolLines", () => {
  it("dims the folder and keeps a bare name whole", () => {
    const { container, rerender } = render(<ToolPath path={"src\\lib\\a.ts"} />);
    expect(container.textContent).toBe("src\\lib\\a.ts");
    expect(container.querySelector("span")!.textContent).toBe("src\\lib\\");
    rerender(<ToolPath path="folder/" />);
    expect(container.querySelector("span")).toBeNull();
    rerender(<ToolPath path="README.md" />);
    expect(container.textContent).toBe("README.md");
  });

  it("shows what was added and removed, or nothing", () => {
    const { container, rerender } = render(<ToolLines added={23} removed={4} />);
    expect(container.textContent).toBe("+23−4");
    rerender(<ToolLines added={0} />);
    expect(container.textContent).toBe("");
    rerender(<ToolLines removed={2} />);
    expect(container.textContent).toBe("−2");
  });
});

describe("TurnStatus", () => {
  it("says what the turn is doing", () => {
    render(<TurnStatus phrase="Running npm test" elapsed="12s" extra="attempt 2" />);
    const status = screen.getByRole("status");
    expect(status.textContent).toContain("Running npm test");
    expect(status.textContent).toContain("12s");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("opens what is running now", () => {
    const onToggle = vi.fn();
    render(<TurnStatus phrase="Waiting for you" waiting open onToggle={onToggle} controls="live" />);
    const line = screen.getByRole("button", { name: /Waiting for you/ });
    expect(line.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(line);
    expect(onToggle).toHaveBeenCalled();
  });
});

describe("TurnChanges", () => {
  it("shows nothing when no files changed", () => {
    const { container } = render(<TurnChanges files={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("counts the changed files and opens one", () => {
    const onOpen = vi.fn();
    render(
      <TurnChanges
        files={[
          { path: "/repo/src/a.ts", shown: "src/a.ts", added: 2, removed: 1, onOpen },
          { path: "b.ts", added: 5 },
        ]}
        action={<span>Review changes</span>}
      />,
    );
    const section = screen.getByRole("region", { name: "Changed files" });
    expect(section.textContent).toContain("2 files changed");
    expect(section.textContent).not.toContain("/repo");
    expect(section.textContent).toContain("Review changes");
    fireEvent.click(within(section).getByRole("button", { name: /a\.ts/ }));
    expect(onOpen).toHaveBeenCalled();
  });

  it("says one file changed", () => {
    render(<TurnChanges files={[{ path: "only.ts" }]} />);
    expect(screen.getByText("1 file changed")).toBeTruthy();
  });
});

describe("TurnTasks", () => {
  it("lists every task with its state in words", () => {
    render(
      <TurnTasks
        label="Tasks"
        head="Goal: ship it"
        foot={<button type="button">Continue</button>}
        tasks={[
          { id: "1", title: "Plan", state: "done" },
          { id: "2", title: "Build", state: "working", note: "Halfway" },
          { id: "3", title: "Ask", state: "waiting", depth: 1 },
          { id: "4", title: "Test", state: "pending" },
          { id: "5", title: "Deploy", state: "failed" },
          { id: "6", title: "Docs", state: "skipped" },
        ]}
      />,
    );
    const items = within(screen.getByRole("list", { name: "Tasks" })).getAllByRole("listitem");
    expect(items.map((item) => item.textContent?.replace(/\s+/g, " ").trim())).toEqual([
      "DonePlan",
      "In progressBuildHalfway",
      "WaitingAsk",
      "Not startedTest",
      "FailedDeploy",
      "SkippedDocs",
    ]);
    expect(screen.getByText("Goal: ship it")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continue" })).toBeTruthy();
  });
});
