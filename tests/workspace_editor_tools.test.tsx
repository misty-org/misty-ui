import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  WorkspaceCursorHistory,
  WorkspaceEditorTools,
} from "../src/navigation/workspaces/WorkspaceEditorTools";

afterEach(cleanup);
const button = (name: string) => screen.getByRole("button", { name });
it("shows active coordinates and validates both parts of a location before navigating", () => {
  const jump = vi.fn();
  render(
    <WorkspaceEditorTools
      line={1}
      column={7}
      lines={11}
      readOnly={false}
      finding={false}
      onAction={vi.fn()}
      onJump={jump}
      onFocus={vi.fn()}
    />,
  );
  const trigger = button("Go to line and column");
  expect(trigger.textContent).toBe("1:7");
  fireEvent.click(trigger);
  const field = screen.getByLabelText("Line and optional column");
  for (const value of ["0", "5:0", "12", "foo:1", "-3", "2:NaN"]) {
    fireEvent.change(field, { target: { value } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(jump).not.toHaveBeenCalled();
  }
  fireEvent.change(field, { target: { value: "11" } });
  fireEvent.click(button("Go"));
  expect(jump).toHaveBeenCalledExactlyOnceWith(11, 1);
});

it("only navigates when the location exists", () => {
  const go = vi.fn();
  render(<WorkspaceCursorHistory canBack canForward={false} onNavigate={go} />);
  fireEvent.click(button("Next editor location"));
  fireEvent.click(button("Previous editor location"));
  expect(go).toHaveBeenCalledExactlyOnceWith("back");
});

it("offers the document-link commands only in supported workspace files and protects read-only content", async () => {
  const renderTools = (enabled: boolean) => (
    <WorkspaceEditorTools
      line={1}
      column={1}
      lines={2}
      readOnly
      finding={false}
      workspace={{
        mac: true,
        search: false,
        changed: false,
        copy: false,
        documentLinks: enabled,
      }}
      onAction={vi.fn()}
      onJump={vi.fn()}
      onFocus={vi.fn()}
    />
  );
  const view = render(renderTools(false));
  fireEvent.keyDown(button("Editor commands"), { key: "Enter" });
  await screen.findByRole("menuitem", { name: "Find in file" });
  expect(
    screen.queryByRole("menuitem", { name: "Open document link" }),
  ).toBeNull();
  view.rerender(renderTools(true));
  const insert = await screen.findByRole("menuitem", {
    name: "Insert document link",
  });
  expect(insert.getAttribute("aria-disabled")).toBe("true");
  expect(
    screen
      .getByRole("menuitem", { name: "Open document link" })
      .getAttribute("aria-disabled"),
  ).not.toBe("true");
});
