import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { BotGroupMembersDialog } from "./BotGroupMembersDialog";
import { BotGroupComposer, botGroupAudience } from "./BotGroupRoom";

afterEach(cleanup);
const members = [
  { id: "a", name: "Scout", engine: "Claude Code" },
  { id: "b", name: "Scout Two", engine: "Codex" },
];

it("uses the longest complete member name and deduplicates addresses, excluding quoted replies and paths", () => {
  expect(
    botGroupAudience("@Scout Two: @scout two, help", members, "all"),
  ).toEqual({ ids: ["b"] });
  expect(
    botGroupAudience(
      "> @everyone\n\`@Scout\` and @/src/file",
      members,
      "mentions",
    ),
  ).toEqual({ ids: [] });
  expect(botGroupAudience("Hey @everyone", members, "bot:a")).toEqual({
    ids: ["a", "b"],
  });
  expect(botGroupAudience("Inspect", members, "bot:b")).toEqual({ ids: ["b"] });
  expect(botGroupAudience("@elsewhere", members, "all").error).toBeTruthy();
  expect(
    botGroupAudience(
      "@Scout",
      members.map((m) => ({ ...m, name: "Scout" })),
      "all",
    ).error,
  ).toBeTruthy();
});
it("creates with two, names in picked order, and permits removing a missing member when editing", () => {
  const onSave = vi.fn();
  const props = { bots: members, busy: false, onClose: vi.fn(), onSave };
  const view = render(<BotGroupMembersDialog {...props} />);
  const press = (name: string) =>
    fireEvent.click(screen.getByRole("button", { name }));
  press("Scout Two");
  press("Create group");
  expect(onSave).not.toHaveBeenCalled();
  press("Scout");
  press("Create group");
  expect(onSave).toHaveBeenCalledWith({
    name: "Scout Two & Scout",
    botIds: ["b", "a"],
  });
  view.unmount();
  render(
    <BotGroupMembersDialog
      {...props}
      bots={[members[0]!, { ...members[1]!, unavailable: true }]}
      saved={{ name: "Old", botIds: ["b", "a"] }}
    />,
  );
  press("Scout Two");
  press("Save changes");
  expect(onSave).toHaveBeenLastCalledWith({ name: "Old", botIds: ["a"] });
});
it("previews and runs only explicit targets, never on input, and permits stop all", () => {
  const onRun = vi.fn(),
    onStop = vi.fn();
  const props = {
    members,
    draft: "@Scout Two inspect",
    mode: "all",
    disabled: false,
    onMode: vi.fn(),
    onDraft: vi.fn(),
    onRun,
  };
  const view = render(<BotGroupComposer {...props} />);
  expect(screen.getByText("To Scout Two")).toBeTruthy();
  const input = screen.getByLabelText("Local group request");
  fireEvent.keyDown(input, { key: "Enter" });
  expect(onRun).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: "Enter", metaKey: true });
  expect(onRun).toHaveBeenCalledExactlyOnceWith(["b"]);
  view.rerender(<BotGroupComposer {...props} draft="/run" />);
  fireEvent.click(screen.getByText("Run locally"));
  expect(onRun).toHaveBeenCalledOnce();
  view.rerender(<BotGroupComposer {...props} onStop={onStop} disabled />);
  fireEvent.click(screen.getByText("Stop all"));
  expect(onStop).toHaveBeenCalledOnce();
});
