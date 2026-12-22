import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { CollectionFilterMenu } from "./CollectionFilterMenu";

afterEach(cleanup);

it("counts narrowing filters, excludes sorting, and hides the badge after reset", () => {
  const groups = [
    {
      label: "Status",
      value: "done",
      options: [
        { value: "all", label: "All" },
        { value: "done", label: "Done" },
      ],
      onChange: () => {},
    },
    {
      label: "Priority",
      value: "high",
      options: [
        { value: "all", label: "All" },
        { value: "high", label: "High" },
      ],
      onChange: () => {},
    },
    {
      label: "Sort by",
      kind: "sort" as const,
      value: "name",
      options: [
        { value: "default", label: "Default" },
        { value: "name", label: "Name" },
      ],
      onChange: () => {},
    },
  ];
  const ui = render(
    <CollectionFilterMenu label="Filter tasks" groups={groups} active onReset={() => {}} />,
  );
  const trigger = screen.getByRole("button", { name: "Filter tasks" });
  expect(trigger.getAttribute("aria-description")).toBe("2 active filters");
  expect(trigger.querySelector('[data-slot="badge"]')?.textContent).toBe("2");
  ui.rerender(
    <CollectionFilterMenu
      label="Filter tasks"
      groups={groups.map((group) => ({ ...group, value: group.options[0].value }))}
      active={false}
      onReset={() => {}}
    />,
  );
  expect(trigger.querySelector('[data-slot="badge"]')).toBeNull();
});
