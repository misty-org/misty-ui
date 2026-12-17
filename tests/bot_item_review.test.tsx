import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  BotItemReview,
  type BotItemAction,
} from "../src/navigation/bots/BotItemReview";

afterEach(cleanup);
const items = ["alpha", "beta", "gamma"].map((id) => ({
  id,
  title: id,
  status: id === "gamma" ? "Unread" : "Approval",
  agent: "Claude",
}));
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
function show() {
  let invoke: (action: BotItemAction) => void = () => {};
  const save = vi.fn().mockResolvedValue(undefined);
  const ui = (list: typeof items) => (
    <BotItemReview
      items={list}
      shortcuts={{ back: "", previous: "", next: "" }}
      bind={(_, act) => {
        invoke = act;
        return () => {
          invoke = () => {};
        };
      }}
      renderItem={(item, note) => (
        <div>
          Current {item.title}
          {note}
        </div>
      )}
      onSave={save}
    />
  );
  const view = render(ui(items));
  click(/Review agent items/);
  return {
    invoke: (action: BotItemAction) => act(() => invoke(action)),
    save,
    removeFirst: () => view.rerender(ui(items.slice(1))),
    reorder: () =>
      view.rerender(
        ui([
          { ...items[0]!, id: "fresh", title: "Newest" },
          ...items.slice().reverse(),
        ]),
      ),
  };
}
it("steps only through the filtered list and returns focus to the reviewed row", async () => {
  const { invoke } = show();
  const field = await screen.findByLabelText("Search agent items");
  fireEvent.change(field, { target: { value: "approval" } });
  click(/alpha/);
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "Previous item" })
      .disabled,
  ).toBe(true);
  click("Next item");
  expect(screen.getByText("Current beta")).toBeDefined();
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: "Next item" })
      .disabled,
  ).toBe(true);
  invoke("next");
  expect(screen.getByText("Last item")).toBeDefined();
  invoke("back");
  const row = within(screen.getByRole("dialog")).getByRole("button", {
    name: /beta/,
  });
  expect(document.activeElement).toBe(row);
  expect(
    (screen.getByLabelText("Search agent items") as HTMLInputElement).value,
  ).toBe("approval");
});

it("preserves one unsent draft per item and saves only explicit private text", async () => {
  const { invoke, save } = show();
  click(/alpha/);
  click("Draft a reply");
  fireEvent.change(screen.getByLabelText("Private reply draft"), {
    target: { value: "My draft" },
  });
  invoke("next");
  expect(screen.queryByLabelText("Private reply draft")).toBeNull();
  invoke("previous");
  expect(
    (screen.getByLabelText("Private reply draft") as HTMLTextAreaElement).value,
  ).toBe("My draft");
  expect(save).not.toHaveBeenCalled();
  save.mockRejectedValueOnce(new Error("denied"));
  click("Save local draft");
  await screen.findByText(/Couldn’t save/);
  expect(
    (screen.getByLabelText("Private reply draft") as HTMLTextAreaElement).value,
  ).toBe("My draft");
  click("Save local draft");
  await waitFor(() =>
    expect(screen.queryByLabelText("Private reply draft")).toBeNull(),
  );
  expect(save).toHaveBeenLastCalledWith(items[0], "My draft");
});

it("returns to the list when access to the selected row disappears", () => {
  const { removeFirst } = show();
  click(/alpha/);
  removeFirst();
  expect(screen.queryByText("Current alpha")).toBeNull();
  expect(screen.getByLabelText("Search agent items")).toBeDefined();
});

it("keeps the opening order through an index refresh, showing arrivals after Back", () => {
  const { reorder, invoke } = show();
  click(/alpha/);
  reorder();
  invoke("next");
  expect(screen.getByText("Current beta")).toBeDefined();
  expect(screen.getByRole("group", { name: "Item 2 of 3" })).toBeDefined();
  invoke("back");
  expect(screen.getByRole("button", { name: /Newest/ })).toBeDefined();
});

it("uses local mornings and avoids duplicate snooze choices on Sunday and Monday", async () => {
  const { snoozeChoices } =
    await import("../src/navigation/bots/BotItemTriage");
  const sunday = snoozeChoices(new Date(2026, 2, 8, 9, 0).getTime());
  expect(sunday.map((option) => option.label)).toEqual([
    "Later today",
    "Tomorrow",
    "In a week",
  ]);
  expect(new Date(sunday[0]!.at).getHours()).toBe(18);
  expect(new Date(sunday[1]!.at).getHours()).toBe(9);
  const monday = snoozeChoices(new Date(2026, 2, 9, 19, 12).getTime());
  expect(monday.map((option) => option.label)).toEqual([
    "In 3 hours",
    "Tomorrow",
    "In a week",
  ]);
  expect(new Date(monday[0]!.at).getHours()).toBe(23);
  const friday = snoozeChoices(new Date(2026, 2, 6, 14, 0).getTime());
  expect(friday.map((option) => option.label)).toEqual([
    "Later today",
    "Tomorrow",
    "Monday",
    "In a week",
  ]);
  expect(new Date(friday[2]!.at).getHours()).toBe(9);
  expect(new Date(friday[2]!.at).getDay()).toBe(1);
});
