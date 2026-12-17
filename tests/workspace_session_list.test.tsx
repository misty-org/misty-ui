import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  WorkspaceSessionList,
  type WorkspaceSessionListProps,
} from "../src/navigation/workspaces/WorkspaceSessionList";

afterEach(cleanup);
function data(): WorkspaceSessionListProps {
  return {
    busy: false,
    sessions: [
      {
        id: "mode-terminal-agent-a",
        workspace: "a",
        label: "Claude Code",
        state: "working",
        binding: "unbound",
        folder: "/a",
        agent: "claude",
      },
    ],
    onStop: vi.fn(async () => {}),
    onResume: vi.fn(),
    onCopyId: vi.fn(),
    onRefresh: vi.fn(),
  };
}
const btn = (name: string) => screen.getByRole("button", { name });

it("uses one shared hint for a session and its agent mark", async () => {
  const { container } = render(<WorkspaceSessionList {...data()} />);
  const button = btn("Reconnect Claude Code, Working");
  expect(container.querySelector("[title]")).toBeNull();
  const mark = button.querySelector("[data-worktree-agent-mark-stack]")!;
  fireEvent.pointerMove(mark, { pointerType: "mouse" });
  const hint = await screen.findByRole("tooltip", {}, { timeout: 2000 });
  expect(hint.textContent).toBe("Claude Code, Working, /a");
  fireEvent.pointerLeave(button, { pointerType: "mouse" });
  expect(screen.queryByRole("tooltip")).toBeNull();
});

it("offers reconnect for live detached sessions and requires a separate, explicit stop", async () => {
  const props = data();
  render(<WorkspaceSessionList {...props} />);
  fireEvent.click(btn("Reconnect Claude Code, Working"));
  expect(props.onResume).toHaveBeenCalledExactlyOnceWith(props.sessions[0]);
  fireEvent.click(btn("Stop Claude Code"));
  expect(props.onStop).not.toHaveBeenCalled();
  fireEvent.click(btn("Cancel"));
  expect(props.onStop).not.toHaveBeenCalled();
  fireEvent.click(btn("Stop Claude Code"));
  fireEvent.click(btn("Stop agent"));
  await waitFor(() =>
    expect(props.onStop).toHaveBeenCalledExactlyOnceWith(props.sessions[0]),
  );
});
it("invalidates a pending stop when a working session pauses for input", () => {
  const props = data();
  const ui = render(<WorkspaceSessionList {...props} />);
  fireEvent.click(btn("Stop Claude Code"));
  ui.rerender(
    <WorkspaceSessionList
      {...props}
      sessions={[{ ...props.sessions[0]!, state: "blocked" }]}
    />,
  );
  expect(btn("Stop agent").hasAttribute("disabled")).toBe(true);
  expect(screen.getByRole("alert").textContent).toContain("changed");
  fireEvent.click(btn("Stop agent"));
  expect(props.onStop).not.toHaveBeenCalled();
});
