import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TerminalChatView, TerminalViewSwitch } from "../src";

afterEach(cleanup);

it("keeps Terminal available if Chat has no verified transcript", () => {
  const choose = vi.fn();
  render(
    <TerminalViewSwitch
      value="auto"
      onChange={choose}
      unavailable="Unavailable"
    />,
  );
  fireEvent.click(screen.getByRole("radio", { name: "Chat" }));
  expect(choose).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("radio", { name: "Terminal" }));
  expect(choose).toHaveBeenCalledWith("terminal");
});

it("renders only text and has no composer or automatic input", () => {
  const resume = vi.fn();
  render(
    <TerminalChatView
      title="Review"
      agent="Codex"
      messages={[
        { role: "user", text: "<button>Review</button>" },
        { role: "assistant", text: "Ready" },
      ]}
      onTerminal={resume}
    />,
  );
  const [mine, reply] = screen.getAllByRole("listitem");
  expect(mine?.classList.contains("self-end")).toBe(true);
  expect(reply?.classList.contains("self-end")).toBe(false);
  expect(screen.getByText("<button>Review</button>")).toBeTruthy();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("button", { name: "Review" })).toBeNull();
  expect(resume).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Back to terminal" }));
  expect(resume).toHaveBeenCalledOnce();
});

it("leaves navigation to the workspace header in an embedded transcript", () => {
  render(
    <TerminalChatView
      embedded
      title="Review"
      agent="Codex"
      messages={[{ role: "assistant", text: "Ready" }]}
      onTerminal={vi.fn()}
    />,
  );
  expect(screen.getByText("Ready")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Back to terminal" })).toBeNull();
});
