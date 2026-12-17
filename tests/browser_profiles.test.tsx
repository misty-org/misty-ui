import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BrowserProfilesDialog } from "../src/patterns/BrowserProfilesDialog";

const row = { id: "qa", name: "QA" };
const button = (name: string) => screen.getByRole("button", { name });
const list = vi.fn();
const apply = vi.fn();
const close = vi.fn();
const open = (current?: string) =>
  render(
    <BrowserProfilesDialog
      current={current}
      hasPage
      inUse={(id) => id === current}
      onProfiles={list}
      onSelect={apply}
      onClose={close}
    />,
  );
async function select() {
  await screen.findByRole("button", { name: "New profile" });
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Tab profile" }), {
    key: "Enter",
  });
  fireEvent.click(await screen.findByRole("option", { name: "QA" }));
}
beforeEach(() => {
  if (!Element.prototype.scrollIntoView)
    Element.prototype.scrollIntoView = () => {};
  list.mockReset().mockResolvedValue([row]);
  apply.mockReset();
  close.mockReset();
});
afterEach(cleanup);

it("keeps the current page open when assigning a profile to a new tab", async () => {
  open();
  await select();
  screen.getByText(/Unsaved changes will be lost/);
  expect(apply).not.toHaveBeenCalled();
  fireEvent.click(button("Open new tab"));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(apply).toHaveBeenCalledExactlyOnceWith(row, true);
});
it("keeps active profiles, rejects duplicate names and does not offer a redundant switch", async () => {
  open("qa");
  await screen.findByRole("button", { name: "Remove profile" });
  expect(button("Remove profile").hasAttribute("disabled")).toBe(true);
  expect(button("Close page and switch").hasAttribute("disabled")).toBe(true);
  fireEvent.click(button("New profile"));
  fireEvent.change(screen.getByLabelText("Profile name"), {
    target: { value: " qa " },
  });
  expect(button("Create profile").hasAttribute("disabled")).toBe(true);
  fireEvent.click(button("Back"));
  expect(list).toHaveBeenCalledExactlyOnceWith({ kind: "list" });
});
it("requires confirmation before removing a profile and keeps the menu open", async () => {
  open();
  await select();
  fireEvent.click(button("Remove profile"));
  await screen.findByRole("alertdialog");
  expect(list).toHaveBeenCalledTimes(1);
  list.mockResolvedValueOnce([]);
  fireEvent.click(button("Remove"));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect(list).toHaveBeenLastCalledWith({ kind: "remove", id: row.id });
  expect(screen.queryByRole("button", { name: "Remove profile" })).toBeNull();
  expect(close).not.toHaveBeenCalled();
  expect(apply).not.toHaveBeenCalled();
});
it("never shows native exception text when a profile expires", async () => {
  list.mockRejectedValueOnce(Error("sensitive.native.details"));
  open();
  await screen.findByText(/Couldn’t update/);
  expect(screen.queryByText(/sensitive/)).toBeNull();
  expect(screen.queryByRole("button", { name: "Open new tab" })).toBeNull();
});
