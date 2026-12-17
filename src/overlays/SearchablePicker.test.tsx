import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Cloud, GitBranch, Plus } from "lucide-react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  SearchablePicker,
  type SearchablePickerOption,
} from "./SearchablePicker";

afterEach(cleanup);
beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => undefined;
});

const options: SearchablePickerOption[] = [
  { id: "local:main", value: "main", label: "main", icon: GitBranch },
  { id: "local:feature", value: "feature", label: "feature", icon: GitBranch },
  { id: "remote:release", value: "release", label: "release", icon: Cloud },
];

function picker(props: Partial<Parameters<typeof SearchablePicker>[0]> = {}) {
  return render(
    <SearchablePicker
      label="Branch"
      icon={GitBranch}
      options={options}
      value="main"
      searchLabel="Search branches"
      emptyLabel="No branches match"
      onPick={vi.fn()}
      {...props}
    />,
  );
}

const openList = () =>
  fireEvent.click(screen.getByRole("button", { name: "Branch" }));

describe("SearchablePicker", () => {
  it("shows the pick on its trigger and tells as it opens", () => {
    const onOpen = vi.fn();
    picker({ onOpen });
    expect(
      screen.getByRole("button", { name: "Branch" }).textContent,
    ).toContain("main");
    openList();
    expect(onOpen).toHaveBeenCalledOnce();
    expect(screen.getByPlaceholderText("Search branches")).toBeTruthy();
    expect(
      screen.getByRole("option", { name: "main" }).getAttribute("data-checked"),
    ).toBe("true");
  });

  it("narrows the rows as the search is typed and picks one", () => {
    const onPick = vi.fn();
    picker({ onPick });
    openList();
    fireEvent.change(screen.getByPlaceholderText("Search branches"), {
      target: { value: "rel" },
    });
    expect(screen.queryByRole("option", { name: "feature" })).toBeNull();
    fireEvent.click(screen.getByRole("option", { name: "release" }));
    expect(onPick).toHaveBeenCalledWith("release");
    expect(screen.queryByPlaceholderText("Search branches")).toBeNull();
  });

  it("says when nothing matches", () => {
    picker();
    openList();
    fireEvent.change(screen.getByPlaceholderText("Search branches"), {
      target: { value: "zzz" },
    });
    expect(screen.getByText("No branches match")).toBeTruthy();
  });

  it("shows the spinner while the options are read, and its actions after them", () => {
    const onSelect = vi.fn();
    picker({
      options: undefined,
      actions: [{ icon: Plus, label: "New branch", onSelect }],
    });
    openList();
    expect(screen.queryByRole("option", { name: "main" })).toBeNull();
    fireEvent.click(screen.getByRole("option", { name: "New branch" }));
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it("opens from an element of your own", () => {
    picker({ trigger: <button type="button">main branch</button> });
    fireEvent.click(screen.getByRole("button", { name: "main branch" }));
    expect(screen.getByPlaceholderText("Search branches")).toBeTruthy();
  });
});

it("keeps disabled field pickers closed, resets an open menu and retains outside focus", async () => {
  const onPick = vi.fn(),
    onOpen = vi.fn();
  const fixture = (disabled: boolean) => (
    <>
      <button type="button">Outside</button>
      <SearchablePicker
        variant="field"
        disabled={disabled}
        label="After creation"
        value="main"
        searchLabel="Search choices"
        emptyLabel="No choices"
        options={options}
        onOpen={onOpen}
        onPick={onPick}
      />
    </>
  );
  const view = render(fixture(true));
  const button = screen.getByRole("button", { name: "After creation" });
  expect(button.hasAttribute("disabled")).toBe(true);
  fireEvent.click(button);
  expect(onOpen).not.toHaveBeenCalled();
  view.rerender(fixture(false));
  fireEvent.click(button);
  expect(screen.getByPlaceholderText("Search choices")).toBeTruthy();
  view.rerender(fixture(true));
  // Radix returns focus in a task after the content unmounts. Settle that
  // close while the trigger is disabled, before opening a second popover.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  view.rerender(fixture(false));
  expect(screen.queryByPlaceholderText("Search choices")).toBeNull();
  fireEvent.click(button);
  const outside = screen.getByRole("button", { name: "Outside" });
  act(() => outside.focus());
  await waitFor(() =>
    expect(screen.queryByPlaceholderText("Search choices")).toBeNull(),
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(document.activeElement).toBe(outside);
  expect(onPick).not.toHaveBeenCalled();
});
