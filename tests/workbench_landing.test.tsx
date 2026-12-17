import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { FolderPlus, GitBranchPlus } from "lucide-react";
import { afterEach, expect, it, vi } from "vitest";
import { WorkbenchLanding } from "../src/patterns/WorkbenchLanding";

afterEach(cleanup);

const description = "Add a project to get started.";

it("opens the primary action alone without reserving a shortcut list", () => {
  const add = vi.fn();
  render(
    <WorkbenchLanding
      description={description}
      actions={[{ label: "Add project", icon: FolderPlus, onClick: add }]}
    />,
  );
  expect(screen.getByRole("heading", { name: "MISTY" })).toBeTruthy();
  expect(screen.getByText(description)).toBeTruthy();
  const action = screen.getByRole("button", { name: "Add project" });
  expect(action.getAttribute("data-variant")).toBe("primary");
  fireEvent.click(action);
  expect(add).toHaveBeenCalledExactlyOnceWith();
  expect(document.querySelector("dl")).toBeNull();
});

it("keeps both actions independent and shows assigned key chords as supplied", () => {
  const add = vi.fn();
  const create = vi.fn();
  render(
    <WorkbenchLanding
      description="Choose a workspace."
      actions={[
        { label: "New workspace", icon: GitBranchPlus, onClick: create },
        { label: "Add project", icon: FolderPlus, onClick: add },
      ]}
      shortcuts={[
        { label: "Go up", keys: "⌥↑" },
        { label: "Go down", keys: "Ctrl+Down" },
        { label: "Close", keys: " " },
        { label: "Open" },
        { label: "Next tab", keys: null },
      ]}
    />,
  );
  const [primary, secondary] = screen.getAllByRole("button");
  expect(primary.getAttribute("data-variant")).toBe("primary");
  expect(secondary.getAttribute("data-variant")).toBe("secondary");
  fireEvent.click(secondary);
  expect(add).toHaveBeenCalledOnce();
  expect(create).not.toHaveBeenCalled();
  fireEvent.click(primary);
  expect(create).toHaveBeenCalledOnce();
  expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual([
    "Go up",
    "Go down",
  ]);
  expect(
    Array.from(document.querySelectorAll("kbd"), (cap) => cap.textContent),
  ).toEqual(["⌥", "↑", "Ctrl", "Down"]);
  expect(screen.getByLabelText("⌥↑")).toBeTruthy();
  expect(screen.getByLabelText("Ctrl+Down")).toBeTruthy();
});
