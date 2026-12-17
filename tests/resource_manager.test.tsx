import { useState } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  ResourceManager,
  type ResourceSession,
} from "../src/patterns/resources/ResourceManager";
import { resourceSessionsByWorkspace } from "../src/patterns/resources/resource_pty_groups";

afterEach(cleanup);
const shell: ResourceSession = {
  id: "1",
  folder: "/code/client",
  workspace: "client",
  label: "Build",
  binding: "bound",
  state: "idle",
  agent: null,
};
const other: ResourceSession = {
  ...shell,
  id: "2",
  folder: "/other/client",
  label: "Tests",
  state: "working",
  agent: "Claude",
};
const detached: ResourceSession = {
  ...shell,
  id: "3",
  label: "Shell",
  binding: "unbound",
  state: "unknown",
};
function demo() {
  const end = vi.fn().mockResolvedValue(undefined);
  const reveal = vi.fn().mockResolvedValue(undefined);
  const refresh = vi.fn();
  function Example() {
    const [open, setOpen] = useState(true);
    return (
      <ResourceManager
        open={open}
        onOpenChange={setOpen}
        onReveal={reveal}
        onRefresh={refresh}
        onEnd={end}
        host={{
          cpuCount: 4,
          cpuPercent: 13,
          memoryShare: 0.25,
          memoryLabel: "4 GB of 16 GB",
        }}
        sessions={[shell, other, detached]}
      />
    );
  }
  render(<Example />);
  return { end, reveal, refresh };
}
const button = (name: string) => screen.getByRole("button", { name });
const choose = (name: string) =>
  fireEvent.click(screen.getByRole("radio", { name }));

it("puts unattached shells first and tells duplicate folder names apart", () => {
  const groups = resourceSessionsByWorkspace([other, shell, detached]);
  expect(groups.map((g) => g.name)).toEqual([
    null,
    "client · /code/client",
    "client · /other/client",
  ]);
  expect(groups[0]?.rows[0]?.session).toBe(detached);
});
it("keeps CPU and memory, expands the terminal list, collapses folders and jumps to one session", async () => {
  const { reveal } = demo();
  expect(await screen.findByText("RAM 4 GB of 16 GB")).toBeTruthy();
  fireEvent.click(button("3 running terminals"));
  const folder = screen.getByRole("button", {
    name: /client · \/code\/client/,
  });
  fireEvent.click(folder);
  expect(screen.queryByText("Build")).toBeNull();
  fireEvent.click(folder);
  fireEvent.click(button("Open Build in Terminal"));
  await waitFor(() => expect(reveal).toHaveBeenCalledWith(shell));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
it("previews cleanup, protects active work and requires confirmation before ending one session", async () => {
  const { end, refresh } = demo();
  choose("Cleanup");
  expect(screen.queryByText("Tests")).toBeNull();
  fireEvent.click(button("End Shell"));
  await screen.findByRole("alertdialog");
  fireEvent.click(button("Cancel"));
  expect(end).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole("button", { name: "End Build" }));
  await screen.findByRole("alertdialog");
  expect(end).not.toHaveBeenCalled();
  fireEvent.click(button("End terminal"));
  await waitFor(() => expect(end.mock.calls).toEqual([[shell]]));
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
});
it("keeps the confirmation open on native failure", async () => {
  const { end, refresh } = demo();
  end.mockRejectedValue(new Error("Terminal permission was revoked."));
  choose("PTYs");
  fireEvent.click(button("End Shell"));
  await screen.findByRole("alertdialog");
  fireEvent.click(button("End terminal"));
  expect(
    await screen.findByText("Terminal permission was revoked."),
  ).toBeTruthy();
  expect(screen.getByRole("alertdialog")).toBeTruthy();
  expect(refresh).not.toHaveBeenCalled();
});
