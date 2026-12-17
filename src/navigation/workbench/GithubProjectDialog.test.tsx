import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { GithubProjectDialog } from "./GithubProjectDialog";
import type { GithubProjectPage } from "./GithubProjectTable";

afterEach(cleanup);
const url = "https://github.com/orgs/example/projects/3";
const page: GithubProjectPage = {
  title: "Delivery",
  url,
  viewer: "test",
  fields: [{ id: "note", name: "Notes", kind: "TEXT", options: [] }],
  views: [{ number: 8, name: "Backlog" }],
  view: null,
  limited: false,
  next: "next",
  revision: "rev",
  rows: [
    {
      id: "item",
      title: "Ship",
      kind: "Issue",
      number: 7,
      url: "https://github.com/example/app/issues/7",
      state: "OPEN",
      revision: "item-rev",
      values: { note: "Old" },
      limited: false,
    },
  ],
};
function mount(result?: GithubProjectPage) {
  const props = {
    repository: "example/app",
    busy: false,
    onChange: vi.fn(),
    onView: vi.fn(),
    onOpen: vi.fn(),
    onRefresh: vi.fn(),
    onPage: vi.fn(),
    onClose: vi.fn(),
    pageIndex: 0,
    page: result,
  };
  render(<GithubProjectDialog {...props} />);
  click("GitHub Projects");
  return props;
}
function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}
it("waits for a submitted link and forgets it when the dialog closes", () => {
  const props = mount();
  fireEvent.change(screen.getByLabelText("GitHub project URL"), {
    target: { value: " " + url + " " },
  });
  expect(props.onView).not.toHaveBeenCalled();
  click("Open project");
  expect(props.onView).toHaveBeenCalledExactlyOnceWith(url);
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(props.onClose).toHaveBeenCalledOnce();
  click("GitHub Projects");
  expect(
    (screen.getByLabelText("GitHub project URL") as HTMLInputElement).value,
  ).toBe("");
});
it("requires a second action to send a reviewed field update", () => {
  const props = mount(page);
  click("Edit Notes for Issue #7");
  fireEvent.change(screen.getByLabelText("Notes"), {
    target: { value: "New" },
  });
  click("Review change");
  expect(screen.getByText("Set Notes to New on GitHub?")).toBeTruthy();
  expect(props.onChange).not.toHaveBeenCalled();
  click("Confirm change");
  expect(props.onChange).toHaveBeenCalledExactlyOnceWith({
    fieldId: "note",
    itemId: "item",
    itemRevision: "item-rev",
    value: "New",
  });
});
it("reviews clear separately and never writes on Back or Cancel", () => {
  const props = mount(page);
  click("Edit Notes for Issue #7");
  click("Clear value");
  click("Back");
  click("Cancel");
  expect(props.onChange).not.toHaveBeenCalled();
  click("Edit Notes for Issue #7");
  click("Clear value");
  click("Confirm change");
  expect(props.onChange).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ value: null }),
  );
});
it("protects incomplete rows and supports cursor navigation", () => {
  const props = mount({ ...page, rows: [{ ...page.rows[0]!, limited: true }] });
  expect(
    (
      screen.getByRole("button", {
        name: "Edit Notes for Issue #7",
      }) as HTMLButtonElement
    ).disabled,
  ).toBe(true);
  click("Next");
  expect(props.onPage).toHaveBeenCalledExactlyOnceWith(false);
});
