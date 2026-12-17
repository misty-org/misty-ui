import { createRef, useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import {
  WorkbenchSidebar,
  type WorkbenchListState,
} from "../src/navigation/workbench/WorkbenchSidebar";
afterEach(cleanup);
it("pins a project without opening it and keeps keyboard focus across group moves", () => {
  const open = vi.fn();
  const release = vi.fn();
  let pin: () => void = () => {};
  function Sidebar() {
    const [state, set] = useState<WorkbenchListState>({
      sort: "default",
      pinned: [],
      collapsed: [],
    });
    return (
      <WorkbenchSidebar
        state={state}
        onChange={set}
        sections={[
          {
            id: "projects",
            title: "Projects",
            rows: [
              {
                id: "project:p",
                title: "Misty",
                icon: null,
                onOpen: open,
                projectPin: {
                  shortcut: "Alt+Shift+P",
                  bind(_node, toggle) {
                    pin = toggle;
                    return release;
                  },
                },
              },
            ],
          },
        ]}
      />
    );
  }
  const view = render(<Sidebar />);
  const row = () => screen.getByRole("button", { name: "Misty" });
  row().focus();
  act(() => pin());
  expect(document.activeElement).toBe(row());
  fireEvent.click(screen.getByLabelText("Unpin Misty"));
  expect(screen.getByLabelText("Pin Misty")).toBeTruthy();
  expect(open).not.toHaveBeenCalled();
  view.unmount();
  expect(release).toHaveBeenCalled();
});

it("reveals a folded, pinned current workspace without activating it or unfolding unrelated groups", () => {
  const focus = createRef<() => void>();
  const onOpen = vi.fn();
  function Sidebar() {
    const [state, set] = useState<WorkbenchListState>({
      pinned: ["B"],
      collapsed: ["pinned", "others"],
      sort: "default",
    });
    return (
      <WorkbenchSidebar
        focusWorkspacesRef={focus}
        state={state}
        onChange={set}
        sections={[
          {
            id: "workspaces",
            title: "Workspaces",
            rows: ["A", "B"].map((title) => ({
              id: title,
              title,
              current: title === "B",
              icon: null,
              onOpen,
              workspaceCard: { title, status: "todo", onStatusChange: vi.fn() },
            })),
          },
          {
            id: "others",
            title: "Projects",
            rows: [{ id: "another", title: "Other", icon: null, onOpen }],
          },
        ]}
      />
    );
  }
  const { unmount } = render(<Sidebar />);
  fireEvent.change(screen.getByPlaceholderText("Search"), {
    target: { value: "nothing" },
  });
  act(() => focus.current?.());
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "B" }),
  );
  expect(screen.queryByRole("button", { name: "Other" })).toBeNull();
  expect(onOpen).not.toHaveBeenCalled();
  unmount();
  expect(focus.current).toBeNull();
});
