import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WorkspaceExternalChange } from "../desktop/src/navigation/workspaces/WorkspaceExternalChange";

afterEach(cleanup);

it("offers only retry and copy if the previous version cannot be verified", () => {
  const action = vi.fn();
  render(
    <WorkspaceExternalChange
      blocked="unavailable"
      busy={false}
      dirty
      onAction={action}
      onClose={vi.fn()}
    />,
  );
  const banner = within(screen.getByRole("alert"));
  expect(banner.getAllByRole("button")).toHaveLength(2);
  fireEvent.click(banner.getByRole("button", { name: "Copy my edits" }));
  fireEvent.click(banner.getByRole("button", { name: "Check again" }));
  expect(action.mock.calls).toEqual([["copy"], ["retry"]]);
});

it("leaves destructive commands out of the banner and locks an outdated comparison", async () => {
  const action = vi.fn();
  const common = {
    dirty: true,
    busy: false,
    onAction: action,
    onClose: vi.fn(),
  };
  const view = render(<WorkspaceExternalChange {...common} />);
  expect(screen.queryByRole("button", { name: "Overwrite disk" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Compare" }));
  expect(action).toHaveBeenCalledWith("compare");
  view.rerender(
    <WorkspaceExternalChange
      {...common}
      review={{ path: "file.md", before: "old", after: "draft", stale: true }}
    />,
  );
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.queryByRole("button", { name: "Overwrite disk" })).toBeNull();
  fireEvent.click(dialog.getByRole("button", { name: "Compare again" }));
  expect(action).toHaveBeenCalledTimes(2);
});
