import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TerminalQuickCommands } from "./TerminalQuickCommands";
import {
  searchTerminalQuickCommands,
  quickCommandIssue,
} from "./quick_command";
afterEach(cleanup);
const row = { id: "a", label: "Status", command: "git status --short" };
const second = { id: "b", label: "Git history", command: "git log" };
const props = () => ({
  commands: [row, second],
  mostRecent: "b",
  context: "/project",
  busy: false,
  onSave: vi.fn(() => true),
  onDelete: vi.fn(() => true),
  onClose: vi.fn(),
  onCopy: vi.fn(),
  onOpen: vi.fn(),
});
it("ranks exact labels over command text, then uses the most recent selection on clear", () => {
  const input = props();
  render(<TerminalQuickCommands {...input} />);
  expect(screen.getByText("git log")).toBeTruthy();
  const search = screen.getByLabelText("Search quick commands");
  fireEvent.change(search, { target: { value: "  STATUS  " } });
  expect(screen.getByText("git status --short")).toBeTruthy();
  fireEvent.change(search, { target: { value: "" } });
  expect(screen.getByText("git log")).toBeTruthy();
  fireEvent.keyDown(search, { key: "ArrowDown" });
  expect(screen.getByText("git status --short")).toBeTruthy();
  expect(input.onOpen).not.toHaveBeenCalled();
  expect(
    searchTerminalQuickCommands(input.commands, "git").map((x) => x.id),
  ).toEqual(["b", "a"]);
  expect(searchTerminalQuickCommands(input.commands, "x".repeat(2049))).toEqual(
    [],
  );
});
it.each([
  "\n",
  "\r",
  "\x1b",
  "\x00",
  "\x7f",
  "\t",
  "\u009b",
  "\u200b",
  "\u202e",
  "\u2028",
  "\u2029",
  "\ud800",
])("rejects hidden characters in names and command bodies %j", (hidden) => {
  for (const key of ["label", "command"])
    expect(quickCommandIssue({ ...row, [key]: "a" + hidden + "b" })).toMatch(
      /single line/,
    );
});
it("rejects overlong fields without silently truncating a command", () => {
  expect(quickCommandIssue({ ...row, label: "a".repeat(81) })).toContain("80");
  expect(quickCommandIssue({ ...row, command: "a".repeat(4001) })).toContain(
    "4,000",
  );
});
it("blocks multiline clipboard text and edits only after explicit save", () => {
  const input = props();
  render(<TerminalQuickCommands {...input} />);
  fireEvent.click(screen.getByText("Edit"));
  const field = screen.getByLabelText("Command text");
  expect(
    fireEvent.paste(field, { clipboardData: { getData: () => "hello\nnext" } }),
  ).toBe(false);
  fireEvent.click(screen.getByText("Save command"));
  expect(input.onSave).not.toHaveBeenCalled();
  fireEvent.change(field, { target: { value: "  git log --all  " } });
  fireEvent.click(screen.getByText("Save command"));
  expect(input.onSave).toHaveBeenCalledExactlyOnceWith({
    ...second,
    command: "  git log --all  ",
  });
  expect(input.onOpen).not.toHaveBeenCalled();
});
it("asks before deleting an exact entry", () => {
  const input = props();
  render(<TerminalQuickCommands {...input} />);
  fireEvent.click(screen.getByText("Delete"));
  expect(input.onDelete).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Delete command"));
  expect(input.onDelete).toHaveBeenCalledExactlyOnceWith(second);
});
