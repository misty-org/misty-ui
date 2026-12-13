import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TogglePills } from "./TogglePills";

afterEach(cleanup);

it("toggles each pill's pressed state", () => {
  const onToggle = vi.fn();
  render(
    <TogglePills
      label="Display properties"
      options={[
        { value: "priority", label: "Priority" },
        { value: "due", label: "Due date" },
      ]}
      selected={["priority"]}
      onToggle={onToggle}
    />,
  );
  const priority = screen.getByRole("button", { name: "Priority" });
  const due = screen.getByRole("button", { name: "Due date" });
  expect(priority.getAttribute("aria-pressed")).toBe("true");
  expect(due.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(priority);
  expect(onToggle).toHaveBeenCalledWith("priority", false);
  fireEvent.click(due);
  expect(onToggle).toHaveBeenCalledWith("due", true);
});
