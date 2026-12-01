import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import * as React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { FilterBar, FilterChip } from "./FilterBar";

afterEach(cleanup);

const operators = [
  { value: "is", label: "is" },
  { value: "is_not", label: "is not" },
  { value: "any", label: "is any of" },
];

const openMenu = (trigger: HTMLElement) => fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });

it("shows each filter as one chip and clears them all", () => {
  const onClear = vi.fn();
  const onRemove = vi.fn();
  render(
    <FilterBar label="Task filters" onClear={onClear}>
      <FilterChip
        subject="Status"
        operator="is"
        operators={operators}
        onOperator={() => {}}
        value="In progress"
        onRemove={onRemove}
      />
    </FilterBar>,
  );
  const bar = screen.getByRole("toolbar", { name: "Task filters" });
  expect(within(bar).getByText("Status")).toBeTruthy();
  expect(within(bar).getByText("In progress")).toBeTruthy();
  fireEvent.click(within(bar).getByRole("button", { name: "Remove Status filter" }));
  expect(onRemove).toHaveBeenCalledOnce();
  fireEvent.click(within(bar).getByRole("button", { name: "Clear all" }));
  expect(onClear).toHaveBeenCalledOnce();
});

it("names the bar Filters by default", () => {
  render(<FilterBar onClear={() => {}}>{null}</FilterBar>);
  expect(screen.getByRole("toolbar", { name: "Filters" })).toBeTruthy();
});

it("changes how a filter matches from its operator menu, checking the one in use", () => {
  const onOperator = vi.fn();
  render(
    <FilterChip
      subject="Label"
      operator="is_not"
      operators={operators}
      onOperator={onOperator}
      value="Design"
      onRemove={() => {}}
    />,
  );
  const trigger = screen.getByRole("button", { name: "is not" });
  openMenu(trigger);
  const items = screen.getAllByRole("menuitemradio");
  expect(items.map((item) => item.textContent)).toEqual(["is", "is not", "is any of"]);
  expect(screen.getByRole("menuitemradio", { name: "is not" }).getAttribute("aria-checked")).toBe("true");
  fireEvent.click(screen.getByRole("menuitemradio", { name: "is any of" }));
  expect(onOperator).toHaveBeenCalledWith("any");
});

it("shows an operator it doesn't list as written", () => {
  render(
    <FilterChip subject="Due" operator="before" operators={operators} onOperator={() => {}} value="Fri" onRemove={() => {}} />,
  );
  expect(screen.getByRole("button", { name: "before" })).toBeTruthy();
});

it("hangs the caller's picker on the value so pressing it reopens the choices", () => {
  const onPress = vi.fn();
  function Picker({ trigger }: { trigger: React.ReactElement<React.ButtonHTMLAttributes<HTMLButtonElement>> }) {
    return React.cloneElement(trigger, { onClick: onPress, "aria-label": "Pick assignees" });
  }
  render(
    <FilterChip
      subject="Assignee"
      operator="any"
      operators={operators}
      onOperator={() => {}}
      value="Ana, Sam"
      picker={(trigger) => <Picker trigger={trigger as React.ReactElement<React.ButtonHTMLAttributes<HTMLButtonElement>>} />}
      onRemove={() => {}}
    />,
  );
  const value = screen.getByRole("button", { name: "Pick assignees" });
  expect(value.textContent).toBe("Ana, Sam");
  fireEvent.click(value);
  expect(onPress).toHaveBeenCalledOnce();
});
