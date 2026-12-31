import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { GitBranchPicker } from "../desktop/src/patterns/review/GitBranchPicker";

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => undefined;
});
afterEach(cleanup);

const snapshot = {
  head: "first",
  current: "main",
  branches: [
    {
      name: "main",
      localName: "main",
      occupied: false,
      oid: "first",
      remote: false,
    },
    {
      name: "locked",
      localName: "locked",
      occupied: true,
      oid: "other",
      remote: false,
    },
    {
      name: "origin/feature",
      localName: "feature",
      occupied: false,
      oid: "second",
      remote: true,
    },
  ],
};
it("loads only on open, marks occupied worktrees and pins a remote target", async () => {
  const load = vi.fn().mockResolvedValue(snapshot);
  const onPick = vi.fn();
  render(<GitBranchPicker branch="main" load={load} onPick={onPick} />);
  expect(load).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Switch branch" }));
  await screen.findByText("In another worktree");
  fireEvent.click(screen.getByText("locked"));
  expect(onPick).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("origin/feature"));
  expect(onPick).toHaveBeenCalledExactlyOnceWith({
    current: "main",
    head: "first",
    kind: "remote",
    name: "origin/feature",
    targetOid: "second",
  });
});

it("allows explicit creation only for valid names absent locally and remotely", async () => {
  const onPick = vi.fn();
  render(
    <GitBranchPicker
      branch="main"
      load={async () => snapshot}
      onPick={onPick}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Switch branch" }));
  await screen.findByText("origin/feature");
  const input = screen.getByLabelText("Find or create branch");
  for (const existing of ["main", "feature", "a..b", "-D"]) {
    fireEvent.change(input, { target: { value: existing } });
    expect(screen.queryByText(/Create and switch/)).toBeNull();
  }
  fireEvent.change(input, { target: { value: "fix/select" } });
  fireEvent.click(screen.getByText("Create and switch to fix/select"));
  expect(onPick).toHaveBeenCalledWith(
    expect.objectContaining({ kind: "new", name: "fix/select", head: "first" }),
  );
});
