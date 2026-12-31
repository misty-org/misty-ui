import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, afterEach, expect, it, vi } from "vitest";
import { WorkspaceBranchChoice } from "../desktop/src/navigation/workspaces/WorkspaceBranchChoice";
import { createBranchOptions } from "@misty-ui/shared/navigation/workspaces/composerBranchRefs";

beforeAll(() => {
  Element.prototype.scrollIntoView ??= () => undefined;
});
afterEach(cleanup);
const catalog = {
  current: "main",
  head: "a",
  branches: [
    {
      name: "main",
      localName: "main",
      oid: "a",
      remote: false,
      occupied: false,
    },
    {
      name: "other",
      localName: "other",
      oid: "b",
      remote: false,
      occupied: true,
    },
    {
      name: "origin/topic",
      localName: "origin/topic",
      oid: "c",
      remote: false,
      occupied: false,
    },
    {
      name: "origin/topic",
      localName: "topic",
      oid: "d",
      remote: true,
      occupied: false,
    },
  ],
};
it("distinguishes local and remote references with equal short names", () => {
  expect(createBranchOptions(catalog, "base").map((row) => row.label)).toEqual([
    "main",
    "other",
    "refs/heads/origin/topic",
    "refs/remotes/origin/topic",
  ]);
  expect(
    createBranchOptions(catalog, "base").every((row) => !row.occupied),
  ).toBe(true);
});
it("does not offer remote, occupied or current branches as available local checkouts", async () => {
  const change = vi.fn();
  render(
    <WorkspaceBranchChoice
      mode="existing"
      value=""
      onChange={change}
      allowed={() => true}
      load={async () => catalog}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Choose existing branch" }),
  );
  fireEvent.click(await screen.findByText("main"));
  fireEvent.click(screen.getByText("other"));
  expect(change).not.toHaveBeenCalled();
  expect(screen.getAllByText("origin/topic")).toHaveLength(1);
  fireEvent.click(screen.getByText("origin/topic"));
  expect(change).toHaveBeenCalledExactlyOnceWith("origin/topic");
});
it("keeps manual entry available if the linked checkout cannot enumerate branches", async () => {
  const change = vi.fn();
  render(
    <WorkspaceBranchChoice
      mode="base"
      value=""
      onChange={change}
      allowed={() => true}
      load={async () => {
        throw new Error("Offline");
      }}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Choose starting branch" }),
  );
  await screen.findByText(/Couldn’t read branches/);
  fireEvent.keyDown(screen.getByLabelText("Search repository branches"), {
    key: "Escape",
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Start from" }), {
    target: { value: "abcdef" },
  });
  expect(change).toHaveBeenCalledExactlyOnceWith("abcdef");
});
